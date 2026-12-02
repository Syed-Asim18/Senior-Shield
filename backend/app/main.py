"""SeniorShield backend: ML spam prediction + Link Scanner.

Endpoints
  GET  /api/health
  POST /api/analyze/message    ML spam prediction for one message
  POST /api/analyze/link       Link Scanner for a URL / short link / text containing URLs
  POST /api/analyze/combined   ML prediction + every URL in the message, one round trip

The Indian rule-based engine runs in the browser (it is the existing JavaScript engine). The frontend
merges its result with this API's output (see frontend/src/utils/hybridEngine.js). Message text is
never logged and never sent to a third party; only extracted URL strings can be, and only to
threat-intel services the operator configured and the user did not switch off.
"""
from __future__ import annotations

import asyncio
import logging
import os
import time
import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from . import __version__
from .config import Settings
from .intel import IntelRegistry
from .linkscan.analyzer import analyse_url
from .linkscan.urls import extract_urls
from .ml_service import MLService, ModelUnavailable
from .ratelimit import RateLimiter
from .schemas import CombinedRequest, LinkRequest, MessageRequest

log = logging.getLogger("seniorshield.api")


def error(status: int, code: str, message: str, **extra) -> JSONResponse:
    return JSONResponse({"error": {"code": code, "message": message, **extra}}, status_code=status)


def create_app(settings: Settings | None = None, *, ml: MLService | None = None, intel: IntelRegistry | None = None,
               resolver=None, redirect_transport=None) -> FastAPI:
    s = settings or Settings()
    logging.basicConfig(level=os.environ.get("LOG_LEVEL", "INFO"))
    ml_service = ml or MLService(s)
    intel_registry = intel or IntelRegistry(s)
    limiter = RateLimiter(s.rate_limit_per_minute)
    started = time.time()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        if ml is None:                  # tests may inject an already-prepared service
            ml_service.load()           # ONCE at startup; never retrains
        yield

    app = FastAPI(title="SeniorShield API", version=__version__, lifespan=lifespan, docs_url="/api/docs", openapi_url="/api/openapi.json")
    app.state.ml, app.state.intel, app.state.settings = ml_service, intel_registry, s

    app.add_middleware(CORSMiddleware, allow_origins=s.allowed_origins, allow_methods=["GET", "POST"],
                       allow_headers=["Content-Type"], max_age=600)

    @app.middleware("http")
    async def guard(request: Request, call_next):
        rid = uuid.uuid4().hex[:12]
        if request.url.path.startswith("/api/analyze"):
            cl = request.headers.get("content-length")
            if cl and cl.isdigit() and int(cl) > s.max_body_bytes:
                return error(413, "payload_too_large", "Request is too large.")
            ip = request.client.host if request.client else "unknown"
            ok, retry = limiter.check(ip)
            if not ok:
                r = error(429, "rate_limited", "Too many requests. Please wait a moment and try again.", retry_after=retry)
                r.headers["Retry-After"] = str(retry)
                return r
        t0 = time.perf_counter()
        resp = await call_next(request)
        resp.headers.update({"X-Request-Id": rid, "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
                             "Cache-Control": "no-store", "X-Frame-Options": "DENY"})
        # Only metadata is logged: never the message text or URLs.
        log.info("%s %s -> %s in %dms [%s]", request.method, request.url.path, resp.status_code, (time.perf_counter() - t0) * 1000, rid)
        return resp

    @app.exception_handler(RequestValidationError)
    async def on_validation(request: Request, exc: RequestValidationError):
        fields = sorted({".".join(str(x) for x in e.get("loc", ())[1:]) or "body" for e in exc.errors()})
        types = {e.get("type", "") for e in exc.errors()}
        code = "too_long" if any("too_long" in t or "string_too_long" in t for t in types) else "empty_input" if any("value_error" in t for t in types) else "invalid_request"
        return error(422, code, "The request was not valid.", fields=fields)   # never echo the input back

    # ------------------------------------------------------------------ helpers
    async def scan_urls(urls: list[str], use_intel: bool, resolve: bool) -> list[dict]:
        sem = asyncio.Semaphore(s.url_concurrency)

        async def one(u: str):
            async with sem:
                return await analyse_url(u, s, intel_registry, use_intel=use_intel, resolve_redirects_opt=resolve,
                                         resolver=resolver, redirect_transport=redirect_transport)
        return list(await asyncio.gather(*(one(u) for u in urls)))

    def ml_block(message: str) -> dict:
        try:
            res = ml_service.predict([message])[0]
        except ModelUnavailable as e:
            return {"status": "unavailable", "reason": e.status, "message": e.message[:300]}
        except Exception as e:
            return {"status": "unavailable", "reason": "prediction_failed", "message": type(e).__name__}
        info = ml_service.info
        return {"status": "ok", **res, "model": {"name": "TF-IDF (word + char) + calibrated linear SVM",
                "task": "spam/ham (UCI SMS Spam Collection)", "artifact_sha256": info.get("artifact_sha256"),
                "warnings": ml_service.warnings}}

    def privacy_block(use_intel: bool) -> dict:
        return {"message_text_shared_with_third_parties": False,
                "urls_shared_with_threat_intel": use_intel and intel_registry.any_configured,
                "network_checks": s.link_network_checks}

    # ------------------------------------------------------------------ routes
    @app.get("/api/health")
    async def health():
        m = ml_service.health()
        return {"status": "ok" if m["ready"] else "degraded", "version": __version__, "uptime_s": int(time.time() - started),
                "model": m, "link_scanner": {"network_checks": s.link_network_checks, "resolve_redirects": s.link_resolve},
                "threat_intel": intel_registry.status(),
                "limits": {"max_message_chars": s.max_message_chars, "max_urls": s.max_urls, "rate_limit_per_minute": s.rate_limit_per_minute}}

    @app.post("/api/analyze/message")
    async def analyze_message(req: MessageRequest):
        if len(req.message) > s.max_message_chars:
            return error(422, "too_long", "Message is too long.")
        block = ml_block(req.message)
        if block["status"] != "ok":
            return error(503, "model_unavailable", "The spam model is not available.", reason=block["reason"])
        return {"ml": block}

    @app.post("/api/analyze/link")
    async def analyze_link(req: LinkRequest):
        text = req.input.strip()
        urls, truncated = extract_urls(text, s.max_urls)
        if not urls:
            single = text if (" " not in text and "\n" not in text) else None
            if single:
                return error(422, "invalid_url", "That does not look like a web address.")
            return error(422, "no_url_found", "No web address was found in the text.")
        reports = await scan_urls(urls, req.use_threat_intel, req.resolve_redirects)
        return {"url_count": len(urls), "truncated": truncated, "urls": reports, "privacy": privacy_block(req.use_threat_intel)}

    @app.post("/api/analyze/combined")
    async def analyze_combined(req: CombinedRequest):
        urls, truncated = extract_urls(req.message, s.max_urls)
        ml_task = asyncio.to_thread(ml_block, req.message)
        reports_task = scan_urls(urls, req.use_threat_intel, req.resolve_redirects) if urls else asyncio.sleep(0, result=[])
        block, reports = await asyncio.gather(ml_task, reports_task)
        return {"ml": block, "url_count": len(urls), "truncated": truncated, "urls": reports, "privacy": privacy_block(req.use_threat_intel)}

    return app


app = create_app()
