"""Baseline: classic ML on numeric fields only (no text hints from the prompt)."""
import re
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix, ConfusionMatrixDisplay
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

DATA = Path("data/processed/trends_clean.csv")
MODEL_DIR = Path("models"); MODEL_DIR.mkdir(exist_ok=True)
REPORT_DIR = Path("reports"); REPORT_DIR.mkdir(exist_ok=True)
STAGES = ["Emerging", "Trending", "Peaking", "Declining"]
UNIT_HOURS = {"minute": 1/60, "hour": 1, "day": 24, "week": 168, "month": 720}


def period_to_hours(text):
    """'Last 6 hours' -> 6, '30 days' -> 720, '3 hours (180 minutes)' -> 3."""
    if not isinstance(text, str):
        return np.nan
    m = re.search(r"(\d+\.?\d*)\s*[- ]?\s*(minute|hour|day|week|month)", text, re.I)
    return float(m.group(1)) * UNIT_HOURS[m.group(2).lower()] if m else np.nan


def build_features(df):
    X = pd.DataFrame()
    X["platform"] = df["platform"].fillna("Unknown")
    X["log_current"] = np.log1p(df["current_engagement"].clip(lower=0))
    X["log_previous"] = np.log1p(df["previous_engagement"].clip(lower=0))
    X["growth_pct"] = df["growth_pct"].clip(-100, 2000)
    X["log_mentions"] = np.log1p(df["mentions"].clip(lower=0))
    X["log_period_hours"] = np.log1p(df["period_text"].map(period_to_hours))
    # mentions relative to engagement: "how much conversation per view/like"
    X["mentions_per_engagement"] = df["mentions"] / df["current_engagement"]
    return X


def main():
    df = pd.read_csv(DATA).dropna(subset=["label"]).reset_index(drop=True)
    X, y = build_features(df), df["label"]
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)
    print(f"Train: {len(X_tr)}  Test: {len(X_te)}")

    num_cols = [c for c in X.columns if c != "platform"]
    pre = ColumnTransformer([
        ("num", Pipeline([("imp", SimpleImputer(strategy="median", add_indicator=True)),
                          ("sc", StandardScaler())]), num_cols),
        ("cat", OneHotEncoder(handle_unknown="ignore"), ["platform"]),
    ])
    models = {
        "LogisticRegression": LogisticRegression(max_iter=2000, class_weight="balanced"),
        "RandomForest": RandomForestClassifier(n_estimators=300, class_weight="balanced", random_state=42),
    }
    best_name, best_f1, best_pipe = None, -1, None
    for name, clf in models.items():
        pipe = Pipeline([("pre", pre), ("clf", clf)]).fit(X_tr, y_tr)
        pred = pipe.predict(X_te)
        rep = classification_report(y_te, pred, labels=STAGES, output_dict=True, zero_division=0)
        print(f"\n=== {name} ===")
        print(classification_report(y_te, pred, labels=STAGES, zero_division=0))
        if rep["macro avg"]["f1-score"] > best_f1:
            best_name, best_f1, best_pipe = name, rep["macro avg"]["f1-score"], pipe

    pred = best_pipe.predict(X_te)
    cm = confusion_matrix(y_te, pred, labels=STAGES)
    ConfusionMatrixDisplay(cm, display_labels=STAGES).plot(cmap="Blues")
    plt.title(f"{best_name} - test set"); plt.tight_layout()
    plt.savefig(REPORT_DIR / "confusion_matrix.png", dpi=150)
    joblib.dump(best_pipe, MODEL_DIR / "baseline_model.joblib")
    print(f"\nBest model: {best_name} (macro F1 = {best_f1:.3f})")
    print("Saved: models/baseline_model.joblib, reports/confusion_matrix.png")


if __name__ == "__main__":
    main()