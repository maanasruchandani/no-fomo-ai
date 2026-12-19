# No-FOMO AI

**Don't chase trends. Catch them early.**

An AI model that classifies the **current lifecycle stage** of a social media trend as
**Emerging, Trending, Peaking or Declining**, from engagement growth, volume and mentions.

| | |
|---|---|
| Live website | https://no-fomo-trend-ai.vercel.app |
| Model (powers the site) | https://huggingface.co/MaanasR7/no-fomo-ai |
| Fine-tuned LLM adapter | https://huggingface.co/MaanasR7/no-fomo-ai-qwen-lora |
| Dataset | https://www.kaggle.com/datasets/maanasruchandani77/n0-fomo-ai-social-trend-lifecycle |
| Training notebook | https://www.kaggle.com/code/maanasruchandani77/no-fomo-ai-training-and-evaluation |

> **What this is not:** a virality predictor. It describes where a trend *currently* sits in its lifecycle.
> The real-data stage labels come from a growth rule, so scores show how well the model learned that rule,
> not real-world forecasting accuracy. See [Limitations](#limitations).

## How it works

```
Kaggle YouTube trending data ─┐
                              ├─> numeric features ─> Random Forest ─> FastAPI (Render) ─> React site (Vercel)
Synthetic data (Adaption Labs)┘
```

1. **Data.** 1,000 synthetic instruction examples (Instagram, YouTube, Reddit) generated with
   [Adaption Labs](https://adaptionlabs.ai), plus 211,921 real day-over-day observations from 47,000 YouTube
   trending videos (Kaggle, CC0).
2. **Labels.** Real data has no stage labels, so we derive them from day-over-day view growth `g`:
   Emerging `g >= 30%` and accelerating, Trending `g >= 10%`, Peaking `3% <= g < 10%`, Declining `g < 3%`.
   View counts only rise, so "Declining" means growth is slowing.
3. **Model.** Random Forest with tuned hyperparameters (randomized search, 3-fold CV, macro F1) on numeric features
   only. Prompt text is ignored so the model cannot learn from hint words.
4. **Serving.** FastAPI backend (`space/`) and a React + Vite website (`web/`).

## Results

Held-out data, macro F1. Real test rows come from videos never seen in training.

| Model / test set | Macro F1 |
|---|---|
| Synthetic-only model, real YouTube test | 0.47 |
| **Synthetic + real model, real YouTube test** (5,000 rows) | **0.96** |
| Synthetic + real model, synthetic test (200 rows) | 0.68 |

Adding real data lifted the score on real numbers from 0.47 to 0.96. The 0.96 is high because the labels come from
a growth rule: the model learned the rule. Emerging is the weakest class on synthetic data.

**Second model: fine-tuned LLM.** A LoRA adapter on Qwen3.5-2B trained with Adaption Labs AutoScientist. The platform
reports a **59% win rate vs 41% for the base model** on our dataset. This is the platform's own preference score, not
accuracy, and we have not run our own classification benchmark on it. It does not power the website.

## Repository layout

```
src/        data cleaning and training scripts
space/      FastAPI backend, model file and features (deployed on Render)
web/        React + Vite website (deployed on Vercel)
models/     trained models (baseline and combined)
reports/    metrics and confusion matrices
data/       processed synthetic data (raw Kaggle files are not stored here)
```

## Run it locally (Windows PowerShell)

```powershell
python -m venv venv
venv\Scripts\activate
python -m pip install pandas numpy scikit-learn matplotlib joblib fastapi uvicorn
```

Train:

```powershell
# 1. synthetic data -> data/processed/trends_clean.csv (needs data/raw/social_trend_lifecycle.csv)
python src\prepare_data.py
# 2. real data: download a country CSV from the Kaggle "YouTube Trending Video Dataset (updated daily)"
python src\build_real_data.py data\raw\US_youtube_trending_data.csv
# 3. combined model -> models/combined_model.joblib
python src\train_combined.py
```

The raw files are on Kaggle (dataset link above), and `train_combined.py` also runs in the Kaggle notebook.

API and website:

```powershell
cd space
uvicorn main:app --port 7860        # http://localhost:7860/docs

cd ..\web
npm install
$env:VITE_API_URL="http://localhost:7860"
npm run dev                         # http://localhost:5173
```

`POST /predict` takes `platform, current_engagement, previous_engagement, mentions, period_value, period_unit`
and returns the stage, probabilities, growth and a rule-of-thumb content tip.

The hosted API runs on a free tier and sleeps when idle, so the first request after a pause can take about a minute.

## Limitations

- Real data is **YouTube only** and was already on the trending list (selection bias). Instagram and Reddit are
  synthetic only.
- Synthetic data reflects the generator's assumptions, not real social media behaviour.
- Stage labels are heuristic, not ground truth. The 0.96 score reflects learning our labelling rule.
- The model classifies the **current** stage. It does not forecast what will happen next.
- The "content opportunity" tip is a fixed rule of thumb per stage, not a model output.

## Credits

Synthetic data and LLM fine-tuning: [Adaption Labs](https://adaptionlabs.ai).
Real data: Kaggle *YouTube Trending Video Dataset (updated daily)*, CC0.

## License

MIT