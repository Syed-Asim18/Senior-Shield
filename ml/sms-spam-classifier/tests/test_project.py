import json
import zipfile
from pathlib import Path

import pytest

from spamclf.data import DatasetError, clean, extract_zip, load_raw
from spamclf.predict import predict

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data/raw/SMSSpamCollection"


def test_original_dataset_matches_readme_counts():
    df, rep = load_raw(RAW)
    assert len(df) == 5574
    assert rep.label_counts == {"ham": 4827, "spam": 747}
    assert rep.matches_readme_counts
    assert rep.conflicting_duplicate_texts == 0


def test_quotes_not_mangled():
    # default pandas quoting would drop 2 rows; our parser must keep all 5574
    df, _ = load_raw(RAW)
    assert df["text"].str.contains('"').any()


def test_clean_removes_duplicates_only():
    df, _ = load_raw(RAW)
    c = clean(df)
    assert c["text"].is_unique and len(c) == 5171


def test_malformed_file_is_reported_not_repaired(tmp_path):
    p = tmp_path / "SMSSpamCollection"
    p.write_text("ham\thello\nbroken line without tab\n", encoding="utf-8")
    with pytest.raises(DatasetError, match="malformed"):
        load_raw(p)


def test_bad_label_rejected(tmp_path):
    p = tmp_path / "SMSSpamCollection"
    p.write_text("maybe\thello\n", encoding="utf-8")
    with pytest.raises(DatasetError):
        load_raw(p)


def test_non_utf8_reported(tmp_path):
    p = tmp_path / "SMSSpamCollection"
    p.write_bytes(b"ham\tcaf\xe9\n")
    with pytest.raises(DatasetError, match="UTF-8"):
        load_raw(p)


def test_zip_errors(tmp_path):
    bad = tmp_path / "x.zip"
    bad.write_bytes(b"not a zip")
    with pytest.raises(DatasetError, match="valid ZIP"):
        extract_zip(bad, tmp_path / "o")
    empty = tmp_path / "e.zip"
    with zipfile.ZipFile(empty, "w") as z:
        z.writestr("other.txt", "x")
    with pytest.raises(DatasetError, match="not found inside"):
        extract_zip(empty, tmp_path / "o2")


def test_trained_model_sane():
    spam = "URGENT! You have won a 1000 prize. Call 09061701461 now to claim. Txt STOP to opt out"
    ham = "Ok I will be home by 7, can you pick up some milk on the way?"
    r = predict([spam, ham])
    assert r[0]["label"] == "spam" and r[1]["label"] == "ham"
    assert r[0]["spam_probability"] > 0.9 > 0.1 > r[1]["spam_probability"]


def test_metrics_report_is_from_original_file():
    m = json.loads((ROOT / "reports/metrics.json").read_text())
    assert m["dataset"]["sha256"] == "7d039a24a6083ed9ef0f806ebad56bbb976e3aeb8de05669173bfdc4996c239d"
    assert m["dataset"]["raw_rows"] == 5574
