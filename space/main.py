"""No-FOMO AI API. Run locally: uvicorn main:app --reload --port 7860"""
from pathlib import Path
from typing import Literal
import joblib
import pandas as pd
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from features import build_features

model = joblib.load(Path(__file__).parent / "combined_model.joblib")

TIPS = {  # rule-of-thumb text, NOT model output
    "Emerging": "Early signal. Test a few low-cost posts now to build presence before the crowd arrives.",
    "Trending": "Momentum is strong. Publish quickly and add your own angle to stand out.",
    "Peaking": "Growth is levelling off. Post only if you have something distinctive; the window is closing.",
    "Declining": "Interest is fading. Avoid starting new content here; repurpose existing work instead.",
}
DISCLAIMER = (
    "Trained on 1,000 synthetic examples plus real YouTube trending data whose stage labels come from "
    "a growth-based rule. It classifies the CURRENT stage from the numbers given. It does not predict "
    "future virality."
)

app = FastAPI(title="No-FOMO AI", version="1.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


class TrendInput(BaseModel):
    platform: Literal["Instagram", "YouTube", "Reddit"]
    current_engagement: float = Field(ge=0)
    previous_engagement: float = Field(gt=0)
    mentions: float = Field(ge=0)
    period_value: float = Field(gt=0)
    period_unit: Literal["hours", "days", "weeks"]


@app.get("/")
def health():
    return {"status": "ok", "name": "No-FOMO AI", "classes": list(model.classes_)}


@app.post("/predict")
def predict(t: TrendInput):
    growth = (t.current_engagement - t.previous_engagement) / t.previous_engagement * 100
    row = pd.DataFrame([{
        "platform": t.platform, "current_engagement": t.current_engagement,
        "previous_engagement": t.previous_engagement, "growth_pct": growth,
        "mentions": t.mentions, "period_text": f"{t.period_value} {t.period_unit}",
    }])
    probs = model.predict_proba(build_features(row))[0]
    classes = list(model.classes_)
    stage = classes[int(probs.argmax())]
    return {
        "stage": stage,
        "confidence": round(float(probs.max()), 3),
        "probabilities": {c: round(float(p), 3) for c, p in zip(classes, probs)},
        "growth_pct": round(growth, 1),
        "tip": TIPS[stage],
        "disclaimer": DISCLAIMER,
    }