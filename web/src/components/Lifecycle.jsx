import { useRef, useState, useLayoutEffect } from "react";
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from "motion/react";
import { STAGES, STAGE_ORDER, ease } from "../lib.js";

const PATH = "M 20 340 C 260 338 330 310 440 215 C 540 130 580 62 700 62 C 820 62 860 130 960 232 C 1040 312 1100 338 1180 340";
const B = [0, 0.24, 0.5, 0.7, 1]; // path fraction where each stage starts/ends

const COPY = {
  Emerging: { line: "Small numbers. A steep climb.", signals: [["Growth", "Very high"], ["Volume", "Low"], ["Velocity", "Accelerating"]] },
  Trending: { line: "Momentum spreads fast.", signals: [["Growth", "High"], ["Volume", "Rising"], ["Velocity", "Strong"]] },
  Peaking: { line: "Big numbers. Growth flattens.", signals: [["Growth", "Slowing"], ["Volume", "High"], ["Velocity", "Levelling"]] },
  Declining: { line: "The crowd moves on.", signals: [["Growth", "Near zero"], ["Volume", "Large, stale"], ["Velocity", "Fading"]] },
};

export default function Lifecycle() {
  const ref = useRef(null);
  const pathRef = useRef(null);
  const [len, setLen] = useState(1);
  const [labels, setLabels] = useState([]);
  const [bounds, setBounds] = useState([20, 440, 700, 960]);
  const [state, setState] = useState({ idx: 0, f: 0, x: 20, y: 340, p: 0 });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  useLayoutEffect(() => {
    const path = pathRef.current;
    const L = path.getTotalLength();
    setLen(L);
    setLabels(STAGE_ORDER.map((_, i) => path.getPointAtLength(((B[i] + B[i + 1]) / 2) * L).x));
    setBounds([1, 2, 3].map((i) => path.getPointAtLength(B[i] * L).x));
    const p0 = path.getPointAtLength(0);
    setState((s) => ({ ...s, x: p0.x, y: p0.y }));
  }, []);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    const q = Math.min(Math.max(p, 0), 0.9999);
    const idx = Math.min(3, Math.floor(q * 4));
    const local = q * 4 - idx;
    const f = B[idx] + local * (B[idx + 1] - B[idx]);
    const pt = pathRef.current.getPointAtLength(f * len);
    setState({ idx, f, x: pt.x, y: pt.y, p });
  });

  const name = STAGE_ORDER[state.idx];
  const color = STAGES[name].color;
  const copy = COPY[name];

  return (
    <section className="life" id="lifecycle" ref={ref} data-theme="dark">
      <div className="life-sticky">
        <div className="life-top">
          <p className="eyebrow">The lifecycle</p>
          <span className="life-count">0{state.idx + 1} <i>/ 04</i></span>
        </div>

        <div className="life-body">
          <div className="life-word">
            <AnimatePresence mode="wait">
              <motion.h2
                key={name}
                style={{ color }}
                initial={{ opacity: 0, y: 28, filter: "blur(10px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -22, filter: "blur(10px)" }}
                transition={{ duration: 0.45, ease }}
              >
                {name}
              </motion.h2>
            </AnimatePresence>
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={name + "c"} className="life-copy" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease }}>
              <p className="life-line">{copy.line}</p>
              <div className="signals">
                {copy.signals.map(([k, v]) => (
                  <div key={k} className="signal"><small>{k}</small><b>{v}</b></div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="life-chart">
          <svg viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Illustration of a trend lifecycle curve">
            <defs>
              <linearGradient id="trail" gradientUnits="userSpaceOnUse" x1="20" y1="0" x2="1180" y2="0">
                {STAGE_ORDER.flatMap((s, i) => {
                  const g = (x) => Math.min(1, Math.max(0, (x - 20) / 1160));
                  const c = STAGES[s].color;
                  const start = i === 0 ? 0 : g(bounds[i - 1]) + 0.02;
                  const end = i === 3 ? 1 : g(bounds[i]) - 0.02;
                  return [<stop key={s + "a"} offset={start} stopColor={c} />, <stop key={s + "b"} offset={Math.max(start, end)} stopColor={c} />];
                })}
              </linearGradient>
            </defs>
            <line x1="20" y1="372" x2="1180" y2="372" stroke="rgba(255,255,255,.12)" strokeWidth="1" />
            <path ref={pathRef} d={PATH} fill="none" stroke="rgba(255,255,255,.16)" strokeWidth="3" strokeLinecap="round" />
            <path d={PATH} fill="none" stroke="url(#trail)" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${state.f * len} ${len}`} />
            <circle cx={state.x} cy={state.y} r="22" fill={color} opacity=".18" />
            <circle cx={state.x} cy={state.y} r="9" fill="#fff" stroke={color} strokeWidth="4" />
            {labels.map((x, i) => (
              <text key={i} x={x} y="404" textAnchor="middle" className={"axis-label" + (i === state.idx ? " on" : "")} style={i === state.idx ? { fill: STAGES[STAGE_ORDER[i]].color } : undefined}>
                {STAGE_ORDER[i]}
              </text>
            ))}
          </svg>
          <p className="life-note">Illustrative shape of a typical lifecycle, not real data.</p>
        </div>

        <motion.div className="scroll-cue" animate={{ opacity: state.p < 0.02 ? 1 : 0 }}>Scroll</motion.div>
      </div>
    </section>
  );
}
