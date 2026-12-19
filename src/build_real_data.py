"""Build labelled REAL YouTube data from the Kaggle YouTube Trending Video Dataset.

Usage:  python src/build_real_data.py data/raw/US_youtube_trending_data.csv
Labels come from a growth RULE (not human labels):
  g = day-over-day view growth %, gp = previous day's growth %
  Emerging : g >= 30 and g >= gp      Trending : g >= 10
  Peaking  : 3 <= g < 10              Declining: g < 3
"""
import sys
from pathlib import Path
import numpy as np
import pandas as pd

OUT = Path("data/processed/real_clean.csv")


def label_rule(g, gp):
    if g >= 30 and g >= gp:
        return "Emerging"
    if g >= 10:
        return "Trending"
    if g >= 3:
        return "Peaking"
    return "Declining"


def main(path):
    df = pd.read_csv(path, usecols=["video_id", "trending_date", "view_count", "comment_count"])
    df["trending_date"] = pd.to_datetime(df["trending_date"]).dt.tz_localize(None).dt.normalize()
    df = (df.sort_values(["video_id", "trending_date"])
            .drop_duplicates(["video_id", "trending_date"], keep="last"))
    g = df.groupby("video_id")
    df["prev_views"] = g["view_count"].shift()
    df["gap_days"] = (df["trending_date"] - g["trending_date"].shift()).dt.days
    df["growth"] = (df["view_count"] - df["prev_views"]) / df["prev_views"] * 100
    df["prev_growth"] = g["growth"].shift()
    # keep only consecutive-day pairs with valid numbers
    d = df[(df.gap_days == 1) & (df.prev_views > 0)].copy()
    d["prev_growth"] = d["prev_growth"].fillna(-np.inf)
    d["label"] = [label_rule(a, b) for a, b in zip(d.growth, d.prev_growth)]
    out = pd.DataFrame({
        "video_id": d.video_id.values,
        "platform": "YouTube",
        "current_engagement": d.view_count.values,
        "previous_engagement": d.prev_views.values,
        "growth_pct": d.growth.round(1).values,
        "mentions": d.comment_count.values,
        "period_text": "1 days",
        "label": d.label.values,
        "source": "real_youtube",
    })
    OUT.parent.mkdir(parents=True, exist_ok=True)
    out.to_csv(OUT, index=False)
    print("Real rows:", len(out), "| unique videos:", d.video_id.nunique())
    print(out.label.value_counts())
    print("Saved:", OUT)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "data/raw/real_sample.csv")