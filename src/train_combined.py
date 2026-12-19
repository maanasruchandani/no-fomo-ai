"""Train on synthetic + real YouTube data, evaluate each separately on unseen test data."""
import json
from pathlib import Path
import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, confusion_matrix, ConfusionMatrixDisplay, f1_score
from sklearn.model_selection import GroupShuffleSplit, RandomizedSearchCV, train_test_split
from sklearn.pipeline import Pipeline

from train_baseline import build_features, STAGES
from train_baseline import ColumnTransformer, SimpleImputer, StandardScaler, OneHotEncoder  # reuse imports

SYN, REAL = Path("data/processed/trends_clean.csv"), Path("data/processed/real_clean.csv")
N_REAL_TRAIN, N_REAL_TEST, SEED = 20000, 5000, 42
Path("models").mkdir(exist_ok=True); Path("reports").mkdir(exist_ok=True)


def make_pre(X):
    num = [c for c in X.columns if c != "platform"]
    return ColumnTransformer([
        ("num", Pipeline([("imp", SimpleImputer(strategy="median", add_indicator=True)),
                          ("sc", StandardScaler())]), num),
        ("cat", OneHotEncoder(handle_unknown="ignore"), ["platform"]),
    ])


def show(name, y, pred):
    print(f"\n=== {name} ===")
    print(classification_report(y, pred, labels=STAGES, zero_division=0))
    cm = confusion_matrix(y, pred, labels=STAGES)
    ConfusionMatrixDisplay(cm, display_labels=STAGES).plot(cmap="Blues")
    plt.title(name); plt.tight_layout()
    plt.savefig(f"reports/cm_{name.split()[0].lower()}.png", dpi=150); plt.close()
    return f1_score(y, pred, labels=STAGES, average="macro", zero_division=0)


def main():
    syn = pd.read_csv(SYN).dropna(subset=["label"]).reset_index(drop=True)
    real = pd.read_csv(REAL)
    # synthetic: stratified split
    s_tr, s_te = train_test_split(syn, test_size=0.2, stratify=syn.label, random_state=SEED)
    # real: split by VIDEO so the same video is never in both train and test
    gss = GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=SEED)
    tr_i, te_i = next(gss.split(real, groups=real.video_id))
    r_tr = real.iloc[tr_i].sample(n=min(N_REAL_TRAIN, len(tr_i)), random_state=SEED)
    r_te = real.iloc[te_i].sample(n=min(N_REAL_TEST, len(te_i)), random_state=SEED)

    train = pd.concat([s_tr, r_tr], ignore_index=True)
    X_tr, y_tr = build_features(train), train.label
    print(f"Train rows: {len(train)} (synthetic {len(s_tr)}, real {len(r_tr)})")
    print(f"Test rows: synthetic {len(s_te)}, real {len(r_te)}")

    search = RandomizedSearchCV(
        Pipeline([("pre", make_pre(X_tr)),
                  ("clf", RandomForestClassifier(class_weight="balanced", random_state=SEED, n_jobs=-1))]),
        {"clf__n_estimators": [100, 200, 300], "clf__max_depth": [8, 12, 16, None],
         "clf__min_samples_leaf": [1, 2, 5, 10], "clf__max_features": ["sqrt", 0.5]},
        n_iter=8, cv=3, scoring="f1_macro", random_state=SEED, n_jobs=-1,
    ).fit(X_tr, y_tr)
    model = search.best_estimator_
    print("Best settings:", search.best_params_)

    res = {}
    res["synthetic_test_macro_f1"] = show("Synthetic test", s_te.label, model.predict(build_features(s_te)))
    res["real_test_macro_f1"] = show("Real-YouTube test", r_te.label, model.predict(build_features(r_te)))
    old = Path("models/baseline_model.joblib")
    if old.exists():
        b = joblib.load(old)
        res["old_baseline_on_real_macro_f1"] = f1_score(
            r_te.label, b.predict(build_features(r_te)), labels=STAGES, average="macro", zero_division=0)
    res["best_params"] = {k: (v if v is not None else "None") for k, v in search.best_params_.items()}
    res["train_rows"] = {"synthetic": len(s_tr), "real": len(r_tr)}
    joblib.dump(model, "models/combined_model.joblib", compress=3)
    json.dump(res, open("reports/metrics.json", "w"), indent=2)
    print("\nSummary:", json.dumps(res, indent=2))
    print("Saved: models/combined_model.joblib, reports/metrics.json, reports/cm_*.png")


if __name__ == "__main__":
    main()