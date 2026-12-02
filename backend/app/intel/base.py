"""Common types for threat-intelligence sources.

Status vocabulary (never invented; every value below corresponds to a real outcome):
  listed          source reports the URL as dangerous                         -> can make verdict 'malicious'
  weak_signal     source has low-confidence flags (e.g. one scanner engine)   -> can make verdict 'suspicious'
  clear           source was queried and has NO match. NOT proof of safety.
  not_found       source has no record of this URL (never submitted)
  not_configured  no API key / source disabled                                -> check not performed
  rate_limited    quota exhausted                                              -> check not performed
  unavailable     network error / timeout / 5xx                                -> check not performed
  error           unexpected response (bad key, malformed JSON)                -> check not performed
"""
from __future__ import annotations

import time
from dataclasses import dataclass, field
from urllib.parse import urlsplit, urlunsplit

COMPLETED = {"listed", "weak_signal", "clear", "not_found"}


@dataclass
class IntelResult:
    source: str
    status: str
    detail: dict = field(default_factory=dict)

    def as_dict(self) -> dict:
        return {"source": self.source, "status": self.status, "completed": self.status in COMPLETED, "detail": self.detail}


def sanitise_for_third_party(url: str) -> str:
    """Remove parts that can carry secrets before a URL is shared: credentials and the #fragment."""
    s = urlsplit(url)
    host = s.hostname or ""
    if s.port:
        host = f"{host}:{s.port}"
    return urlunsplit((s.scheme, host, s.path, s.query, ""))


class TTLCache:
    """Tiny in-memory cache so repeated lookups do not burn API quota. Holds URLs only, never messages."""

    def __init__(self, ttl: float = 600.0, max_items: int = 512):
        self.ttl, self.max, self._d = ttl, max_items, {}

    def get(self, key):
        v = self._d.get(key)
        if v and time.monotonic() - v[0] < self.ttl:
            return v[1]
        self._d.pop(key, None)
        return None

    def put(self, key, value):
        if len(self._d) >= self.max:
            self._d.pop(next(iter(self._d)))
        self._d[key] = (time.monotonic(), value)


class RateBudget:
    """Client-side limiter so we stop *before* the provider does (e.g. VirusTotal: 4/min, 500/day)."""

    def __init__(self, per_minute: int, per_day: int):
        self.pm, self.pd = per_minute, per_day
        self.minute: list[float] = []
        self.day: list[float] = []

    def try_take(self) -> bool:
        now = time.monotonic()
        self.minute = [t for t in self.minute if now - t < 60]
        self.day = [t for t in self.day if now - t < 86400]
        if len(self.minute) >= self.pm or len(self.day) >= self.pd:
            return False
        self.minute.append(now); self.day.append(now)
        return True
