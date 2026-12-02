"""Environment-driven settings. Read once at import; tests build Settings() explicitly."""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]


def _bool(name: str, default: bool) -> bool:
    v = os.environ.get(name)
    return default if v is None or v == "" else v.strip().lower() in {"1", "true", "yes", "on"}


def _int(name: str, default: int) -> int:
    try:
        return int(os.environ.get(name, "") or default)
    except ValueError:
        return default


def _origins() -> list[str]:
    raw = os.environ.get("ALLOWED_ORIGINS") or (
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173"
    )
    return [o.strip() for o in raw.split(",") if o.strip()]


@dataclass
class Settings:
    ml_project_dir: Path = field(default_factory=lambda: Path(
        os.environ.get("ML_PROJECT_DIR") or REPO_ROOT / "ml" / "sms-spam-classifier").resolve())
    model_path: Path | None = None
    strict_model_version: bool = field(default_factory=lambda: _bool("STRICT_MODEL_VERSION", False))

    allowed_origins: list[str] = field(default_factory=_origins)
    rate_limit_per_minute: int = field(default_factory=lambda: _int("RATE_LIMIT_PER_MINUTE", 30))
    max_body_bytes: int = 64 * 1024
    max_message_chars: int = 5000          # same limit as the frontend text box
    max_url_chars: int = 2048
    max_urls: int = 10                     # same cap as the frontend URL extractor
    url_concurrency: int = 3

    link_network_checks: bool = field(default_factory=lambda: _bool("LINK_NETWORK_CHECKS", True))
    link_resolve: str = field(default_factory=lambda: (os.environ.get("LINK_RESOLVE_REDIRECTS") or "shorteners").lower())
    link_timeout: float = field(default_factory=lambda: float(os.environ.get("LINK_TIMEOUT_SECONDS") or 5))
    link_max_redirects: int = field(default_factory=lambda: _int("LINK_MAX_REDIRECTS", 5))
    # Honour HTTP(S)_PROXY for outbound link checks. Off by default: the SSRF guard pins the
    # destination IP, which a proxy would bypass.
    link_trust_env_proxy: bool = field(default_factory=lambda: _bool("LINK_TRUST_ENV_PROXY", False))

    gsb_key: str = field(default_factory=lambda: os.environ.get("GOOGLE_SAFE_BROWSING_API_KEY", "").strip())
    vt_key: str = field(default_factory=lambda: os.environ.get("VIRUSTOTAL_API_KEY", "").strip())
    phishtank_enabled: bool = field(default_factory=lambda: _bool("PHISHTANK_ENABLED", False))
    phishtank_key: str = field(default_factory=lambda: os.environ.get("PHISHTANK_APP_KEY", "").strip())
    intel_timeout: float = 4.0

    def __post_init__(self) -> None:
        if self.model_path is None:
            self.model_path = Path(os.environ.get("MODEL_PATH") or self.ml_project_dir / "models" / "spam_classifier.joblib")
        if self.link_resolve not in {"off", "shorteners", "all"}:
            self.link_resolve = "shorteners"
