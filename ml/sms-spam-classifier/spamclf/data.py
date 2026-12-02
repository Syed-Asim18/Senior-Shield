"""Loading and validation of the original UCI SMS Spam Collection file.

The file has one message per line: ``<label>\\t<text>``. Messages contain
stray quote characters, so the file must NOT be parsed with CSV quoting
(pandas' default silently merges/drops lines). We split on the first TAB only.
"""
from __future__ import annotations

import hashlib
import zipfile
from dataclasses import dataclass, field
from pathlib import Path

import pandas as pd

VALID_LABELS = ("ham", "spam")
DATA_FILENAME = "SMSSpamCollection"
# Counts published in the dataset's own readme (section 1.2).
EXPECTED_COUNTS = {"ham": 4827, "spam": 747}


class DatasetError(Exception):
    """Raised when the dataset cannot be read or fails validation."""


@dataclass
class ValidationReport:
    path: str
    sha256: str
    total_lines: int
    label_counts: dict
    malformed_lines: list = field(default_factory=list)
    blank_texts: int = 0
    duplicate_rows: int = 0
    conflicting_duplicate_texts: int = 0
    matches_readme_counts: bool = False

    def to_dict(self) -> dict:
        return self.__dict__.copy()


def sha256_of(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def extract_zip(zip_path: Path, out_dir: Path) -> Path:
    """Extract the dataset ZIP (safely) and return the path to SMSSpamCollection."""
    zip_path, out_dir = Path(zip_path), Path(out_dir)
    if not zip_path.is_file():
        raise DatasetError(f"ZIP not found: {zip_path}")
    out_dir.mkdir(parents=True, exist_ok=True)
    try:
        with zipfile.ZipFile(zip_path) as z:
            root = out_dir.resolve()
            for m in z.namelist():  # guard against path traversal
                if not (root / m).resolve().is_relative_to(root):
                    raise DatasetError(f"Unsafe path in ZIP: {m}")
            z.extractall(out_dir)
    except zipfile.BadZipFile as e:
        raise DatasetError(f"{zip_path} is not a valid ZIP: {e}") from e
    hits = list(out_dir.rglob(DATA_FILENAME))
    if not hits:
        raise DatasetError(f"'{DATA_FILENAME}' not found inside {zip_path}")
    return hits[0]


def load_raw(path: Path) -> tuple[pd.DataFrame, ValidationReport]:
    """Parse the original file strictly and validate it. Never fabricates data."""
    path = Path(path)
    if not path.is_file():
        raise DatasetError(f"Dataset file not found: {path}")
    try:
        raw = path.read_bytes().decode("utf-8")
    except UnicodeDecodeError as e:
        raise DatasetError(
            f"{path} is not valid UTF-8 ({e}). Re-extract the file from the "
            "original ZIP without opening/re-saving it in an editor."
        ) from e

    rows, malformed = [], []
    for i, line in enumerate(raw.split("\n"), 1):
        if line == "":  # trailing newline
            continue
        label, sep, text = line.partition("\t")
        if not sep or label not in VALID_LABELS:
            malformed.append((i, line[:80]))
            continue
        rows.append((label, text))

    if malformed:
        raise DatasetError(
            f"{len(malformed)} malformed line(s) (missing TAB or label not in "
            f"{VALID_LABELS}); first: {malformed[:3]}"
        )
    df = pd.DataFrame(rows, columns=["label", "text"])

    dup_mask = df.duplicated()
    grp = df[df["text"].duplicated(keep=False)].groupby("text")["label"].nunique()
    counts = df["label"].value_counts().to_dict()
    report = ValidationReport(
        path=str(path),
        sha256=sha256_of(path),
        total_lines=len(df),
        label_counts=counts,
        blank_texts=int((df["text"].str.strip() == "").sum()),
        duplicate_rows=int(dup_mask.sum()),
        conflicting_duplicate_texts=int((grp > 1).sum()),
        matches_readme_counts=counts == EXPECTED_COUNTS,
    )
    if report.blank_texts:
        raise DatasetError(f"{report.blank_texts} blank message text(s) found")
    return df, report


def clean(df: pd.DataFrame) -> pd.DataFrame:
    """Drop exact duplicate messages (keep first) to prevent train/test leakage."""
    out = df.drop_duplicates(subset="text", keep="first").reset_index(drop=True)
    out["y"] = (out["label"] == "spam").astype(int)
    return out
