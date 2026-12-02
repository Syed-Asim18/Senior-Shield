"""Predict spam/ham for one or more messages.

    python -m spamclf.predict "URGENT! You won a prize, call 0900..."
    echo "see you at 6" | python -m spamclf.predict -
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import joblib

ROOT = Path(__file__).resolve().parent.parent
MODEL_PATH = ROOT / "models/spam_classifier.joblib"


def load_model(path: Path = MODEL_PATH):
    if not Path(path).is_file():
        raise FileNotFoundError(f"{path} missing. Run: python -m spamclf.train")
    return joblib.load(path)


def predict(texts: list[str], model=None, threshold: float = 0.5) -> list[dict]:
    model = model or load_model()
    probs = model.predict_proba(texts)[:, 1]
    return [{"text": t, "label": "spam" if p >= threshold else "ham",
             "spam_probability": round(float(p), 4)} for t, p in zip(texts, probs)]


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("messages", nargs="+", help="Messages, or '-' to read lines from stdin")
    a = ap.parse_args(argv)
    msgs = [l.rstrip("\n") for l in sys.stdin if l.strip()] if a.messages == ["-"] else a.messages
    print(json.dumps(predict(msgs), indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
