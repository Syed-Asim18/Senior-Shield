import asyncio
import json

import httpx
import pytest

from conftest import make_settings
from app.intel import IntelRegistry
from app.intel.base import RateBudget, sanitise_for_third_party
from app.linkscan.analyzer import analyse_url


def reg(handler, **kw):
    s = make_settings(**kw)
    return s, IntelRegistry(s, transport=httpx.MockTransport(handler))


def scan(url, s, r, **k):
    return asyncio.run(analyse_url(url, s, r, **k))


def only(r, name):
    return next(x for x in r["threat_intel"] if x["source"] == name)


GSB = dict(gsb_key="k")
VT = dict(vt_key="k")


def test_nothing_configured_says_not_configured():
    s, r = reg(lambda req: httpx.Response(500))
    out = scan("https://example.com/", s, r)
    assert {x["status"] for x in out["threat_intel"]} == {"not_configured"} and out["verdict"] == "unknown"


def test_gsb_match_makes_malicious():
    def h(req):
        assert req.url.host == "safebrowsing.googleapis.com" and json.loads(req.content)["threatInfo"]["threatEntries"] == [{"url": "https://example.com/p"}]
        return httpx.Response(200, json={"matches": [{"threatType": "SOCIAL_ENGINEERING"}]})
    s, r = reg(h, **GSB)
    out = scan("https://example.com/p", s, r)
    assert out["verdict"] == "malicious" and out["risk_score"] >= 90 and only(out, "google_safe_browsing")["detail"]["threat_types"] == ["SOCIAL_ENGINEERING"]


def test_gsb_clear_is_not_safe_and_does_not_cancel_local_findings():
    s, r = reg(lambda req: httpx.Response(200, json={}), **GSB)
    clean = scan("https://example.com/", s, r)
    assert clean["verdict"] == "no_known_threat" and clean["verdict_reason"] == "intel_clear"      # worded "no known threat", never "safe"
    bad = scan("https://sbi-kyc-update.xyz/verify", s, r)
    assert bad["verdict"] == "suspicious"          # a blacklist miss must not downgrade a lookalike


@pytest.mark.parametrize("resp,status", [
    (lambda req: httpx.Response(403, json={"error": "API key not valid"}), "error"),
    (lambda req: httpx.Response(500), "unavailable"),
    (lambda req: httpx.Response(429), "rate_limited"),
    (lambda req: httpx.Response(200, text="<html>not json</html>"), "error"),
    (lambda req: httpx.Response(200, json=[1, 2]), "error"),
])
def test_gsb_failures_are_reported_not_hidden(resp, status):
    s, r = reg(resp, **GSB)
    out = scan("https://example.com/", s, r)
    assert only(out, "google_safe_browsing")["status"] == status and not only(out, "google_safe_browsing")["completed"]
    assert out["verdict"] == "unknown" and any(c.startswith("intel_google_safe_browsing") for c in out["checks_incomplete"])


def test_timeout_and_network_error_mean_unable_to_verify():
    def h(req):
        raise httpx.ConnectTimeout("slow")
    s, r = reg(h, **GSB, **VT)
    out = scan("https://example.com/", s, r)
    assert {x["status"] for x in out["threat_intel"] if x["source"] in {"google_safe_browsing", "virustotal"}} == {"unavailable"}
    assert out["verdict"] == "unknown"


def test_slow_provider_hits_overall_timeout():
    async def h(req):
        await asyncio.sleep(3)
        return httpx.Response(200, json={})
    s, r = reg(h, **GSB)
    s.intel_timeout = 0.2
    out = scan("https://example.com/", s, r)
    assert only(out, "google_safe_browsing")["status"] == "unavailable"


def vt_resp(mal, sus=0):
    return httpx.Response(200, json={"data": {"attributes": {"last_analysis_stats": {"malicious": mal, "suspicious": sus, "harmless": 60, "undetected": 10}}}})


def test_virustotal_outcomes():
    s, r = reg(lambda q: vt_resp(5), **VT); assert scan("https://example.com/", s, r)["verdict"] == "malicious"
    s, r = reg(lambda q: vt_resp(1), **VT)
    o = scan("https://example.com/", s, r); assert only(o, "virustotal")["status"] == "weak_signal" and o["verdict"] == "suspicious"
    s, r = reg(lambda q: vt_resp(0), **VT); assert only(scan("https://example.com/", s, r), "virustotal")["status"] == "clear"
    s, r = reg(lambda q: httpx.Response(404, json={"error": {"code": "NotFoundError"}}), **VT)
    o = scan("https://example.com/", s, r); assert only(o, "virustotal")["status"] == "not_found" and o["verdict"] == "unknown"   # no record != safe


def test_virustotal_uses_lookup_only_and_url_id_encoding():
    seen = []
    def h(req):
        seen.append((req.method, str(req.url), req.headers.get("x-apikey")))
        return vt_resp(0)
    s, r = reg(h, **VT)
    scan("https://example.com/a?b=1#frag", s, r)
    assert seen[0][0] == "GET" and "/api/v3/urls/" in seen[0][1] and seen[0][2] == "k"      # never POST (= never submits the URL)
    assert "=" not in seen[0][1].split("/urls/")[1]                                        # unpadded base64url
    assert "frag" not in seen[0][1] and sanitise_for_third_party("https://u:p@example.com/a?x=1#f") == "https://example.com/a?x=1"


def test_virustotal_local_budget_prevents_quota_burn():
    calls = []
    def h(req):
        calls.append(1); return vt_resp(0)
    s, r = reg(h, **VT)
    r.sources[1].budget = RateBudget(2, 500)
    outs = [scan(f"https://site{i}.example.com/", s, r) for i in range(4)]
    assert len(calls) == 2 and [only(o, "virustotal")["status"] for o in outs][2:] == ["rate_limited", "rate_limited"]


def test_phishtank():
    def listed(req):
        assert req.method == "POST" and b"format=json" in req.content
        return httpx.Response(200, json={"results": {"in_database": True, "valid": "y", "verified": "y"}})
    s, r = reg(listed, phishtank_enabled=True); assert scan("https://example.com/", s, r)["verdict"] == "malicious"
    s, r = reg(lambda q: httpx.Response(200, json={"results": {"in_database": False}}), phishtank_enabled=True)
    assert only(scan("https://example.com/", s, r), "phishtank")["status"] == "clear"
    s, r = reg(lambda q: httpx.Response(509), phishtank_enabled=True)
    assert only(scan("https://example.com/", s, r), "phishtank")["status"] == "rate_limited"


def test_user_can_disable_third_party_lookups():
    def h(req):
        raise AssertionError("no third-party call allowed")
    s, r = reg(h, **GSB, **VT)
    out = scan("https://example.com/", s, r, use_intel=False)
    assert all(x["status"] == "not_configured" and x["detail"]["reason"] == "disabled_by_user" for x in out["threat_intel"])


def test_message_text_never_reaches_third_parties(real_ml):
    from fastapi.testclient import TestClient
    from app.main import create_app
    bodies = []
    def h(req):
        bodies.append(req.content.decode() + str(req.url) + str(dict(req.headers)))
        return httpx.Response(200, json={})
    s, r = reg(h, **GSB, **VT)
    secret = "My OTP is 482913 and my Aadhaar 1234 5678 9012"
    with TestClient(create_app(s, ml=real_ml, intel=r)) as c:
        out = c.post("/api/analyze/combined", json={"message": f"{secret} visit https://example.com/x?t=1"}).json()
    assert bodies and not any(("482913" in b) or ("Aadhaar" in b) or ("OTP" in b) for b in bodies)
    assert out["privacy"]["message_text_shared_with_third_parties"] is False and out["privacy"]["urls_shared_with_threat_intel"] is True
