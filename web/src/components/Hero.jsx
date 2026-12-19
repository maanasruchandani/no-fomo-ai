import { motion, useScroll, useTransform, useReducedMotion } from "motion/react";
import { useRef } from "react";
import { STAGES, STAGE_ORDER, ease } from "../lib.js";

const DEMO = { Emerging: 70, Trending: 28, Peaking: 1, Declining: 1 };

export default function Hero() {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -80]);
  const rise = (d) => ({ initial: { opacity: 0, y: 28 }, animate: { opacity: 1, y: 0 }, transition: { duration: 1, delay: d, ease } });

  return (
    <section className="hero" id="top" ref={ref} data-theme="dark">
      <motion.p className="eyebrow" {...rise(0.05)}>Social trend intelligence</motion.p>
      <motion.h1 {...rise(0.15)}>
        <span className="dim">Don’t chase trends.</span>
        <br />
        Catch them early.
      </motion.h1>
      <motion.p className="lede" {...rise(0.3)}>
        No-FOMO AI reads engagement growth, velocity and mentions, then tells you where a trend sits in its
        lifecycle: Emerging, Trending, Peaking or Declining.
      </motion.p>
      <motion.div className="cta-row" {...rise(0.42)}>
        <a href="#try" className="btn-blue">Try it now</a>
        <a href="#lifecycle" className="btn-link">See the lifecycle <span aria-hidden>›</span></a>
      </motion.div>

      <motion.div className="hero-shot" style={{ y }} initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2, delay: 0.55, ease }}>
        <div className="shot-card">
          <div className="shot-left">
            <div className="shot-meta"><span className="pill">Reddit</span><span>Fermented hot sauce</span></div>
            <div className="shot-stats">
              <div><small>Current</small><b>320</b></div>
              <div><small>Previous</small><b>45</b></div>
              <div><small>Growth</small><b className="pos">+611%</b></div>
            </div>
            <div className="shot-foot">Example input · 12 posts · last 6 hours</div>
          </div>
          <div className="shot-right">
            <div className="shot-stage" style={{ color: STAGES.Emerging.color }}>Emerging</div>
            <div className="shot-bars">
              {STAGE_ORDER.map((s) => (
                <div key={s} className="mini-bar">
                  <span>{s}</span>
                  <i><u style={{ width: `${Math.max(DEMO[s], 1.5)}%`, background: STAGES[s].color }} /></i>
                  <em>{DEMO[s]}%</em>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
