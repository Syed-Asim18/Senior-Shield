"""Link analysis orchestration -> one report per URL.

Verdicts (exactly four, as required):
  malicious        a threat-intelligence source LISTS the URL (or its redirect destination)
  suspicious       local analysis found a high-severity sign or enough weaker signs (>= 30 points),
                   or an intel source has a low-confidence flag, or the redirect/destination is unsafe
  no_known_threat  nothing suspicious AND (>=1 reputation source completed with no match
                   OR the host is a known official domain of a brand we track).
                   Wording in the UI: "No known threat detected" - never "safe".
  unknown          anything else: nothing alarming found but the check was incomplete

Local heuristics alone never produce 'malicious': only an external source can say that.
A URL missing from every blacklist is never labelled safe, and a "clear" from a feed never
cancels a suspicious local finding.
"""
from __future__ import annotations

import asyncio
from typing import Any

from ..config import Settings
from ..intel import IntelRegistry
from ..intel.base import COMPLETED, IntelResult
from .brands import BRANDS, is_official
from .heuristics import Finding, analyse, local_is_suspicious, local_score, make
from .netfetch import check_tls, resolve_redirects
from .ssrf import Resolver
from .urls import InvalidUrl, ParsedUrl, parse_url

ORDER = {"malicious": 3, "suspicious": 2, "unknown": 1, "no_known_threat": 0}


def _official_brand(p: ParsedUrl):
    if p.is_ip:
        return None
    for b in BRANDS:
        if b.official and is_official(b, p.host, "") and not p.shared_hosting:
            return b
    return None


def _static_part(p: ParsedUrl) -> dict:
    findings, brands, groups = analyse(p)
    return {"parsed": p, "findings": findings, "brands": brands, "claims": sorted(groups)}


def _domain_view(p: ParsedUrl) -> dict:
    return {
        "host": p.host, "unicode_host": p.unicode_host if p.unicode_host != p.host else None,
        "registered_domain": None if p.is_ip else p.registered_domain, "subdomain": p.subdomain or None,
        "suffix": p.suffix or None, "is_ip": p.is_ip, "scheme": p.scheme, "port": p.port,
        "uses_https_in_link": p.scheme == "https", "is_shortener": p.is_shortener, "shared_hosting": p.shared_hosting,
    }


def _verdict(findings: list[Finding], intel: list[IntelResult], official, dest_worst: str | None,
             incomplete_redirect: bool, is_shortener: bool = False) -> tuple[str, str]:
    """Return (verdict, reason_code)."""
    statuses = {r.status for r in intel}
    if "listed" in statuses:
        return "malicious", "intel_listed"
    if local_is_suspicious(findings):
        return "suspicious", "local_signs"
    if "weak_signal" in statuses:
        return "suspicious", "intel_weak"
    if dest_worst in ("malicious", "suspicious"):
        return "suspicious", "destination_" + dest_worst
    if incomplete_redirect:
        return "unknown", "redirect_unresolved"
    if is_shortener and dest_worst is not None:
        # a shortener is only as trustworthy as where it leads; its own reputation is irrelevant
        return ("no_known_threat", "destination_checked") if dest_worst == "no_known_threat" else ("unknown", "destination_unverified")
    if dest_worst in (None, "no_known_threat"):
        if any(r.status == "clear" for r in intel):        # a source was queried and has no match
            return "no_known_threat", "intel_clear"
        if official is not None and not any(x.severity in ("medium", "high") for x in findings):
            return "no_known_threat", "official_domain"
    return "unknown", "unverified"


async def analyse_url(raw: str, settings: Settings, intel: IntelRegistry, *, use_intel: bool = True,
                      resolve_redirects_opt: bool = True, resolver: Resolver | None = None,
                      redirect_transport=None, _depth: int = 0) -> dict[str, Any]:
    """Analyse one URL. Never raises; invalid input yields verdict 'unknown' with finding 'invalid_url'."""
    try:
        p = parse_url(raw, settings.max_url_chars)
    except InvalidUrl as e:
        return {"input": raw[:200], "valid": False, "verdict": "unknown", "verdict_reason": "invalid_url",
                "risk_score": 0, "findings": [make("invalid_url", "info", 0, reason=str(e)).as_dict()],
                "domain": None, "brand": {"matches": [], "official": None}, "redirects": {"attempted": False},
                "tls": {"checked": False}, "threat_intel": [], "checks_incomplete": ["invalid_url"], "recommended_action": "verify_independently"}

    static = _static_part(p)
    findings: list[Finding] = list(static["findings"])
    official = _official_brand(p)
    incomplete: list[str] = []

    # ---- network checks (all SSRF-guarded; skipped when disabled) --------------------------------
    redirects: dict = {"attempted": False}
    tls: dict = {"checked": False}
    want_redirects = settings.link_network_checks and resolve_redirects_opt and _depth == 0 and (
        settings.link_resolve == "all" or (settings.link_resolve == "shorteners" and p.is_shortener))
    tasks = []
    if want_redirects:
        tasks.append(("redirects", resolve_redirects(p.normalized, max_redirects=settings.link_max_redirects, timeout=settings.link_timeout,
                                                    resolver=resolver, transport=redirect_transport)))
    if settings.link_network_checks and not p.is_ip and _depth == 0:
        tasks.append(("tls", check_tls(p.host, timeout=settings.link_timeout, resolver=resolver)))
    if tasks:
        got = await asyncio.gather(*(t for _, t in tasks))
        for (name, _), val in zip(tasks, got):
            if name == "redirects":
                redirects = val
            else:
                tls = val
    elif not settings.link_network_checks:
        incomplete.append("network_checks_disabled")

    # ---- redirect findings + destination analysis --------------------------------------------------
    dest_report = None
    incomplete_redirect = False
    if redirects.get("attempted"):
        if redirects.get("blocked"):
            findings.append(make("redirect_blocked", "high", 35, reason=redirects["blocked"]))
        elif redirects.get("error") and not redirects.get("performed"):
            incomplete.append("redirect_failed"); incomplete_redirect = p.is_shortener
        elif redirects.get("error"):
            incomplete.append("redirect_incomplete"); incomplete_redirect = p.is_shortener
        chain = redirects.get("chain", [])
        if len(chain) >= 4:
            findings.append(make("long_redirect_chain", "low", 8, hops=len(chain)))
        final = redirects.get("final_url")
        if final and final != p.normalized and redirects.get("performed"):
            dest_report = await analyse_url(final, settings, intel, use_intel=use_intel, resolve_redirects_opt=False,
                                            resolver=resolver, _depth=_depth + 1)
            try:
                fp = parse_url(final)
                if fp.registered_domain != p.registered_domain:
                    findings.append(make("redirect_to_other_domain", "info", 0, destination=fp.registered_domain))
            except InvalidUrl:
                pass
        if redirects.get("download"):
            findings.append(make("download_on_open", "high", 30, **redirects["download"]))
    elif p.is_shortener and not want_redirects:
        incomplete.append("shortener_not_resolved"); incomplete_redirect = True

    # ---- TLS findings --------------------------------------------------------------------------------
    if tls.get("checked"):
        if tls.get("valid") is False and tls.get("https_available"):
            findings.append(make("cert_invalid", "high", 30, error=(tls.get("error") or "").replace("cert_invalid:", "")))
        elif tls.get("https_available") is False and p.scheme == "https":
            findings.append(make("https_unreachable", "low", 8, error=tls.get("error")))
        cert = tls.get("certificate") or {}
        if cert.get("days_valid_so_far") is not None and cert["days_valid_so_far"] < 14:
            findings.append(make("cert_recent", "low", 6, days=cert["days_valid_so_far"]))
        if tls.get("valid"):
            findings.append(make("https_not_proof", "info", 0))
    elif tls.get("blocked"):
        incomplete.append("tls_blocked")
    elif settings.link_network_checks and not p.is_ip and _depth == 0:
        incomplete.append("tls_not_checked")

    # ---- threat intelligence -------------------------------------------------------------------------
    intel_results = await intel.check(p.normalized, enabled=use_intel)
    if not any(r.status in COMPLETED for r in intel_results):
        incomplete.append("no_reputation_check_completed")
    for r in intel_results:
        if r.status in {"unavailable", "rate_limited", "error"}:
            incomplete.append(f"intel_{r.source}_{r.status}")

    dest_worst = dest_report["verdict"] if dest_report else None
    verdict, reason = _verdict(findings, intel_results, official, dest_worst, incomplete_redirect, p.is_shortener)
    score = local_score(findings)
    if verdict == "malicious":
        score = max(score, 90)
    elif verdict == "suspicious":
        score = max(score, 40)
    if dest_report:
        score = max(score, dest_report["risk_score"])

    action = {"malicious": "do_not_open_report", "suspicious": "do_not_open_verify", "unknown": "verify_independently",
              "no_known_threat": "stay_careful"}[verdict]
    return {
        "input": raw[:300], "valid": True, "normalized_url": p.normalized,
        "verdict": verdict, "verdict_reason": reason, "risk_score": score,
        "domain": _domain_view(p),
        "brand": {"matches": static["brands"], "official": ({"id": official.id, "name": official.name} if official else None),
                  "claims": static["claims"]},
        "findings": [f.as_dict() for f in sorted(findings, key=lambda x: -x.points)],
        "redirects": {k: v for k, v in redirects.items()} if redirects.get("attempted") else {"attempted": False},
        "destination": dest_report,
        "tls": tls, "threat_intel": [r.as_dict() for r in intel_results],
        "checks_incomplete": sorted(set(incomplete)), "recommended_action": action,
    }
