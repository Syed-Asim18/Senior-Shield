# SMS Spam Classifier (SeniorShield ML — standalone)

A standalone Python project that trains a spam/ham text classifier on the **original
UCI SMS Spam Collection v.1** (the uploaded `smsspamcollection.zip`). It is
deliberately separate from the SeniorShield React/Vite site and does not touch it.

## Layout
```
data/raw/SMSSpamCollection     original file, unmodified (sha256 7d039a24…c239d)
data/raw/README_DATASET.txt    original dataset readme
spamclf/data.py                strict TSV loader + validation + de-duplication
spamclf/train.py               CV model comparison, held-out evaluation, saves model
spamclf/predict.py             CLI / function for predictions
models/spam_classifier.joblib  trained pipeline (TF-IDF word+char n-grams -> calibrated linear SVM)
reports/metrics.json           all scores + dataset provenance
reports/data_validation.json   validation results
tests/                         pytest suite
```

## Run
```bash
pip install -r requirements.txt
python -m spamclf.train                      # or: --zip /path/to/smsspamcollection.zip
python -m spamclf.predict "URGENT! Claim your prize now, call 09061701461"
pytest -q
```

## Data handling
* Format: `label<TAB>text`, UTF-8, LF line endings, 5,574 lines.
* Parsed by splitting on the **first tab only**. Do not use `pandas.read_csv` with default
  quoting: stray `"` characters make it silently return 5,572 rows instead of 5,574.
* Validation: 4,827 ham / 747 spam (matches the dataset readme), 0 malformed lines,
  0 blank texts, 0 conflicting labels.
* **403 exact-duplicate messages removed** before splitting (5,171 remain: 4,518 ham / 653 spam)
  so copies cannot leak between train and test.
* If the file cannot be read, `train.py` exits with code 2 and prints the exact error; it
  never substitutes generated data.

## Method
Stratified 80/20 split (seed 42). Three candidates compared by 5-fold CV on the **train split
only**; the best CV F1 is selected, then scored once on the untouched test split.

| Model | CV precision | CV recall | CV F1 |
|---|---|---|---|
| logistic regression | 0.988 | 0.946 | 0.966 |
| **calibrated linear SVM (selected)** | 0.992 | 0.946 | 0.968 |
| multinomial naive Bayes | 0.994 | 0.879 | 0.933 |

**Held-out test (1,035 messages, 131 spam):** accuracy 0.990, spam precision 0.976,
spam recall 0.947, spam F1 0.961; 3 false positives, 7 missed spam.
The shipped model is refit on all de-duplicated rows, so these test numbers describe the same
recipe trained on 80% of the data.

## Limitations
* The corpus is 2000s-era English SMS (UK/Singapore). It predates modern scams
  (delivery/bank-OTP/UPI/WhatsApp phishing), so expect weaker recall on them; retrain with
  newer labelled data before relying on it for production scam detection.
* Probabilities are calibrated on this distribution (≈12.6% spam), not real-world prevalence.
