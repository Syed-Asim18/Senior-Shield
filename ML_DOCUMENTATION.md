# ML documentation

## What is integrated
The classifier produced by the separate `sms-spam-classifier` project: TF-IDF (word + character n-grams) → **calibrated linear SVM**, saved as `ml/sms-spam-classifier/models/spam_classifier.joblib` (SHA-256 shown by `GET /api/health` → `model.info.artifact_sha256`). It was trained on the uploaded UCI SMS Spam Collection (5,171 rows after de-duplication, SHA-256 of the dataset recorded in `reports/metrics.json`).

* It was **not retrained** for the integration, **not replaced** by Naive Bayes, and **no second classifier** was created.
* The backend calls the project's own `spamclf.predict.load_model` / `predict`. The model is loaded **once** at startup.
* The decision threshold (0.5) is read from the training metadata, not hard-coded in the API.

## Loading and failure handling
`MLService.status`: `loaded`, `loaded_with_warnings`, `missing`, `incompatible`, `error`.
* File missing → `missing`; unpickling fails → `incompatible`; `spamclf`/scikit-learn import fails → `error`.
* scikit-learn version differs from the training version → served with a warning, or refused if `STRICT_MODEL_VERSION=true`.
* A structural smoke test confirms the object produces a 2-column probability array; its values are not used or reported.
* When not ready, `/api/analyze/message` returns 503 `model_unavailable`; `/api/analyze/combined` still returns URL results with `ml.status = "unavailable"`.

## What the numbers mean — and do not mean
Held-out results **reported by the original training run** (UCI test split; not re-measured during integration):
accuracy 99.0 %, precision 97.6 %, recall 94.7 %, F1 96.1 %, 3 false positives, 7 false negatives.

These are **not** results of this integration. The integration tests (see `TEST_REPORT.md`) check plumbing and decision policy; they do not re-estimate model accuracy and no new accuracy figure is claimed.

## Honest limitations of the dataset and the model
* The collection is ~5,500 English SMS from the UK and Singapore, collected roughly 2002–2012. It contains **no UPI, OTP-sharing, KYC, digital-arrest, fake-scholarship or Hindi/Hinglish scams**.
* It is a **spam/ham** model, not a fraud detector. "Spam" includes harmless-but-unwanted promotions; many real scams are polite, personalised and look like ham. ML spam therefore does **not** automatically mean fraud, and ML ham does not mean safe.
* Observed in the browser test: the classic "sent Rs 5000 by mistake, enter your UPI PIN" message gets only **53 % spam probability** from the model, while the rule engine scores it 80/100. This is the reason the rule engine stays authoritative.
* Probabilities are calibrated on the training distribution, not on real-world Indian traffic.
* Class imbalance (~13 % spam) and de-duplication mean metrics on other data will differ.
* Messages in Hindi script are effectively out of distribution for the model; the rule engine has Hindi patterns, the ML model does not.

## Updating the model
Retraining is a deliberate act in the ML project (`python -m spamclf.train`), which rewrites the artifact and `reports/metrics.json`. Restart the backend afterwards. Do not retrain on Indian scam examples without a labelled, consented dataset.
