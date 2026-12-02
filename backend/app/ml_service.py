"""Loads the EXISTING trained classifier once and serves predictions through its own interface.

This module never trains, never swaps in another model and never fabricates a score. It imports the
`spamclf` package from the preserved ML project (ml/sms-spam-classifier) and calls
`spamclf.predict.load_model` / `spamclf.predict.predict`.

Status values: not_loaded | loaded | loaded_with_warnings | missing | incompatible | error
"""
from __future__ import annotations

import hashlib
import importlib
import json
import logging
import sys
import warnings
from pathlib import Path

from .config import Settings

log = logging.getLogger("seniorshield.ml")


class ModelUnavailable(Exception):
    def __init__(self, status: str, message: str):
        super().__init__(message)
        self.status = status
        self.message = message


class MLService:
    def __init__(self, settings: Settings):
        self.s = settings
        self.status = "not_loaded"
        self.error: str | None = None
        self.warnings: list[str] = []
        self.model = None
        self._predict = None
        self.info: dict = {}

    # ------------------------------------------------------------------ loading
    def load(self) -> None:
        self.model = self._predict = None
        self.error, self.warnings = None, []
        mp, proj = Path(self.s.model_path), Path(self.s.ml_project_dir)
        if not mp.is_file():
            self.status, self.error = "missing", f"Model artifact not found: {mp}"
            log.error(self.error); return
        try:
            if str(proj) not in sys.path:
                sys.path.insert(0, str(proj))
            predict_mod = importlib.import_module("spamclf.predict")
            import joblib, sklearn
        except Exception as e:  # ModuleNotFoundError for spamclf, sklearn, pandas...
            self.status, self.error = "error", f"Cannot import the ML package: {type(e).__name__}: {e}"
            log.error(self.error); return

        meta = self._read_metadata(proj)
        trained_with = (meta.get("env") or {}).get("sklearn")
        mismatch = bool(trained_with) and trained_with != sklearn.__version__
        if mismatch and self.s.strict_model_version:
            self.status = "incompatible"
            self.error = f"Model was trained with scikit-learn {trained_with}; installed is {sklearn.__version__} (STRICT_MODEL_VERSION=true)."
            log.error(self.error); return
        try:
            with warnings.catch_warnings(record=True) as caught:
                warnings.simplefilter("always")
                model = predict_mod.load_model(mp)
            self.warnings = [f"{w.category.__name__}: {str(w.message)[:200]}" for w in caught]
        except Exception as e:
            self.status = "incompatible"
            self.error = f"{type(e).__name__}: {e}"[:400]
            if mismatch:
                self.error += f" (trained with scikit-learn {trained_with}, installed {sklearn.__version__})"
            log.error("Model could not be loaded: %s", self.error); return

        # Structural smoke test: proves the object can score text. The values are NOT used or reported.
        try:
            probs = model.predict_proba(["ok"])
            assert probs.shape == (1, 2)
        except Exception as e:
            self.status, self.error = "incompatible", f"Model loaded but cannot predict: {type(e).__name__}: {e}"[:400]
            log.error(self.error); return

        self.model, self._predict = model, predict_mod.predict
        self.status = "loaded_with_warnings" if (self.warnings or mismatch) else "loaded"
        if mismatch:
            self.warnings.append(f"scikit-learn version differs: trained {trained_with}, installed {sklearn.__version__}")
        self.info = {
            "selected_model": meta.get("selected_model"), "decision_threshold": meta.get("decision_threshold", 0.5),
            "artifact_sha256": hashlib.sha256(mp.read_bytes()).hexdigest(),
            "trained_with_sklearn": trained_with, "installed_sklearn": sklearn.__version__,
            "dataset": {"source": (meta.get("dataset") or {}).get("source"), "sha256": (meta.get("dataset") or {}).get("sha256"),
                        "rows_used": (meta.get("dataset") or {}).get("rows_used")},
            "reported_training_metrics": {
                "note": "Reported by the original training run on the UCI SMS Spam Collection held-out test split. "
                        "These are NOT integration-test results and do not measure Indian scam detection.",
                "heldout_test": (meta.get("heldout_test_scores") or {}).get(meta.get("selected_model")),
            },
        }
        log.info("ML model loaded: status=%s", self.status)

    def _read_metadata(self, proj: Path) -> dict:
        try:
            return json.loads((proj / "reports" / "metrics.json").read_text(encoding="utf-8"))
        except Exception:
            return {}

    # ------------------------------------------------------------------ serving
    @property
    def ready(self) -> bool:
        return self.model is not None

    def predict(self, texts: list[str]) -> list[dict]:
        if not self.ready:
            raise ModelUnavailable(self.status, self.error or "Model not loaded")
        threshold = float(self.info.get("decision_threshold", 0.5))
        raw = self._predict(texts, model=self.model, threshold=threshold)   # existing spamclf interface
        return [{"label": r["label"], "spam_probability": r["spam_probability"], "threshold": threshold} for r in raw]

    def health(self) -> dict:
        return {"status": self.status, "ready": self.ready, "error": self.error, "warnings": self.warnings, **({"info": self.info} if self.ready else {})}
