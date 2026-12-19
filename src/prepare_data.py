"""Turn raw Adaption Labs CSV into a clean table (one row per example)."""
import re
from pathlib import Path
import pandas as pd

RAW = Path("data/raw/social_trend_lifecycle.csv")
OUT = Path("data/processed/trends_clean.csv")
STAGES = ["Emerging", "Trending", "Peaking", "Declining"]
NUM = r"(-?\d[\d,]*\.?\d*)\s*(k|m|million|thousand)?"


def to_number(text):
    """'1.8 million' -> 1800000, '850K' -> 850000, '-29%' -> -29."""
    m = re.search(NUM, text.replace("+", ""), re.I)
    if not m:
        return None
    val = float(m.group(1).replace(",", ""))
    mult = {"k": 1e3, "thousand": 1e3, "m": 1e6, "million": 1e6}.get((m.group(2) or "").lower(), 1)
    return val * mult


def field(prompt, names):
    """Grab the text after 'Name:' / 'Name is' / 'Name' up to the next separator."""
    for n in names:
        m = re.search(rf"{n}\s*(?::|=|is|are)?\s*([^\n;]+?)(?=\s*(?:\n|,\s|;|\.\s|$))", prompt, re.I)
        if m:
            return m.group(1).strip(" '\"-")
    return None


def get_label(completion):
    head = re.sub(r"[*#_]", "", completion[:120])
    found = [s for s in STAGES if re.search(rf"\b{s}\b", head, re.I)]
    first = re.match(r"\s*(Emerging|Trending|Peaking|Declining)\b", head, re.I)
    if first:
        return first.group(1).capitalize()
    return found[0] if len(found) == 1 else None


def get_platform(prompt):
    for p in ["Instagram", "YouTube", "Reddit"]:
        if re.search(p, prompt, re.I):
            return p
    return None


def get_growth(prompt):
    m = re.search(r"Growth[^:\n=]*?\s*(?::|=|is)?\s*([+-]?\d[\d,]*\.?\d*)\s*%", prompt, re.I)
    return float(m.group(1).replace(",", "")) if m else None


def parse(prompt):
    cur = field(prompt, [r"Current Engagement"])
    prev = field(prompt, [r"Previous Engagement", r"Previous"])
    ment = field(prompt, [r"Number of Mentions", r"Mentions"])
    per = field(prompt, [r"Time Period(?: of Observation)?", r"Observation Period", r"Period"])
    return {
        "platform": get_platform(prompt),
        "current_engagement": to_number(cur) if cur else None,
        "previous_engagement": to_number(prev) if prev else None,
        "growth_pct": get_growth(prompt),
        "mentions": to_number(ment) if ment else None,
        "period_text": per,
    }


def main():
    df = pd.read_csv(RAW)
    rows = []
    for p, c in zip(df.enhanced_prompt, df.enhanced_completion):
        r = parse(p)
        r["label"] = get_label(c)
        r["prompt"] = p
        r["completion"] = c
        rows.append(r)
    out = pd.DataFrame(rows)
    # If growth % was not written in the text, compute it from current/previous
    calc = (out.current_engagement - out.previous_engagement) / out.previous_engagement * 100
    out["growth_pct"] = out["growth_pct"].fillna(calc.round(1))
    print("Rows:", len(out))
    print("Missing values per column:\n", out.isna().sum())
    print("\nLabel counts:\n", out.label.value_counts(dropna=False))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    out.to_csv(OUT, index=False)
    print("\nSaved:", OUT)


if __name__ == "__main__":
    main()