"""Offline analysis of the URL text. No network access.

Each finding is {code, severity, points, params}. `code` is translated by the frontend; `message`
is an English fallback. Severity: info (no points) | low | medium | high.

Design rules (from the product brief):
  * HTTPS is never evidence of legitimacy.
  * One weak sign is not enough to call a link suspicious.
  * Brand impersonation needs a mismatch between the brand named and the domain owned.
"""
from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass, field
from urllib.parse import parse_qsl, unquote

from .brands import ACCOUNT_GROUPS, BAIT, BRANDS, CLAIM_KEYWORDS, LURE_GROUPS, Brand, is_official
from .urls import DANGEROUS_EXT, RISKY_TLDS, ParsedUrl, split_domain

SEV_POINTS = {"info": 0, "low": 8, "medium": 18, "high": 40}

CONFUSABLES = {
    # Cyrillic
    "а": "a", "е": "e", "о": "o", "р": "p", "с": "c", "у": "y", "х": "x", "і": "i", "ї": "i", "ѕ": "s",
    "ј": "j", "ԁ": "d", "һ": "h", "ӏ": "l", "к": "k", "м": "m", "т": "t", "н": "h", "ᴠ": "v", "ԛ": "q", "ԝ": "w",
    # Greek
    "ο": "o", "ν": "v", "α": "a", "ρ": "p", "ι": "i", "κ": "k", "τ": "t", "υ": "u", "ε": "e", "β": "b",
    # Latin look-alikes
    "ı": "i", "ɡ": "g", "ɑ": "a", "ǝ": "e", "ɩ": "i", "ĺ": "l", "ł": "l",
}


@dataclass
class Finding:
    code: str
    severity: str
    points: int
    params: dict = field(default_factory=dict)

    def as_dict(self) -> dict:
        return {"code": self.code, "severity": self.severity, "points": self.points, "params": self.params}


def make(code: str, severity: str, points: int | None = None, **params) -> Finding:
    return Finding(code, severity, SEV_POINTS[severity] if points is None else points, params)


# ----------------------------------------------------------------------------- text helpers
def damerau(a: str, b: str) -> int:
    """Optimal string alignment distance (adjacent swaps count as 1)."""
    d = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(len(a) + 1):
        d[i][0] = i
    for j in range(len(b) + 1):
        d[0][j] = j
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            c = 0 if a[i - 1] == b[j - 1] else 1
            d[i][j] = min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c)
            if i > 1 and j > 1 and a[i - 1] == b[j - 2] and a[i - 2] == b[j - 1]:
                d[i][j] = min(d[i][j], d[i - 2][j - 2] + 1)
    return d[-1][-1]


def script_of(ch: str) -> str:
    try:
        return unicodedata.name(ch).split()[0]
    except ValueError:
        return "UNKNOWN"


def skeleton_variants(token: str) -> set[str]:
    """What the token would read like to a human: confusable letters and digits mapped to ASCII."""
    t = "".join(CONFUSABLES.get(c, c) for c in unicodedata.normalize("NFKC", token))
    t = t.replace("rn", "m").replace("vv", "w")
    base = t.translate(str.maketrans({"0": "o", "3": "e", "5": "s", "4": "a", "$": "s"}))
    return {base.replace("1", "l"), base.replace("1", "i"), base.replace("l", "i")}


def tokens_of(label: str) -> list[str]:
    return [t for t in re.split(r"[-_]", label) if t]


def _word_in(token_list: list[str], word: str) -> bool:
    return word in token_list


ALL_BRAND_TOKENS = {t for b in BRANDS for t in b.tokens}
# Ordinary words that sit one letter away from a brand name.
COMMON_WORDS = {"apply", "applied", "applies", "applet", "apples", "axiom"}
GOV_WORDS = {"gov", "govt", "pm", "pmkisan", "sarkari", "ministry", "central", "nic", "mygov", "digitalindia"}


def brand_hits(p: ParsedUrl) -> list[dict]:
    """Find brands this URL talks like but does not own."""
    hits: list[dict] = []
    labels_u = p.unicode_host.split(".")
    # Compare using the human-readable (unicode) form so look-alike letters are visible.
    _, _, _, sub_u, sld_u = split_domain(p.unicode_host) if not p.is_ip else ([], "", "", "", "")
    sld_tokens = tokens_of(sld_u)
    sub_labels = sub_u.split(".") if sub_u else []
    sub_tokens = [t for l in sub_labels for t in tokens_of(l)]
    path_text = unquote(p.path + " " + p.query).lower()

    for b in BRANDS:
        if is_official(b, p.host, p.suffix):
            continue
        btokens = sorted(set(b.tokens), key=len, reverse=True)
        found = None
        for tk in btokens:
            short = len(tk) <= 4
            # 1. exact brand word in the registered name
            if short:
                in_sld = tk in sld_tokens
            else:
                in_sld = tk in sld_u
            if in_sld and sld_u != tk:
                found = ("brand_in_domain", tk); break
            if sld_u == tk and not is_official(b, p.host, p.suffix):
                found = ("brand_wrong_domain", tk); break       # e.g. sbi.xyz, paytm.top
            # 2. brand word in a subdomain of someone else's domain: sbi.secure-login.xyz
            if (tk in sub_tokens) or (not short and any(tk in l for l in sub_labels)):
                found = ("brand_in_subdomain", tk); break
        if not found and sub_labels:
            # whole official domain pasted as a subdomain: amazon.in.account-verify.xyz
            for d in b.official:
                if d in p.subdomain + "." + p.registered_domain and not p.host.endswith("." + d):
                    found = ("brand_in_subdomain", d.split(".")[0]); break
        if not found:
            # 3. spelling tricks on a token of the registered name
            for part in [sld_u] + sld_tokens:
                if len(part) < 3:
                    continue
                for tk in btokens:
                    if part == tk or part in ALL_BRAND_TOKENS or part in COMMON_WORDS:
                        continue   # another real brand's own name is not a spelling trick
                    # short names: only digit / non-ASCII swaps (sb1, jі0) - plain l<->i swaps are too noisy
                    if len(tk) <= 4 and part.isascii() and part.isalpha():
                        pass
                    elif tk in skeleton_variants(part) and part != tk:
                        found = ("brand_homograph" if not part.isascii() else "brand_lookalike", tk); break
                    if len(tk) >= 5 and len(part) >= 5:
                        limit = 2 if len(tk) >= 8 else 1
                        if damerau(part, tk) <= limit and not (tk in part and len(part) > len(tk) + 1):
                            found = ("brand_lookalike", tk); break
                if found:
                    break
        # 4. non-ASCII tricks: the displayed name reads like the brand
        if not found and p.unicode_host != p.host:
            for lab in labels_u:
                if lab.isascii():
                    continue
                for tk in btokens:
                    if any(tk == v or (len(tk) >= 5 and tk in v) for v in skeleton_variants(lab)):
                        found = ("idn_homograph", tk); break
                if found:
                    break
        # 5. brand only in the path/query of an unrelated site
        if not found:
            for tk in btokens:
                if len(tk) >= 4 and re.search(rf"(?<![a-z]){re.escape(tk)}(?![a-z])", path_text):
                    found = ("brand_in_path", tk); break
        if found:
            hits.append({"brand": b.id, "name": b.name, "kind": b.kind, "match": found[0], "token": found[1]})
    # Keep the strongest hit per URL-relevant brand; drop weak duplicates when a stronger one exists.
    order = {"brand_homograph": 0, "idn_homograph": 0, "brand_lookalike": 1, "brand_in_subdomain": 2, "brand_in_domain": 3, "brand_wrong_domain": 3, "brand_in_path": 4}
    hits.sort(key=lambda h: order[h["match"]])
    # 'google' / 'india'-style generic brands only count if nothing more specific matched
    if len(hits) > 1:
        hits = [h for h in hits if not (h["brand"] in {"google", "govin"} and any(o["brand"] not in {"google", "govin"} for o in hits))]
    return hits[:3]


def claim_groups(p: ParsedUrl) -> set[str]:
    hay = f"{p.host} {unquote(p.path)} {unquote(p.query)}".lower()
    flat = re.sub(r"[^a-z0-9]+", "-", hay)
    out = set()
    for group, words in CLAIM_KEYWORDS.items():
        for w in words:
            ww = w.lower()
            # boundary before (so 'earn' is not found in 'learn') and at most 2 trailing letters
            if re.search(rf"(?<![a-z0-9]){re.escape(ww)}(?![a-z]{{3,}})", flat):
                out.add(group); break
    return out


# ----------------------------------------------------------------------------- main entry
def analyse(p: ParsedUrl) -> tuple[list[Finding], list[dict], set[str]]:
    """Return (findings, brand_hits, claim_groups)."""
    f: list[Finding] = []
    brands = brand_hits(p) if not p.is_ip else []
    groups = claim_groups(p)

    if p.internal:
        f.append(make("internal_address", "high", 35, host=p.unicode_host))

    # --- address form -------------------------------------------------------------------------
    if p.is_ip and not p.internal:
        f.append(make("ip_host", "high", ip=p.ip))
    if p.has_userinfo:
        f.append(make("userinfo_trick", "high"))
    if p.is_shortener:
        f.append(make("shortener", "medium", 15, host=p.host))
    if p.port and p.port not in (80, 443):
        f.append(make("odd_port", "low", port=p.port))
    if p.scheme == "http":
        f.append(make("no_https", "low", 6))

    # --- unicode / punycode -------------------------------------------------------------------
    if not p.is_ip and (p.host != p.unicode_host or any(l.startswith("xn--") for l in p.labels)):
        scripts_per_label = [{script_of(c) for c in lab if c.isalpha()} for lab in p.unicode_host.split(".")]
        mixed = any("LATIN" in s and len(s) > 1 for s in scripts_per_label)
        if mixed:
            f.append(make("idn_mixed_script", "high", unicode_host=p.unicode_host))
        else:
            f.append(make("punycode", "medium", 15, unicode_host=p.unicode_host))

    # --- brand impersonation -----------------------------------------------------------------
    strong_brand = False
    for h in brands:
        code = {
            "idn_homograph": "brand_homograph", "brand_homograph": "brand_homograph", "brand_lookalike": "brand_lookalike",
            "brand_in_subdomain": "brand_in_subdomain", "brand_in_domain": "brand_in_domain",
            "brand_wrong_domain": "brand_in_domain", "brand_in_path": "brand_in_path",
        }[h["match"]]
        sev = "medium" if code == "brand_in_path" else "high"
        if code == "brand_in_path" and (groups & (LURE_GROUPS | ACCOUNT_GROUPS)):
            sev = "high"
        f.append(make(code, sev, brand=h["name"], brand_id=h["brand"], token=h["token"], domain=p.registered_domain))
        strong_brand = strong_brand or sev == "high"

    # --- the claim that is being made ---------------------------------------------------------
    lure = groups & LURE_GROUPS
    acct = groups & ACCOUNT_GROUPS
    if groups:
        if brands and (lure or acct):
            f.append(make("claim_about_brand", "high" if not strong_brand else "medium", 20 if strong_brand else 40,
                          claims=sorted(groups), brand=brands[0]["name"]))
        elif len(groups) >= 3:
            f.append(make("claim_keywords", "medium", 14, claims=sorted(groups)))
        elif groups:
            f.append(make("claim_keywords", "low", 6, claims=sorted(groups)))

    govin = next(b for b in BRANDS if b.id == "govin")
    gov_claim = bool(groups & {"scholarship", "govt_aid"}) and not is_official(govin, p.host, p.suffix)
    if gov_claim and not p.is_ip:
        words = set(tokens_of(p.sld)) | {t for l in (p.subdomain.split(".") if p.subdomain else []) for t in tokens_of(l)}
        if words & GOV_WORDS:
            f.append(make("gov_claim_wrong_domain", "high", 35, domain=p.registered_domain, claims=sorted(groups & {"scholarship", "govt_aid"})))

    # --- domain structure -----------------------------------------------------------------------
    if not p.is_ip:
        tld = p.suffix.split(".")[-1]
        if tld in RISKY_TLDS:
            f.append(make("risky_tld", "low", 10, tld=tld))
            if lure:
                # a prize / recharge / voucher style claim on a throwaway TLD: weak signals that reinforce each other
                f.append(make("lure_on_risky_tld", "medium", 14, tld=tld, claims=sorted(lure)))
        subs = [l for l in (p.subdomain.split(".") if p.subdomain else []) if l != "www"]
        if len(subs) >= 3:
            f.append(make("many_subdomains", "low", 8, count=len(subs)))
        _hy = p.unicode_host.replace("xn--", "")
        if p.sld.replace("xn--", "").count("-") >= 2 or _hy.count("-") >= 4:
            f.append(make("many_hyphens", "low", 8))
        if p.shared_hosting:
            f.append(make("shared_hosting", "low", 10, host=p.registered_domain))
        if re.search(r"\d{4,}", p.sld) and tokens_of(p.sld) and len(p.sld) >= 12:
            f.append(make("random_looking", "low", 6))

    # --- length / encoding / parameters ---------------------------------------------------------
    n = len(p.raw)
    if n > 200:
        f.append(make("long_url", "medium", 12, length=n))
    elif n > 90:
        f.append(make("long_url", "low", 6, length=n))
    pct = len(re.findall(r"%[0-9a-fA-F]{2}", p.raw))
    if "%25" in p.raw or "%2e" in p.raw.lower() or "%2f" in p.raw.lower() and pct >= 3 or pct >= 6:
        f.append(make("encoded_chars", "low", 8, count=pct))
    if re.search(r"%[0-9a-f]{2}", p.host, re.I):
        f.append(make("encoded_host", "high"))
    try:
        pairs = parse_qsl(p.query, keep_blank_values=True)
    except ValueError:
        pairs = []
    keys = {k.lower() for k, _ in pairs}
    redirect_keys = {"url", "redirect", "redirect_uri", "redirecturl", "next", "goto", "return", "returnurl", "dest", "destination", "link", "continue", "target", "r", "u"}
    if any(k in redirect_keys and re.match(r"(?i)(https?:)?//|[a-z0-9.-]+\.[a-z]{2,}/", v) for k, v in pairs):
        f.append(make("redirect_param", "medium", 14))
    secret_keys = {"password", "passwd", "pass", "pin", "otp", "cvv", "cvc", "card", "cardno", "upi_pin", "mpin", "aadhaar", "aadhar", "pan"}
    if keys & secret_keys:
        f.append(make("sensitive_param", "high", 30, keys=sorted(keys & secret_keys)))
    if any(len(v) >= 120 and re.fullmatch(r"[A-Za-z0-9+/=_-]+", v) for _, v in pairs):
        f.append(make("opaque_param", "low", 6))
    if p.path.lower().endswith(DANGEROUS_EXT):
        f.append(make("dangerous_file", "high", ext=p.path.lower().rsplit(".", 1)[-1]))
    return f, brands, groups


def local_score(findings: list[Finding]) -> int:
    return min(100, sum(x.points for x in findings))


def local_is_suspicious(findings: list[Finding]) -> bool:
    """One weak sign is never enough: needs any high finding, or a total of 30+ points."""
    if any(x.severity == "high" for x in findings):
        return True
    return local_score(findings) >= 30
