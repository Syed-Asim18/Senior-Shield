"""Train, compare and evaluate SMS spam classifiers on the real dataset.

Usage:
    python -m spamclf.train                       # uses data/raw/SMSSpamCollection
    python -m spamclf.train --zip path/to/smsspamcollection.zip
"""
from __future__ import annotations

import argparse
import json
import platform
import sys
from pathlib import Path

import joblib
import numpy as np
import sklearn
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    classification_report, confusion_matrix, f1_score, precision_score,
    recall_score, roc_auc_score, average_precision_score,
)
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import FeatureUnion, Pipeline
from sklearn.svm import LinearSVC

from . import __version__
from .data import DatasetError, clean, extract_zip, load_raw

ROOT = Path(__file__).resolve().parent.parent
SEED = 42


def features():
    return FeatureUnion([
        ("word", TfidfVectorizer(lowercase=True, ngram_range=(1, 2), min_df=2,
                                 sublinear_tf=True, token_pattern=r"(?u)\b\w+\b")),
        ("char", TfidfVectorizer(lowercase=True, analyzer="char_wb",
                                 ngram_range=(2, 5), min_df=3, sublinear_tf=True)),
    ])


def candidates() -> dict[str, Pipeline]:
    return {
        "logreg": Pipeline([("f", features()),
                            ("clf", LogisticRegression(C=20, class_weight="balanced",
                                                       max_iter=2000, random_state=SEED))]),
        "linear_svm_calibrated": Pipeline([("f", features()),
                            ("clf", CalibratedClassifierCV(
                                LinearSVC(C=1.0, class_weight="balanced", random_state=SEED),
                                cv=5))]),
        "naive_bayes": Pipeline([("f", TfidfVectorizer(ngram_range=(1, 2), min_df=1,
                                                       sublinear_tf=True)),
                                 ("clf", MultinomialNB(alpha=0.1))]),
    }


def evaluate(model, X, y, thr=0.5) -> dict:
    p = model.predict_proba(X)[:, 1]
    pred = (p >= thr).astype(int)
    tn, fp, fn, tp = confusion_matrix(y, pred).ravel()
    return {
        "precision_spam": float(precision_score(y, pred)),
        "recall_spam": float(recall_score(y, pred)),
        "f1_spam": float(f1_score(y, pred)),
        "roc_auc": float(roc_auc_score(y, p)),
        "pr_auc": float(average_precision_score(y, p)),
        "confusion": {"tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp)},
    }


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--zip", type=Path, help="Dataset ZIP (extracted to a temp dir under data/)")
    ap.add_argument("--data", type=Path, default=ROOT / "data/raw/SMSSpamCollection")
    ap.add_argument("--models-dir", type=Path, default=ROOT / "models")
    ap.add_argument("--reports-dir", type=Path, default=ROOT / "reports")
    a = ap.parse_args(argv)

    try:
        data_path = extract_zip(a.zip, ROOT / "data/extracted") if a.zip else a.data
        df_raw, rep = load_raw(data_path)
    except DatasetError as e:
        print(f"DATASET ERROR: {e}", file=sys.stderr)
        return 2

    print(f"Loaded ORIGINAL dataset: {data_path}\n  sha256={rep.sha256}\n"
          f"  rows={rep.total_lines} labels={rep.label_counts} "
          f"matches readme={rep.matches_readme_counts}")
    df = clean(df_raw)
    print(f"  after exact-duplicate removal: {len(df)} "
          f"(removed {len(df_raw) - len(df)}) labels={df['label'].value_counts().to_dict()}")

    X_tr, X_te, y_tr, y_te = train_test_split(
        df["text"], df["y"], test_size=0.2, stratify=df["y"], random_state=SEED)
    print(f"  train={len(X_tr)} (spam {int(y_tr.sum())})  test={len(X_te)} (spam {int(y_te.sum())})")

    # Model selection uses CROSS-VALIDATION ON THE TRAINING SPLIT ONLY.
    cv = StratifiedKFold(5, shuffle=True, random_state=SEED)
    cv_scores = {}
    for name, pipe in candidates().items():
        r = cross_validate(pipe, X_tr, y_tr, cv=cv, n_jobs=-1,
                           scoring=["precision", "recall", "f1"])
        cv_scores[name] = {k: float(np.mean(r[f"test_{k}"])) for k in ("precision", "recall", "f1")}
        print(f"  CV {name:24s} " + " ".join(f"{k}={v:.4f}" for k, v in cv_scores[name].items()))
    best = max(cv_scores, key=lambda n: cv_scores[n]["f1"])
    print(f"Selected by CV F1: {best}")

    # Refit every candidate on train, report on the untouched test set.
    test_scores, fitted = {}, {}
    for name, pipe in candidates().items():
        pipe.fit(X_tr, y_tr)
        fitted[name] = pipe
        test_scores[name] = evaluate(pipe, X_te, y_te)
    model = fitted[best]
    final = test_scores[best]
    print(f"\nHELD-OUT TEST ({best}):")
    print(classification_report(y_te, model.predict(X_te), target_names=["ham", "spam"], digits=4))
    print("confusion:", final["confusion"])

    # Ship a final model refit on ALL de-duplicated data.
    shipped = candidates()[best].fit(df["text"], df["y"])
    a.models_dir.mkdir(exist_ok=True, parents=True)
    a.reports_dir.mkdir(exist_ok=True, parents=True)
    joblib.dump(shipped, a.models_dir / "spam_classifier.joblib", compress=3)

    meta = {
        "project_version": __version__,
        "selected_model": best,
        "decision_threshold": 0.5,
        "labels": {"0": "ham", "1": "spam"},
        "dataset": {
            "source": "UCI SMS Spam Collection v.1 (uploaded original file)",
            "path": str(data_path), "sha256": rep.sha256,
            "raw_rows": rep.total_lines, "raw_label_counts": rep.label_counts,
            "matches_readme_counts": rep.matches_readme_counts,
            "exact_duplicates_removed": len(df_raw) - len(df),
            "rows_used": len(df), "label_counts_used": df["label"].value_counts().to_dict(),
        },
        "split": {"test_size": 0.2, "seed": SEED, "train": len(X_tr), "test": len(X_te)},
        "cv_scores_on_train": cv_scores,
        "heldout_test_scores": test_scores,
        "note": "Test scores are from models fit on the 80% train split only; the shipped "
                "model is refit on all de-duplicated rows, so it has no separate unseen score.",
        "env": {"python": platform.python_version(), "sklearn": sklearn.__version__},
    }
    (a.reports_dir / "metrics.json").write_text(json.dumps(meta, indent=2))
    (a.reports_dir / "data_validation.json").write_text(json.dumps(rep.to_dict(), indent=2))
    print(f"\nSaved model -> {a.models_dir/'spam_classifier.joblib'}\nSaved reports -> {a.reports_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
