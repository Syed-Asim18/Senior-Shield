import json
import shutil
import sys
from pathlib import Path

from conftest import make_settings
from app.config import Settings
from app.main import create_app
from app.ml_service import MLService, ModelUnavailable
import pytest
from fastapi.testclient import TestClient

SPAM = "URGENT! You have won a 1000 prize. Call 09061701461 now to claim. Txt STOP to opt out"
HAM = "Ok I will be home by 7, can you pick up some milk on the way?"


def test_existing_artifact_loads_and_reports_provenance(real_ml):
    assert real_ml.status in {"loaded", "loaded_with_warnings"}
    i = real_ml.info
    assert i["selected_model"] == "linear_svm_calibrated"
    assert i["trained_with_sklearn"] == i["installed_sklearn"]
    assert len(i["artifact_sha256"]) == 64
    assert i["dataset"]["sha256"] == "7d039a24a6083ed9ef0f806ebad56bbb976e3aeb8de05669173bfdc4996c239d"
    assert "NOT integration-test results" in i["reported_training_metrics"]["note"]


def test_single_and_multiple_prediction_structure(real_ml):
    one = real_ml.predict([SPAM])
    assert set(one[0]) == {"label", "spam_probability", "threshold"}
    many = real_ml.predict([SPAM, HAM, "see you tomorrow"])
    assert len(many) == 3 and [m["label"] for m in many][:2] == ["spam", "ham"]
    assert 0 <= many[0]["spam_probability"] <= 1


def test_predictions_are_real_not_hardcoded(real_ml):
    probs = {t: real_ml.predict([t])[0]["spam_probability"] for t in [SPAM, HAM, "Free entry to win tickets, text WIN to 80082", "lunch at 1?"]}
    assert len(set(probs.values())) == 4            # distinct model outputs
    assert probs[SPAM] > 0.9 and probs[HAM] < 0.1


def test_uses_existing_spamclf_interface_and_never_trains(real_ml):
    assert real_ml._predict.__module__ == "spamclf.predict"
    assert "spamclf.train" not in sys.modules       # training code is never imported by the backend


def test_loaded_once_at_startup(monkeypatch, settings):
    calls = {"n": 0}
    import importlib
    pm = importlib.import_module("spamclf.predict")
    orig = pm.load_model
    def counting(*a, **k):
        calls["n"] += 1
        return orig(*a, **k)
    monkeypatch.setattr(pm, "load_model", counting)
    with TestClient(create_app(settings)) as c:
        for _ in range(5):
            c.post("/api/analyze/message", json={"message": HAM})
    assert calls["n"] == 1


def test_missing_artifact(tmp_path):
    m = MLService(make_settings(model_path=tmp_path / "nope.joblib"))
    m.load()
    assert m.status == "missing" and not m.ready and "not found" in m.error
    with pytest.raises(ModelUnavailable):
        m.predict(["x"])


def test_api_with_missing_model_degrades_gracefully(tmp_path):
    s = make_settings(model_path=tmp_path / "nope.joblib")
    with TestClient(create_app(s)) as c:
        h = c.get("/api/health").json()
        assert h["status"] == "degraded" and h["model"]["status"] == "missing"
        r = c.post("/api/analyze/message", json={"message": HAM})
        assert r.status_code == 503 and r.json()["error"]["code"] == "model_unavailable"
        # combined: link scanning still works, ML block says unavailable. No invented prediction.
        r = c.post("/api/analyze/combined", json={"message": "see http://sbi-kyc-update.xyz now"}).json()
        assert r["ml"]["status"] == "unavailable" and "spam_probability" not in r["ml"]
        assert r["urls"][0]["verdict"] == "suspicious"


def test_corrupt_artifact_reports_actual_error(tmp_path):
    bad = tmp_path / "bad.joblib"
    bad.write_bytes(b"this is not a joblib file")
    m = MLService(make_settings(model_path=bad))
    m.load()
    assert m.status == "incompatible" and m.error and not m.ready


def _project_copy(tmp_path, sklearn_version):
    src = Path(Settings().ml_project_dir)
    dst = tmp_path / "ml"
    shutil.copytree(src, dst, ignore=shutil.ignore_patterns("data", "tests", "__pycache__"))
    mp = dst / "reports" / "metrics.json"
    meta = json.loads(mp.read_text())
    meta["env"]["sklearn"] = sklearn_version
    mp.write_text(json.dumps(meta))
    return dst


def test_version_mismatch_warns_by_default(tmp_path):
    dst = _project_copy(tmp_path, "0.0.1")
    m = MLService(make_settings(ml_project_dir=dst, model_path=dst / "models" / "spam_classifier.joblib"))
    m.load()
    assert m.status == "loaded_with_warnings" and any("version differs" in w for w in m.warnings)
    assert m.predict([SPAM])[0]["label"] == "spam"   # still the same real model


def test_strict_version_refuses(tmp_path):
    dst = _project_copy(tmp_path, "0.0.1")
    m = MLService(make_settings(ml_project_dir=dst, model_path=dst / "models" / "spam_classifier.joblib", strict_model_version=True))
    m.load()
    assert m.status == "incompatible" and "STRICT_MODEL_VERSION" in m.error and not m.ready


def test_prediction_api(client):
    r = client.post("/api/analyze/message", json={"message": SPAM})
    assert r.status_code == 200
    ml = r.json()["ml"]
    assert ml["status"] == "ok" and ml["label"] == "spam" and ml["spam_probability"] > 0.9
    assert ml["threshold"] == 0.5 and "text" not in ml and SPAM not in r.text   # input is never echoed
