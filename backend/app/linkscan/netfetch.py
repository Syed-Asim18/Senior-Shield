"""Safe redirect resolution and TLS inspection.

What is (and is not) done with a submitted URL:
  * We send ONE bodyless GET per hop and close the connection after reading the response headers.
    The page body is never downloaded, parsed or executed. No JavaScript, no cookies, no auth.
  * Every hop (including the first) is validated by ssrf.resolve_public and we connect to the
    validated IP, passing the real hostname for Host/SNI so certificates are still verified.
  * Limits: max redirects, a total deadline, header-only reads.
  * Content-Type / Content-Disposition of the final response are inspected only to warn about
    downloads (apk/exe/zip/...). The file itself is never fetched.
"""
from __future__ import annotations

import asyncio
import ssl
import time
from datetime import datetime, timezone
from urllib.parse import urljoin, urlsplit

import httpx

from .ssrf import BlockedDestination, Resolver, check_scheme_port_userinfo, resolve_public
from .urls import DANGEROUS_EXT, InvalidUrl, parse_url

USER_AGENT = "SeniorShield-LinkScanner/1.0 (+safety check; header-only; no JS)"
REDIRECT_CODES = {301, 302, 303, 307, 308}
RISKY_TYPES = ("application/vnd.android.package-archive", "application/x-msdownload", "application/x-dosexec",
               "application/octet-stream", "application/zip", "application/x-zip", "application/x-rar",
               "application/java-archive", "application/x-apple-diskimage", "application/x-msi")


async def resolve_redirects(url: str, *, max_redirects: int = 5, timeout: float = 5.0,
                            resolver: Resolver | None = None, transport: httpx.AsyncBaseTransport | None = None) -> dict:
    """Follow redirects safely. Never raises: failures are reported in the result."""
    result: dict = {"attempted": True, "performed": False, "chain": [], "final_url": None,
                    "blocked": None, "error": None, "download": None, "content_type": None}
    deadline = time.monotonic() + timeout
    current = url
    try:
        async with httpx.AsyncClient(transport=transport, follow_redirects=False, trust_env=False,
                                     headers={"User-Agent": USER_AGENT, "Accept": "text/html,*/*;q=0.5", "Accept-Encoding": "identity"},
                                     timeout=httpx.Timeout(min(timeout, 5.0))) as client:
            for hop in range(max_redirects + 1):
                remaining = deadline - time.monotonic()
                if remaining <= 0:
                    result["error"] = "timeout"
                    break
                try:
                    p = parse_url(current)
                    port = check_scheme_port_userinfo(p.scheme, p.port, p.has_userinfo)
                    ip = await asyncio.wait_for(resolve_public(p.host, port, resolver), timeout=min(remaining, 3.0))
                except InvalidUrl as e:
                    result["error"] = "invalid_redirect_target"
                    result["chain"].append({"url": current[:300], "status": None, "blocked": "invalid_url"})
                    break
                except BlockedDestination as e:
                    result["blocked"] = e.code
                    result["chain"].append({"url": current[:300], "status": None, "blocked": e.code})
                    break
                except asyncio.TimeoutError:
                    result["error"] = "timeout"
                    break
                netloc_ip = f"[{ip}]" if ":" in ip else ip
                target = f"{p.scheme}://{netloc_ip}:{port}{p.path or '/'}" + (f"?{p.query}" if p.query else "")
                headers = {"Host": p.host if port in (80, 443) else f"{p.host}:{port}"}
                ext = {"sni_hostname": p.host} if p.scheme == "https" else {}
                async def fetch_headers():
                    # Leaving the `async with` closes the connection WITHOUT reading the body.
                    async with client.stream("GET", target, headers=headers, extensions=ext,
                                             timeout=httpx.Timeout(min(remaining, 5.0))) as resp:
                        return (resp.status_code, (resp.headers.get("content-type") or "").split(";")[0].strip().lower(),
                                (resp.headers.get("content-disposition") or "").lower(), resp.headers.get("location"))
                try:
                    # httpx timeouts are per network operation; this is the hard wall-clock limit for the hop.
                    status, ctype, disp, loc = await asyncio.wait_for(fetch_headers(), timeout=remaining)
                except (httpx.TimeoutException, asyncio.TimeoutError):
                    result["error"] = "timeout"; break
                except httpx.ConnectError as e:
                    result["error"] = "tls_error" if isinstance(e.__cause__, ssl.SSLError) or "SSL" in str(e) or "CERTIFICATE" in str(e).upper() else "connect_failed"
                    break
                except httpx.HTTPError:
                    result["error"] = "request_failed"; break
                result["performed"] = True
                result["chain"].append({"url": current[:300], "status": status, "blocked": None})
                result["final_url"] = current
                if status in REDIRECT_CODES and loc:
                    if len(loc) > 2048:
                        result["error"] = "redirect_target_too_long"; break
                    current = urljoin(current, loc)
                    if hop == max_redirects:
                        result["error"] = "too_many_redirects"
                    continue
                result["content_type"] = ctype or None
                if "attachment" in disp or ctype in RISKY_TYPES or urlsplit(current).path.lower().endswith(DANGEROUS_EXT):
                    result["download"] = {"content_type": ctype or None, "attachment": "attachment" in disp}
                break
            else:
                result["error"] = "too_many_redirects"
    except Exception as e:  # defensive: a scanner must never crash the request
        result["error"] = f"unexpected:{type(e).__name__}"
    return result


def _name(rdn) -> str:
    return ", ".join(v for tup in rdn for (_, v) in tup) if rdn else ""


async def check_tls(host: str, *, timeout: float = 5.0, resolver: Resolver | None = None) -> dict:
    """TLS handshake only (no HTTP request). Reports whether HTTPS works and certificate facts."""
    out: dict = {"checked": True, "https_available": None, "valid": None, "error": None, "blocked": None, "certificate": None}
    try:
        ip = await asyncio.wait_for(resolve_public(host, 443, resolver), timeout=min(timeout, 3.0))
    except BlockedDestination as e:
        out.update(checked=False, blocked=e.code)
        return out
    except asyncio.TimeoutError:
        out.update(checked=False, error="timeout")
        return out

    def handshake() -> dict:
        import socket
        ctx = ssl.create_default_context()
        ctx.minimum_version = ssl.TLSVersion.TLSv1_2
        with socket.create_connection((ip, 443), timeout=timeout) as raw:
            with ctx.wrap_socket(raw, server_hostname=host) as tls:
                c = tls.getpeercert()
                return {"cert": c, "version": tls.version()}

    try:
        got = await asyncio.wait_for(asyncio.to_thread(handshake), timeout=timeout + 1)
    except ssl.SSLCertVerificationError as e:
        out.update(https_available=True, valid=False, error=f"cert_invalid:{(e.verify_message or 'verify_failed')[:80]}")
        return out
    except ssl.SSLError as e:
        out.update(https_available=False, error=f"tls_error:{(getattr(e, 'reason', None) or 'handshake')}"[:80])
        return out
    except (OSError, asyncio.TimeoutError) as e:
        out.update(https_available=False, error="no_https_connection" if not isinstance(e, asyncio.TimeoutError) else "timeout")
        return out
    c = got["cert"] or {}
    try:
        nb = datetime.strptime(c["notBefore"], "%b %d %H:%M:%S %Y %Z").replace(tzinfo=timezone.utc)
        na = datetime.strptime(c["notAfter"], "%b %d %H:%M:%S %Y %Z").replace(tzinfo=timezone.utc)
    except (KeyError, ValueError):
        nb = na = None
    now = datetime.now(timezone.utc)
    out.update(https_available=True, valid=True, certificate={
        "issuer": _name(c.get("issuer")), "subject": _name(c.get("subject")),
        "not_before": nb.date().isoformat() if nb else None, "not_after": na.date().isoformat() if na else None,
        "days_valid_so_far": (now - nb).days if nb else None, "days_left": (na - now).days if na else None,
        "tls_version": got.get("version"),
        "san_count": len(c.get("subjectAltName", ())),
    })
    return out
