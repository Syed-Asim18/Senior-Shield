import logging

import httpx
import pytest
from fastapi.testclient import TestClient

from conftest import make_settings
from app.intel import IntelRegistry
from app.main import create_app

SPAM_LINK = "Congratulations! You have won an iPhone. Claim your reward immediately using this link: http://flipkart-lucky-spin.xyz/claim"


def test_health(client):
    h = client.get("/api/health").json()
    assert h["status"] == "ok" and h["model"]["ready"] and h["model"]["info"]["selected_model"] == "linear_svm_calibrated"
    assert set(h["threat_intel"]) == {"google_safe_browsing", "virustotal", "phishtank"}
    assert h["limits"]["max_message_chars"] == 5000
    assert "key" not in str(h).lower().replace("keyless", "")     # no secrets in health


def test_combined_runs_ml_and_every_url(client):
    r = client.post("/api/analyze/combined", json={"message": SPAM_LINK + " Also see https://www.amazon.in/x and https://bit.ly/ab12"}).json()
    assert r["ml"]["status"] == "ok" and r["ml"]["label"] == "spam"
    assert r["url_count"] == 3
    v = {u["input"]: u["verdict"] for u in r["urls"]}
    assert v["http://flipkart-lucky-spin.xyz/claim"] == "suspicious" and v["https://www.amazon.in/x"] == "no_known_threat" and v["https://bit.ly/ab12"] == "unknown"


def test_combined_without_urls(client):
    r = client.post("/api/analyze/combined", json={"message": "see you at 6"}).json()
    assert r["urls"] == [] and r["ml"]["status"] == "ok" and r["ml"]["label"] == "ham"


def test_link_endpoint_single_text_and_errors(client):
    ok = client.post("/api/analyze/link", json={"input": "sbi-kyc-update.xyz"}).json()
    assert ok["urls"][0]["verdict"] == "suspicious"
    two = client.post("/api/analyze/link", json={"input": "a https://example.com b http://paytm.secure-login.xyz"}).json()
    assert two["url_count"] == 2
    assert client.post("/api/analyze/link", json={"input": "hello"}).json()["error"]["code"] == "invalid_url"
    assert client.post("/api/analyze/link", json={"input": "no links in this sentence at all"}).json()["error"]["code"] == "no_url_found"


def test_many_urls_capped(client):
    msg = " ".join(f"https://site{i}.example.com" for i in range(15))
    r = client.post("/api/analyze/link", json={"input": msg}).json()
    assert r["url_count"] == 10 and r["truncated"] is True


@pytest.mark.parametrize("path,body", [("/api/analyze/message", {"message": ""}), ("/api/analyze/message", {"message": "   "}), ("/api/analyze/message", {}),
                                      ("/api/analyze/message", {"message": 123}), ("/api/analyze/link", {"input": ""}), ("/api/analyze/combined", {"message": "x" * 5001})])
def test_validation_rejects_bad_input_without_echo(client, path, body):
    r = client.post(path, json=body)
    assert r.status_code == 422 and "error" in r.json() and "x" * 50 not in r.text


def test_too_long_code(client):
    assert client.post("/api/analyze/message", json={"message": "x" * 5001}).json()["error"]["code"] == "too_long"


def test_payload_size_limit(client):
    r = client.post("/api/analyze/message", content=b"{" + b" " * 70000 + b"}", headers={"content-type": "application/json"})
    assert r.status_code == 413


def test_rate_limit(real_ml):
    s = make_settings(rate_limit_per_minute=3)
    with TestClient(create_app(s, ml=real_ml, intel=IntelRegistry(s))) as c:
        codes = [c.post("/api/analyze/message", json={"message": "hi there"}).status_code for _ in range(5)]
        assert codes == [200, 200, 200, 429, 429]
        r = c.post("/api/analyze/message", json={"message": "hi"})
        assert "retry-after" in {k.lower() for k in r.headers}
        assert c.get("/api/health").status_code == 200           # health is not limited


def test_cors_only_configured_origins(client):
    ok = client.options("/api/analyze/message", headers={"Origin": "http://localhost:5173", "Access-Control-Request-Method": "POST"})
    assert ok.headers.get("access-control-allow-origin") == "http://localhost:5173"
    bad = client.options("/api/analyze/message", headers={"Origin": "https://evil.example", "Access-Control-Request-Method": "POST"})
    assert "access-control-allow-origin" not in bad.headers


def test_security_headers_and_no_content_logging(client, caplog):
    secret = "my secret OTP 482913 visit https://example.com/private-path"
    with caplog.at_level(logging.DEBUG):
        r = client.post("/api/analyze/combined", json={"message": secret})
    assert r.headers["x-content-type-options"] == "nosniff" and r.headers["cache-control"] == "no-store"
    logged = "\n".join(rec.getMessage() for rec in caplog.records)
    assert "482913" not in logged and "private-path" not in logged
