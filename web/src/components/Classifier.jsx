import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { API_URL, PLATFORMS, UNITS, STAGES, STAGE_ORDER, EXAMPLES, toNum, fmtInput, fmtCompact, ease } from "../lib.js";

function Segmented({ id, options, value, onChange }) {
  return (
    <div className="seg" role="tablist">
      {options.map((o) => (
        <button key={o} role="tab" aria-selected={o === value} className={o === value ? "on" : ""} onClick={() => onChange(o)}>
          {o === value && <motion.span layoutId={id} className="seg-thumb" transition={{ type: "spring", stiffness: 520, damping: 40 }} />}
          <span className="seg-text">{o}</span>
        </button>
      ))}
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <label className="field">
      <span className="field-label">{label}{hint && <small>{hint}</small>}</span>
      {children}
    </label>
  );
}

function Ring({ value, color }) {
  const r = 54, c = 2 * Math.PI * r;
  return (
    <svg className="ring" viewBox="0 0 132 132">
      <circle cx="66" cy="66" r={r} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="8" />
      <motion.circle cx="66" cy="66" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round"
        strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - value) }}
        transition={{ duration: 1.1, ease }} transform="rotate(-90 66 66)" />
      <text x="66" y="68" textAnchor="middle" className="ring-num">{Math.round(value * 100)}%</text>
      <text x="66" y="88" textAnchor="middle" className="ring-sub">confidence</text>
    </svg>
  );
}

export default function Classifier() {
  const [platform, setPlatform] = useState("Reddit");
  const [topic, setTopic] = useState("");
  const [current, setCurrent] = useState("320");
  const [previous, setPrevious] = useState("45");
  const [mentions, setMentions] = useState("12");
  const [period, setPeriod] = useState("6");
  const [unit, setUnit] = useState("hours");
  const [loading, setLoading] = useState(false);
  const [waking, setWaking] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const growth = useMemo(() => {
    const c = toNum(current), p = toNum(previous);
    return p > 0 && Number.isFinite(c) ? ((c - p) / p) * 100 : null;
  }, [current, previous]);

  const valid = current && previous && mentions && period && toNum(previous) > 0 && toNum(period) > 0;

  useEffect(() => { fetch(API_URL + "/").catch(() => {}); }, []); // wake the free-tier server early

  function loadExample(e) {
    setPlatform(e.platform); setCurrent(e.current); setPrevious(e.previous);
    setMentions(e.mentions); setPeriod(e.period); setUnit(e.unit); setTopic(e.topic);
    setResult(null); setError("");
  }

  async function classify() {
    setLoading(true); setError(""); setWaking(false);
    const timer = setTimeout(() => setWaking(true), 3500);
    const ctrl = new AbortController();
    const abort = setTimeout(() => ctrl.abort(), 90000);
    try {
      const res = await fetch(API_URL + "/predict", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: ctrl.signal,
        body: JSON.stringify({
          platform, current_engagement: toNum(current), previous_engagement: toNum(previous),
          mentions: toNum(mentions), period_value: toNum(period), period_unit: unit,
        }),
      });
      if (!res.ok) throw new Error("The server rejected those numbers. Please check the values.");
      setResult({ ...(await res.json()), topic: topic.trim(), platform, mentions: toNum(mentions), period: `${period} ${unit}` });
    } catch (err) {
      setError(err.name === "AbortError" ? "The server took too long to wake up. Please try again." : err.message || "Could not reach the server.");
    } finally {
      clearTimeout(timer); clearTimeout(abort); setLoading(false); setWaking(false);
    }
  }

  const stage = result ? STAGES[result.stage] : null;

  return (
    <section className="try" id="try" data-theme="light">
      <div className="wrap">
        <motion.div className="section-head" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: 0.9, ease }}>
          <p className="eyebrow dark">Try it</p>
          <h2>Classify any trend.</h2>
          <p className="sub">Enter what you see on the platform. The model returns the lifecycle stage in about a second.</p>
        </motion.div>

        <div className="try-grid">
          <motion.div className="panel" initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.9, ease }}>
            <Segmented id="plat" options={PLATFORMS} value={platform} onChange={setPlatform} />

            <div className="examples">
              <span>Examples</span>
              {EXAMPLES.map((e) => (
                <button key={e.label} className="ex" onClick={() => loadExample(e)}>{e.label}</button>
              ))}
            </div>

            <div className="fields">
              <Field label="Topic" hint="optional"><input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Fermented hot sauce" /></Field>
              <Field label="Current engagement"><input inputMode="numeric" value={current} onChange={(e) => setCurrent(fmtInput(e.target.value))} placeholder="0" /></Field>
              <Field label="Previous engagement"><input inputMode="numeric" value={previous} onChange={(e) => setPrevious(fmtInput(e.target.value))} placeholder="0" /></Field>
              <Field label="Mentions" hint="posts or comments"><input inputMode="numeric" value={mentions} onChange={(e) => setMentions(fmtInput(e.target.value))} placeholder="0" /></Field>
              <Field label="Observation period"><input inputMode="decimal" value={period} onChange={(e) => setPeriod(fmtInput(e.target.value))} placeholder="0" /></Field>
              <div className="field unit"><Segmented id="unit" options={UNITS} value={unit} onChange={setUnit} /></div>
              <div className="field growth-row">
                <span className="field-label">Engagement growth</span>
                <b style={{ color: growth === null ? "#86868b" : growth >= 0 ? "#248a3d" : "#d70015" }}>
                  {growth === null ? "–" : `${growth >= 0 ? "+" : ""}${growth.toFixed(1)}%`}
                </b>
              </div>
            </div>

            <button className="btn-blue block" disabled={!valid || loading} onClick={classify}>
              {loading ? <span className="spin" aria-label="Loading" /> : "Classify lifecycle stage"}
            </button>
            {waking && <p className="hint">Waking up the free server. The first request can take up to a minute.</p>}
            {error && <p className="hint err">{error}</p>}
          </motion.div>

          <motion.aside className="result" initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.9, delay: 0.1, ease }}>
            <AnimatePresence mode="wait">
              {!result ? (
                <motion.div key="idle" className="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <div className={"idle-ring" + (loading ? " pulse" : "")}><span /></div>
                  <p>{loading ? "Reading the numbers…" : "Your result appears here"}</p>
                  <small>{loading ? "" : "Fill in the metrics, or pick an example."}</small>
                </motion.div>
              ) : (
                <motion.div key={result.stage + result.confidence + result.growth_pct} className="res" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease }}>
                  <p className="res-meta">{result.platform}{result.topic ? ` · ${result.topic}` : ""}</p>
                  <div className="res-head">
                    <div>
                      <h3 style={{ color: stage.color }}>{result.stage}</h3>
                      <p className="res-blurb">{stage.blurb}</p>
                    </div>
                    <Ring value={result.confidence} color={stage.color} />
                  </div>

                  <div className="res-stats">
                    <div><small>Growth</small><b>{result.growth_pct >= 0 ? "+" : ""}{result.growth_pct}%</b></div>
                    <div><small>Mentions</small><b>{fmtCompact(result.mentions)}</b></div>
                    <div><small>Period</small><b>{result.period}</b></div>
                  </div>

                  <div className="res-bars">
                    {STAGE_ORDER.map((s, i) => {
                      const p = result.probabilities[s] ?? 0;
                      return (
                        <div className="mini-bar" key={s}>
                          <span>{s}</span>
                          <i><motion.u initial={{ width: 0 }} animate={{ width: `${Math.max(p * 100, 1.5)}%` }} transition={{ duration: 0.9, delay: 0.1 + i * 0.06, ease }} style={{ background: STAGES[s].color }} /></i>
                          <em>{Math.round(p * 100)}%</em>
                        </div>
                      );
                    })}
                  </div>

                  <div className="res-tip">
                    <small>Content opportunity</small>
                    <p>{result.tip}</p>
                    <span>Rule of thumb for this stage, not a model prediction.</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.aside>
        </div>
      </div>
    </section>
  );
}
