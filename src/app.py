"""No-FOMO AI - Streamlit demo. Run with: streamlit run src/app.py"""
from pathlib import Path
import sys
import joblib
import pandas as pd
import streamlit as st

sys.path.insert(0, str(Path(__file__).parent))
from train_baseline import build_features  # same features used in training

MODEL_PATH = Path(__file__).parent.parent / "models" / "baseline_model.joblib"

ADVICE = {  # simple rule-of-thumb tips, NOT model output
    "Emerging": "Early signal. Test a few low-cost posts now to build presence before the crowd arrives.",
    "Trending": "Momentum is strong. Publish quickly and add your own angle to stand out.",
    "Peaking": "Growth is levelling off. Post only if you have something distinctive; the window is closing.",
    "Declining": "Interest is fading. Avoid starting new content here; repurpose existing work instead.",
}

st.set_page_config(page_title="No-FOMO AI", page_icon="📈")
st.title("📈 No-FOMO AI")
st.caption("Don't chase trends. Catch them early.")


@st.cache_resource
def load_model():
    return joblib.load(MODEL_PATH)


model = load_model()

st.subheader("Enter trend metrics")
c1, c2 = st.columns(2)
platform = c1.selectbox("Platform", ["Instagram", "YouTube", "Reddit"])
topic = c2.text_input("Topic (for your reference only)", "Fermented Hot Sauce")
current = c1.number_input("Current engagement (views/likes/upvotes)", min_value=0, value=320, step=100)
previous = c2.number_input("Previous engagement", min_value=1, value=45, step=100)
mentions = c1.number_input("Number of mentions (posts/comments)", min_value=0, value=12, step=10)
amount = c2.number_input("Observation period length", min_value=1, value=6)
unit = c2.selectbox("Period unit", ["hours", "days", "weeks"])

growth = (current - previous) / previous * 100
st.write(f"Calculated engagement growth: **{growth:.1f}%**")

if st.button("Classify lifecycle stage", type="primary"):
    row = pd.DataFrame([{
        "platform": platform, "current_engagement": current, "previous_engagement": previous,
        "growth_pct": growth, "mentions": mentions, "period_text": f"{amount} {unit}",
    }])
    X = build_features(row)
    probs = model.predict_proba(X)[0]
    classes = list(model.classes_)
    stage = classes[int(probs.argmax())]

    st.success(f"Predicted stage for '{topic}': **{stage}**")
    st.bar_chart(pd.Series(probs, index=classes, name="Model confidence"))
    st.info(f"💡 Content tip (rule of thumb, not a model prediction): {ADVICE[stage]}")

st.divider()
st.caption(
    "⚠️ This model was trained on 1,000 AI-generated (synthetic) examples. It classifies the "
    "CURRENT lifecycle stage from the numbers you enter. It does not predict future virality, and "
    "its accuracy on real social media data is unknown."
)