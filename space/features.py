"""Feature builder (same logic used in training)."""
import re
import numpy as np
import pandas as pd

UNIT_HOURS = {"minute": 1/60, "hour": 1, "day": 24, "week": 168, "month": 720}


def period_to_hours(text):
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
    X["mentions_per_engagement"] = df["mentions"] / df["current_engagement"]
    return X