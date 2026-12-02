"""URL extraction and parsing. Pure functions: nothing here touches the network."""
from __future__ import annotations

import ipaddress
import re
import socket
import unicodedata
from dataclasses import dataclass, field
from urllib.parse import urlsplit

# Endings we recognise when a link is written without http:// (same idea as the frontend extractor).
FINDABLE_TLDS = (
    "com in net org co app apk info online site live shop store cc me io "
    "xyz top club icu buzz click link vip tk ml ga cf gq work rest monster bank gov edu"
).split()

# Two-label public suffixes seen in India and common elsewhere. Not the full Public Suffix List
# (kept dependency-free); unknown suffixes fall back to "last two labels".
MULTI_SUFFIXES = {
    "co.in", "org.in", "net.in", "gov.in", "nic.in", "ac.in", "edu.in", "res.in", "firm.in", "gen.in",
    "ind.in", "bank.in", "fin.in", "co.uk", "org.uk", "ac.uk", "gov.uk", "com.au", "net.au", "co.nz",
    "com.sg", "co.za", "com.br", "com.cn", "co.jp", "com.pk", "com.bd", "com.np", "com.lk", "com.my",
}
# Hosts where anybody can create a sub-site. Each subdomain is effectively a different owner.
SHARED_HOSTING = {
    "github.io", "vercel.app", "netlify.app", "web.app", "firebaseapp.com", "blogspot.com", "weebly.com",
    "wixsite.com", "pages.dev", "workers.dev", "herokuapp.com", "glitch.me", "repl.co", "onrender.com",
    "ngrok.io", "ngrok-free.app", "trycloudflare.com", "000webhostapp.com", "sites.google.com",
    "duckdns.org", "no-ip.org", "ddns.net", "hopto.org", "myshopify.com", "carrd.co", "webflow.io",
    "surge.sh", "netlify.com", "r2.dev", "amazonaws.com", "azurewebsites.net", "cloudfront.net",
}
URL_SHORTENERS = {
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "is.gd", "cutt.ly", "rb.gy", "shorturl.at", "ow.ly",
    "tiny.cc", "rebrand.ly", "bl.ink", "buff.ly", "shorte.st", "lnkd.in", "t.ly", "s.id", "v.gd",
    "qr.ae", "u.to", "clck.ru", "tr.im", "soo.gd", "short.io", "linktr.ee", "wa.me", "amzn.to", "fkrt.it",
}
_SHORT_ALT = "|".join(re.escape(d) for d in sorted(URL_SHORTENERS, key=len, reverse=True))
_BARE = rf"(?<![@\w.-])(?:(?:{_SHORT_ALT})(?:/[^\s<>\"')]*)?|(?:[a-z0-9-]+\.)+(?:{'|'.join(FINDABLE_TLDS)})\b(?:/[^\s<>\"')]*)?)"
URL_PATTERN = re.compile(rf"(?:https?://|www\.)[^\s<>\"')]+|{_BARE}", re.IGNORECASE)
RISKY_TLDS = set("xyz top club icu buzz click link vip tk ml ga cf gq work rest monster cyou sbs cfd lol".split())
DANGEROUS_EXT = (".apk", ".exe", ".scr", ".msi", ".bat", ".cmd", ".jar", ".vbs", ".ps1", ".zip", ".rar", ".7z", ".iso", ".dmg")

INTERNAL_NAMES = {"localhost", "localhost.localdomain", "metadata", "instance-data", "kubernetes"}
INTERNAL_SUFFIXES = (".localhost", ".local", ".internal", ".lan", ".home", ".home.arpa", ".intranet", ".corp", ".private")

_NUMERIC_HOST = re.compile(r"^(?:0x[0-9a-f]+|\d+)(?:\.(?:0x[0-9a-f]+|\d+)){0,3}$", re.I)


class InvalidUrl(ValueError):
    """The text cannot be read as a URL."""


@dataclass
class ParsedUrl:
    raw: str
    normalized: str
    scheme: str
    host: str                    # lower-case, IDNA (punycode) form
    unicode_host: str            # human readable form
    port: int | None
    has_userinfo: bool
    path: str
    query: str
    is_ip: bool
    ip: str | None               # canonical dotted/colon form if is_ip (handles decimal/hex/octal)
    labels: list[str] = field(default_factory=list)
    suffix: str = ""
    registered_domain: str = ""
    subdomain: str = ""
    sld: str = ""                # the label just left of the suffix
    shared_hosting: bool = False
    is_shortener: bool = False
    explicit_scheme: bool = True
    internal: bool = False       # localhost / .local / .internal names or a non-public IP


def extract_urls(text: str, limit: int = 10) -> tuple[list[str], bool]:
    """Return (urls, truncated). Order of appearance, de-duplicated."""
    found: list[str] = []
    seen: set[str] = set()
    more = False
    for m in URL_PATTERN.finditer(text or ""):
        cleaned = re.sub(r"[.,;:!?)\]>]+$", "", m.group(0))
        if len(cleaned) <= 3 or cleaned.lower() in seen:
            continue
        if len(found) >= limit:
            more = True
            break
        seen.add(cleaned.lower())
        found.append(cleaned)
    return found, more


def canonical_ip(host: str) -> str | None:
    """Parse any spelling of an IP (decimal 2130706433, hex 0x7f.1, octal 017700000001, IPv6)."""
    h = host.strip("[]")
    try:
        return str(ipaddress.ip_address(h))
    except ValueError:
        pass
    if _NUMERIC_HOST.match(h):
        try:
            return socket.inet_ntoa(socket.inet_aton(h))
        except OSError:
            return None
    return None


def split_domain(host: str) -> tuple[list[str], str, str, str, str]:
    labels = host.split(".")
    suffix = labels[-1]
    if len(labels) >= 3 and ".".join(labels[-2:]) in MULTI_SUFFIXES:
        suffix = ".".join(labels[-2:])
    n = suffix.count(".") + 1
    if len(labels) <= n:
        return labels, suffix, host, "", labels[0]
    sld = labels[-n - 1]
    registered = ".".join(labels[-n - 1:])
    sub = ".".join(labels[:-n - 1])
    return labels, suffix, registered, sub, sld


def parse_url(raw: str, max_chars: int = 2048) -> ParsedUrl:
    raw = (raw or "").strip()
    if not raw:
        raise InvalidUrl("empty")
    if len(raw) > max_chars:
        raise InvalidUrl("too_long")
    if re.search(r"[\s\x00-\x1f]", raw):
        raise InvalidUrl("whitespace_or_control")
    explicit = bool(re.match(r"^[a-z][a-z0-9+.-]*://", raw, re.I))
    # "javascript:", "data:", "mailto:" ... (but not "example.com:8080/x", where the colon is followed by a port)
    if not explicit and re.match(r"^[a-z][a-z0-9+.-]*:(?!\d+(/|$))", raw, re.I):
        raise InvalidUrl("unsupported_scheme")
    candidate = raw if explicit else f"http://{raw}"
    try:
        sp = urlsplit(candidate)
        port = sp.port
    except ValueError as e:
        raise InvalidUrl("malformed") from e
    scheme = sp.scheme.lower()
    if scheme not in {"http", "https"}:
        raise InvalidUrl("unsupported_scheme")
    host = (sp.hostname or "").rstrip(".")
    if not host:
        raise InvalidUrl("no_host")
    host = unicodedata.normalize("NFKC", host).lower()
    ip = canonical_ip(host)
    if ip:
        ascii_host, unicode_host = ip, ip
    else:
        try:
            ascii_host = host.encode("idna").decode("ascii")
        except UnicodeError as e:
            raise InvalidUrl("bad_host") from e
        if len(ascii_host) > 253 or any(not l or len(l) > 63 for l in ascii_host.split(".")):
            raise InvalidUrl("bad_host")
        if not re.fullmatch(r"[a-z0-9_.-]+", ascii_host):
            raise InvalidUrl("bad_host")
        try:
            unicode_host = ascii_host.encode("ascii").decode("idna")
        except UnicodeError:
            unicode_host = host
        if "." not in ascii_host and ascii_host not in INTERNAL_NAMES:
            raise InvalidUrl("no_dot_in_host")
    labels, suffix, registered, sub, sld = ([ascii_host], "", ascii_host, "", ascii_host) if ip else split_domain(ascii_host)
    internal = ascii_host in INTERNAL_NAMES or ascii_host.endswith(INTERNAL_SUFFIXES)
    if ip:
        from .ssrf import ip_is_public
        internal = not ip_is_public(ip)
    shared = False
    if not ip:
        shared = any(ascii_host == s or ascii_host.endswith("." + s) for s in SHARED_HOSTING)
    normalized = f"{scheme}://{ascii_host if not ip or ':' not in ascii_host else '[' + ascii_host + ']'}"
    if port and not ((scheme == "http" and port == 80) or (scheme == "https" and port == 443)):
        normalized += f":{port}"
    normalized += sp.path or "/"
    if sp.query:
        normalized += "?" + sp.query
    return ParsedUrl(
        raw=raw, normalized=normalized, scheme=scheme, host=ascii_host, unicode_host=unicode_host,
        port=port, has_userinfo=bool(sp.username or sp.password or "@" in sp.netloc),
        path=sp.path, query=sp.query, is_ip=bool(ip), ip=ip, labels=labels, suffix=suffix,
        registered_domain=registered, subdomain=sub, sld=sld, shared_hosting=shared,
        is_shortener=ascii_host in URL_SHORTENERS or registered in URL_SHORTENERS, explicit_scheme=explicit, internal=internal,
    )
