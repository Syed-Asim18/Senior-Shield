"""Google Safe Browsing, VirusTotal and PhishTank adapters.

Facts used (checked against the providers' documentation, Nov 2026):
  * Safe Browsing Lookup API v4: POST https://safebrowsing.googleapis.com/v4/threatMatches:find?key=KEY
    Empty JSON object = no match; 'matches' array = match. Free, NON-COMMERCIAL use only.
  * VirusTotal v3: GET /api/v3/urls/{base64url(url) without padding}, header x-apikey.
    Public API: 4 requests/min, 500/day, non-commercial. We only LOOK UP; we never submit new scans
    (a submission would publish the URL to VirusTotal's community).
  * PhishTank: POST https://checkurl.phishtank.com/checkurl/ (url, format=json, optional app_key).
    HTTP 509 = rate limit exceeded. Keyless use is heavily limited.
"""
from __future__ import annotations

import base64
from typing import Protocol

import httpx

from .base import IntelResult, RateBudget, TTLCache, sanitise_for_third_party

GSB_ENDPOINT = "https://safebrowsing.googleapis.com/v4/threatMatches:find"
VT_ENDPOINT = "https://www.virustotal.com/api/v3/urls/"
PT_ENDPOINT = "https://checkurl.phishtank.com/checkurl/"
VT_MALICIOUS_THRESHOLD = 2   # one engine alone is treated as a weak signal (single-engine false positives happen)


class Source(Protocol):
    name: str
    configured: bool

    async def check(self, client: httpx.AsyncClient, url: str) -> IntelResult: ...


def _net_status(e: Exception) -> str:
    return "unavailable"


class SafeBrowsing:
    name = "google_safe_browsing"

    def __init__(self, key: str):
        self.key = key
        self.configured = bool(key)
        self.cache = TTLCache()

    async def check(self, client, url):
        if not self.configured:
            return IntelResult(self.name, "not_configured")
        u = sanitise_for_third_party(url)
        if (c := self.cache.get(u)):
            return c
        body = {
            "client": {"clientId": "seniorshield", "clientVersion": "1.0"},
            "threatInfo": {
                "threatTypes": ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
                "platformTypes": ["ANY_PLATFORM"], "threatEntryTypes": ["URL"], "threatEntries": [{"url": u}],
            },
        }
        try:
            r = await client.post(GSB_ENDPOINT, params={"key": self.key}, json=body)
        except httpx.HTTPError:
            return IntelResult(self.name, "unavailable", {"reason": "network"})
        if r.status_code == 429:
            return IntelResult(self.name, "rate_limited")
        if r.status_code >= 500:
            return IntelResult(self.name, "unavailable", {"reason": f"http_{r.status_code}"})
        if r.status_code != 200:
            return IntelResult(self.name, "error", {"reason": f"http_{r.status_code}"})   # 400/403: bad key or API not enabled
        try:
            data = r.json()
            matches = data.get("matches", []) if isinstance(data, dict) else None
        except ValueError:
            matches = None
        if matches is None:
            return IntelResult(self.name, "error", {"reason": "invalid_response"})
        res = (IntelResult(self.name, "listed", {"threat_types": sorted({m.get("threatType", "UNKNOWN") for m in matches})})
               if matches else IntelResult(self.name, "clear"))
        self.cache.put(u, res)
        return res


class VirusTotal:
    name = "virustotal"

    def __init__(self, key: str, budget: RateBudget | None = None):
        self.key = key
        self.configured = bool(key)
        self.budget = budget or RateBudget(4, 500)
        self.cache = TTLCache()

    async def check(self, client, url):
        if not self.configured:
            return IntelResult(self.name, "not_configured")
        u = sanitise_for_third_party(url)
        if (c := self.cache.get(u)):
            return c
        if not self.budget.try_take():
            return IntelResult(self.name, "rate_limited", {"reason": "local_budget"})
        uid = base64.urlsafe_b64encode(u.encode()).decode().rstrip("=")
        try:
            r = await client.get(VT_ENDPOINT + uid, headers={"x-apikey": self.key})
        except httpx.HTTPError:
            return IntelResult(self.name, "unavailable", {"reason": "network"})
        if r.status_code == 404:
            res = IntelResult(self.name, "not_found")
            self.cache.put(u, res)
            return res
        if r.status_code == 429:
            return IntelResult(self.name, "rate_limited")
        if r.status_code >= 500:
            return IntelResult(self.name, "unavailable", {"reason": f"http_{r.status_code}"})
        if r.status_code != 200:
            return IntelResult(self.name, "error", {"reason": f"http_{r.status_code}"})
        try:
            stats = r.json()["data"]["attributes"]["last_analysis_stats"]
            mal, sus = int(stats.get("malicious", 0)), int(stats.get("suspicious", 0))
            total = sum(int(v) for v in stats.values())
        except (ValueError, KeyError, TypeError):
            return IntelResult(self.name, "error", {"reason": "invalid_response"})
        detail = {"malicious": mal, "suspicious": sus, "engines": total}
        status = "listed" if mal >= VT_MALICIOUS_THRESHOLD else "weak_signal" if (mal or sus) else "clear"
        res = IntelResult(self.name, status, detail)
        self.cache.put(u, res)
        return res


class PhishTank:
    name = "phishtank"

    def __init__(self, enabled: bool, app_key: str = ""):
        self.configured = enabled
        self.key = app_key
        self.cache = TTLCache()

    async def check(self, client, url):
        if not self.configured:
            return IntelResult(self.name, "not_configured")
        u = sanitise_for_third_party(url)
        if (c := self.cache.get(u)):
            return c
        data = {"url": base64.b64encode(u.encode()).decode(), "format": "json"}
        if self.key:
            data["app_key"] = self.key
        try:
            r = await client.post(PT_ENDPOINT, data=data, headers={"User-Agent": "phishtank/seniorshield"})
        except httpx.HTTPError:
            return IntelResult(self.name, "unavailable", {"reason": "network"})
        if r.status_code in (429, 509):
            return IntelResult(self.name, "rate_limited")
        if r.status_code >= 500:
            return IntelResult(self.name, "unavailable", {"reason": f"http_{r.status_code}"})
        if r.status_code != 200:
            return IntelResult(self.name, "error", {"reason": f"http_{r.status_code}"})
        try:
            res_obj = r.json()["results"]
            in_db = bool(res_obj.get("in_database"))
            valid = str(res_obj.get("valid", "")).lower() in {"y", "yes", "true", "1"}
            verified = str(res_obj.get("verified", "")).lower() in {"y", "yes", "true", "1"}
        except (ValueError, KeyError, TypeError, AttributeError):
            return IntelResult(self.name, "error", {"reason": "invalid_response"})
        if in_db and valid and verified:
            res = IntelResult(self.name, "listed", {"verified": True})
        elif in_db and valid:
            res = IntelResult(self.name, "weak_signal", {"verified": False})
        else:
            res = IntelResult(self.name, "clear" if not in_db else "not_found")
        self.cache.put(u, res)
        return res
