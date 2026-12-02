"""SSRF protection. Every outbound connection made on behalf of a user goes through here.

Rules
  * http/https only, ports 80 and 443 only.
  * No credentials in the URL.
  * Host must be a public DNS name or a *global* IP. Localhost, private ranges, link-local
    (cloud metadata 169.254.169.254), CGNAT, multicast, reserved, IPv6 transition ranges that can
    embed IPv4, and odd IP spellings (decimal / hex / octal) are all refused.
  * The name is resolved ONCE here and the caller connects to that exact IP ("pinning"), so a DNS
    answer that changes between check and use (DNS rebinding) cannot reach an internal address.
  * Every redirect hop is validated again by the caller.
"""
from __future__ import annotations

import asyncio
import ipaddress
import socket
from typing import Awaitable, Callable

from .urls import canonical_ip

ALLOWED_PORTS = {80, 443}
BLOCKED_NAMES = {"localhost", "localhost.localdomain", "metadata.google.internal", "metadata", "instance-data", "kubernetes.default"}
BLOCKED_SUFFIXES = (".localhost", ".local", ".internal", ".lan", ".home", ".home.arpa", ".intranet", ".corp", ".private", ".cluster.local", ".svc")
EXTRA_BLOCKED_V6 = [ipaddress.ip_network(n) for n in ("64:ff9b::/96", "64:ff9b:1::/48", "2002::/16", "2001::/32", "100::/64", "fec0::/10")]
EXTRA_BLOCKED_V4 = [ipaddress.ip_network(n) for n in ("0.0.0.0/8", "100.64.0.0/10", "169.254.0.0/16", "192.0.0.0/24", "192.88.99.0/24", "198.18.0.0/15", "240.0.0.0/4")]

Resolver = Callable[[str, int], Awaitable[list[str]]]


class BlockedDestination(Exception):
    """Raised when a destination must not be contacted. `code` is stable and translatable."""

    def __init__(self, code: str, detail: str = ""):
        super().__init__(code if not detail else f"{code}: {detail}")
        self.code = code
        self.detail = detail


def ip_is_public(ip_text: str) -> bool:
    try:
        ip = ipaddress.ip_address(ip_text)
    except ValueError:
        return False
    if isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped:
        ip = ip.ipv4_mapped
    if not ip.is_global or ip.is_multicast or ip.is_loopback or ip.is_link_local or ip.is_private or ip.is_reserved or ip.is_unspecified:
        return False
    nets = EXTRA_BLOCKED_V6 if ip.version == 6 else EXTRA_BLOCKED_V4
    return not any(ip in n for n in nets)


async def default_resolver(host: str, port: int) -> list[str]:
    loop = asyncio.get_running_loop()
    infos = await loop.getaddrinfo(host, port, type=socket.SOCK_STREAM)
    out: list[str] = []
    for fam, _, _, _, sockaddr in infos:
        if sockaddr[0] not in out:
            out.append(sockaddr[0])
    return out


def check_scheme_port_userinfo(scheme: str, port: int | None, has_userinfo: bool) -> int:
    if scheme not in {"http", "https"}:
        raise BlockedDestination("bad_scheme", scheme)
    if has_userinfo:
        raise BlockedDestination("credentials_in_url")
    eff = port or (443 if scheme == "https" else 80)
    if eff not in ALLOWED_PORTS:
        raise BlockedDestination("port_not_allowed", str(eff))
    return eff


async def resolve_public(host: str, port: int, resolver: Resolver | None = None) -> str:
    """Return one public IP for `host`, or raise BlockedDestination."""
    h = host.lower().rstrip(".")
    if h in BLOCKED_NAMES or h.endswith(BLOCKED_SUFFIXES):
        raise BlockedDestination("internal_hostname", h)
    lit = canonical_ip(h)
    if lit:
        if not ip_is_public(lit):
            raise BlockedDestination("private_or_reserved_ip", lit)
        return lit
    if "." not in h:
        raise BlockedDestination("internal_hostname", h)
    try:
        ips = await (resolver or default_resolver)(h, port)
    except (socket.gaierror, OSError, asyncio.TimeoutError) as e:
        raise BlockedDestination("dns_failed", type(e).__name__) from e
    if not ips:
        raise BlockedDestination("dns_failed", "no_records")
    # ALL answers must be public: a name that also points inside the network is refused outright.
    for ip in ips:
        if not ip_is_public(ip):
            raise BlockedDestination("resolves_to_private_ip", ip)
    return ips[0]
