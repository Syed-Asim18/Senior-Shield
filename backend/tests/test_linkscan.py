import asyncio

import httpx
import pytest

from conftest import fake_resolver, make_settings
from app.intel import IntelRegistry
from app.linkscan.analyzer import analyse_url
from app.linkscan.urls import InvalidUrl, extract_urls, parse_url

PUB = "93.184.216.34"


def scan(url, settings=None, intel=None, **kw):
    s = settings or make_settings()
    return asyncio.run(analyse_url(url, s, intel or IntelRegistry(s), **kw))


def codes(r):
    return {f["code"] for f in r["findings"]}


# ---- legitimate -----------------------------------------------------------------------------------
@pytest.mark.parametrize("url", ["https://www.amazon.in/gp/your-account/order-history", "https://www.sbi.co.in/", "https://hdfcbank.com/",
                                "https://www.flipkart.com/", "https://www.airtel.in/recharge", "https://scholarships.gov.in/", "https://www.paytm.com", "https://mygov.in/"])
def test_legitimate_known_domains_not_flagged(url):
    r = scan(url)
    assert r["verdict"] == "no_known_threat" and r["verdict_reason"] == "official_domain"
    assert r["risk_score"] < 30 and not (codes(r) & {"brand_lookalike", "brand_in_domain", "brand_in_subdomain"})


def test_unknown_clean_domain_is_unknown_not_safe():
    r = scan("https://example.com/page")
    assert r["verdict"] == "unknown"                      # nothing wrong, but nothing verified either
    assert "no_reputation_check_completed" in r["checks_incomplete"]


def test_https_is_not_proof():
    r = scan("https://sbi-kyc-update.xyz/verify")
    assert r["domain"]["uses_https_in_link"] and r["verdict"] == "suspicious"


# ---- impersonation / offers -----------------------------------------------------------------------------
@pytest.mark.parametrize("url,brand", [
    ("http://flipcart.com/offers", "Flipkart"), ("http://amaz0n.in/login", "Amazon India"), ("https://paytm.secure-login.xyz", "Paytm"),
    ("http://amazon.in.account-verify.top", "Amazon India"), ("https://sbi-kyc-update.xyz/verify", "State Bank of India"),
    ("https://hdfc-bank-login.com/netbanking", "HDFC Bank"), ("https://icici-secure-update.top", "ICICI Bank"),
    ("http://phonepe-cashback-claim.online", "PhonePe"), ("https://gpay-reward.xyz", "Google Pay"),
])
def test_brand_impersonation_detected(url, brand):
    r = scan(url)
    assert r["verdict"] == "suspicious", r["findings"]
    assert brand in {m["name"] for m in r["brand"]["matches"]}


@pytest.mark.parametrize("url", [
    "https://flipkart-lucky-spin.xyz/claim",          # fake Flipkart voucher / iPhone spin
    "http://jio-free-recharge.top", "https://airtel-reward-claim.xyz",   # fake telecom offers
    "https://pm-scholarship-apply.online", "https://scholarship-gov-india.xyz",   # fake scholarships
    "https://govt-subsidy-yojana.top/register", "https://refund-sbi-portal.click", "https://kbc-lottery-winner.xyz",
])
def test_fake_offer_scenarios_suspicious(url):
    r = scan(url)
    assert r["verdict"] == "suspicious", (url, r["findings"])


def test_scenario_alone_is_not_proof():
    r = scan("https://scholarships.example.org/apply")    # generic site mentioning scholarships, no brand mismatch
    assert r["verdict"] != "suspicious" and r["verdict"] != "malicious"


@pytest.mark.parametrize("url", ["https://example.com/", "https://www.wikipedia.org/wiki/Jio", "https://news.example.in/free-recharge-guide"])
def test_single_weak_sign_does_not_make_suspicious(url):
    assert scan(url)["verdict"] in {"unknown", "no_known_threat"}


def test_risky_tld_alone_not_suspicious():
    r = scan("https://myportfolio.xyz/")
    assert "risky_tld" in codes(r) and r["verdict"] == "unknown"


# ---- structure tricks ------------------------------------------------------------------------------------
def test_ip_address_url():
    r = scan("http://45.33.32.156/login")  # public IP; 203.0.113.x is a documentation range
    assert "ip_host" in codes(r) and r["verdict"] == "suspicious"


def test_obfuscated_ip_forms_are_recognised():
    for u in ["http://3232235777/", "http://0xC0A80101/", "http://0300.0250.0.1/"]:
        assert scan(u)["domain"]["is_ip"]


def test_userinfo_trick():
    r = scan("https://www.sbi.co.in@evil-site.example.com/login"); assert "userinfo_trick" in codes(r) and r["verdict"] == "suspicious"


def test_unicode_and_punycode():
    r = scan("http://аmazon.in")                               # Cyrillic 'а'
    assert {"idn_mixed_script", "brand_homograph"} <= codes(r) and r["verdict"] == "suspicious"
    assert r["domain"]["unicode_host"] == "аmazon.in" and r["domain"]["host"].startswith("xn--")
    r2 = scan("https://xn--pypal-4ve.com"); assert r2["verdict"] == "suspicious"
    r3 = scan("https://xn--bcher-kva.example"); assert "punycode" in codes(r3) and r3["verdict"] != "suspicious"   # honest IDN alone is not enough


def test_long_url_encoding_and_params():
    r = scan("https://example.com/a?" + "x=%41%42%43%44%45%46%47&" * 12 + "redirect=http://evil.example/")
    assert {"long_url", "encoded_chars", "redirect_param"} <= codes(r)
    r = scan("https://example.com/login?otp=123456&pin=1234"); assert "sensitive_param" in codes(r) and r["verdict"] == "suspicious"


def test_dangerous_file_link():
    r = scan("https://files.example.com/bank-kyc.apk"); assert "dangerous_file" in codes(r) and r["verdict"] == "suspicious"


@pytest.mark.parametrize("url", ["http://localhost/admin", "http://127.0.0.1:8000/", "http://192.168.1.1/", "http://169.254.169.254/latest/meta-data/", "http://printer.local/"])
def test_internal_addresses_reported_never_contacted(url):
    s = make_settings(link_network_checks=True, link_resolve="all")
    def boom(*a, **k):
        raise AssertionError("network used")
    r = asyncio.run(analyse_url(url, s, IntelRegistry(s), resolver=fake_resolver({}), redirect_transport=httpx.MockTransport(boom)))
    assert "internal_address" in codes(r) and r["verdict"] == "suspicious"
    assert r["redirects"].get("blocked") or not r["redirects"].get("performed")


# ---- invalid input ------------------------------------------------------------------------------------------
@pytest.mark.parametrize("bad", ["", "   ", "javascript:alert(1)", "data:text/html,hi", "mailto:a@b.com", "http://", "not a url", "http://exa mple.com", "http://" + "a" * 300 + ".com", "ftp://example.com/x"])
def test_invalid_urls(bad):
    r = scan(bad)
    assert r["valid"] is False and r["verdict"] == "unknown" and "invalid_url" in codes(r)


def test_extraction_multiple_urls_and_bare_domains():
    urls, trunc = extract_urls("Visit www.foo.com, https://a.in/x). and bit.ly/zz or sbi-kyc.xyz also https://a.in/x again")
    assert urls == ["www.foo.com", "https://a.in/x", "bit.ly/zz", "sbi-kyc.xyz"] and not trunc
    many = " ".join(f"https://site{i}.example.com" for i in range(15))
    urls, trunc = extract_urls(many, 10); assert len(urls) == 10 and trunc
    assert extract_urls("Meet me at 5.30 pm, bring a.b?") == ([], False)


# ---- shorteners & redirects -----------------------------------------------------------------------------------
def net_settings(**kw):
    return make_settings(link_network_checks=True, link_resolve="shorteners", link_timeout=1.0, **kw)


def redirect_transport(routes):
    async def handler(request):
        status, headers = routes[request.headers["host"]]
        return httpx.Response(status, headers=headers)
    return httpx.MockTransport(handler)


@pytest.fixture()
def no_tls(monkeypatch):
    async def fake(host, **k):
        return {"checked": True, "https_available": True, "valid": True, "error": None, "blocked": None,
                "certificate": {"issuer": "Test CA", "subject": host, "days_valid_so_far": 100, "days_left": 200}}
    monkeypatch.setattr("app.linkscan.analyzer.check_tls", fake)


def test_unresolved_short_link_is_unknown_never_safe():
    r = scan("https://bit.ly/3xYzAbC", make_settings())      # network checks off
    assert r["verdict"] == "unknown" and "shortener_not_resolved" in r["checks_incomplete"] and "shortener" in codes(r)


def test_short_link_resolving_to_scam_is_suspicious(no_tls):
    s = net_settings()
    res = fake_resolver({"bit.ly": [PUB], "sbi-kyc-update.xyz": [PUB]})
    tr = redirect_transport({"bit.ly": (301, {"location": "http://sbi-kyc-update.xyz/verify"}), "sbi-kyc-update.xyz": (200, {"content-type": "text/html"})})
    r = asyncio.run(analyse_url("https://bit.ly/abc", s, IntelRegistry(s), resolver=res, redirect_transport=tr))
    assert r["verdict"] == "suspicious" and r["destination"]["verdict"] == "suspicious" and r["redirects"]["final_url"].startswith("http://sbi-kyc-update.xyz")


def test_short_link_to_official_site(no_tls):
    s = net_settings()
    res = fake_resolver({"bit.ly": [PUB], "www.amazon.in": [PUB]})
    tr = redirect_transport({"bit.ly": (302, {"location": "https://www.amazon.in/deal"}), "www.amazon.in": (200, {"content-type": "text/html"})})
    r = asyncio.run(analyse_url("https://bit.ly/ok", s, IntelRegistry(s), resolver=res, redirect_transport=tr))
    assert r["verdict"] == "no_known_threat" and r["verdict_reason"] == "destination_checked"


def test_suspicious_redirect_to_private_address(no_tls):
    s = net_settings()
    res = fake_resolver({"bit.ly": [PUB]})
    tr = redirect_transport({"bit.ly": (302, {"location": "http://169.254.169.254/latest/meta-data/"})})
    r = asyncio.run(analyse_url("https://bit.ly/x", s, IntelRegistry(s), resolver=res, redirect_transport=tr))
    assert r["verdict"] == "suspicious" and "redirect_blocked" in codes(r)


def test_failed_redirect_resolution_stays_unknown(no_tls):
    s = net_settings()
    res = fake_resolver({"bit.ly": [PUB]})
    def boom(request):
        raise httpx.ConnectError("refused")
    r = asyncio.run(analyse_url("https://bit.ly/x", s, IntelRegistry(s), resolver=res, redirect_transport=httpx.MockTransport(boom)))
    assert r["verdict"] == "unknown" and "redirect_failed" in r["checks_incomplete"]


def test_tls_findings(monkeypatch):
    async def bad_cert(host, **k):
        return {"checked": True, "https_available": True, "valid": False, "error": "cert_invalid:certificate has expired", "blocked": None, "certificate": None}
    monkeypatch.setattr("app.linkscan.analyzer.check_tls", bad_cert)
    r = scan("https://example.com/", net_settings())
    assert "cert_invalid" in codes(r) and r["verdict"] == "suspicious"
    async def ok_new(host, **k):
        return {"checked": True, "https_available": True, "valid": True, "error": None, "blocked": None, "certificate": {"days_valid_so_far": 2, "days_left": 88, "issuer": "X"}}
    monkeypatch.setattr("app.linkscan.analyzer.check_tls", ok_new)
    r = scan("https://example.com/", net_settings())
    assert {"cert_recent", "https_not_proof"} <= codes(r) and r["verdict"] == "unknown"
