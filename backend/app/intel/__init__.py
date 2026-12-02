from __future__ import annotations

import asyncio

import httpx

from ..config import Settings
from .base import COMPLETED, IntelResult
from .sources import PhishTank, SafeBrowsing, VirusTotal


class IntelRegistry:
    def __init__(self, settings: Settings, transport: httpx.AsyncBaseTransport | None = None):
        self.settings = settings
        self.transport = transport
        self.sources = [SafeBrowsing(settings.gsb_key), VirusTotal(settings.vt_key), PhishTank(settings.phishtank_enabled, settings.phishtank_key)]

    def status(self) -> dict:
        return {s.name: {"configured": bool(s.configured)} for s in self.sources}

    @property
    def any_configured(self) -> bool:
        return any(s.configured for s in self.sources)

    async def check(self, url: str, enabled: bool = True) -> list[IntelResult]:
        """Query every configured source in parallel. Never raises."""
        if not enabled:
            return [IntelResult(s.name, "not_configured", {"reason": "disabled_by_user"}) for s in self.sources]
        active = [s for s in self.sources if s.configured]
        skipped = [IntelResult(s.name, "not_configured") for s in self.sources if not s.configured]
        if not active:
            return skipped
        async with httpx.AsyncClient(transport=self.transport, timeout=self.settings.intel_timeout, trust_env=True) as client:
            async def one(s):
                try:
                    return await asyncio.wait_for(s.check(client, url), self.settings.intel_timeout + 1)
                except asyncio.TimeoutError:
                    return IntelResult(s.name, "unavailable", {"reason": "timeout"})
                except Exception as e:  # a bad adapter must never break the scan
                    return IntelResult(s.name, "error", {"reason": type(e).__name__})
            got = await asyncio.gather(*(one(s) for s in active))
        return list(got) + skipped
