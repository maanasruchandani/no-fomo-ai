import { useEffect, useRef, useState } from "react";
import { motion, animate, useInView } from "motion/react";
import { ease } from "../lib.js";

function CountUp({ to, decimals = 0, suffix = "" }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, to, { duration: 1.8, ease, onUpdate: (x) => setV(x) });
    return () => c.stop();
  }, [inView, to]);
  return <span ref={ref}>{v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}{suffix}</span>;
}

const reveal = { initial: { opacity: 0, y: 36 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-80px" }, transition: { duration: 0.9, ease } };

export default function Method() {
  return (
    <section className="method" id="method" data-theme="light">
      <div className="wrap">
        <motion.div className="section-head" {...reveal}>
          <p className="eyebrow dark">Method</p>
          <h2>Built honestly.</h2>
          <p className="sub">What the model learned from, how it was tested, and what it cannot do.</p>
        </motion.div>

        <motion.div className="bigstats" {...reveal}>
          <div><b><CountUp to={211921} /></b><span>real YouTube day-over-day observations from 47,000 videos</span></div>
          <div><b><CountUp to={1000} /></b><span>synthetic examples across Instagram, YouTube and Reddit</span></div>
          <div><b><CountUp to={0.96} decimals={2} /></b><span>macro F1 on 5,000 real rows from videos the model never saw</span></div>
        </motion.div>

        <motion.div className="compare" {...reveal}>
          <div className="compare-head">
            <h3>Adding real data</h3>
            <p>Macro F1 on the same held-out real YouTube rows.</p>
          </div>
          <div className="cmp-row">
            <span>Synthetic data only</span>
            <i><motion.u initial={{ width: 0 }} whileInView={{ width: "47%" }} viewport={{ once: true }} transition={{ duration: 1.2, ease }} style={{ background: "#86868b" }} /></i>
            <b>0.47</b>
          </div>
          <div className="cmp-row">
            <span>Synthetic + real data</span>
            <i><motion.u initial={{ width: 0 }} whileInView={{ width: "96%" }} viewport={{ once: true }} transition={{ duration: 1.2, delay: 0.15, ease }} style={{ background: "#0071e3" }} /></i>
            <b>0.96</b>
          </div>
          <p className="fine">On the 200 held-out synthetic examples the same model scores 0.68. Trained on 20,799 rows (20,000 real, 799 synthetic); videos never appear in both training and test data.</p>
        </motion.div>

        <div className="two">
          <motion.div className="note" {...reveal}>
            <h3>What it does</h3>
            <p>Classifies the <em>current</em> lifecycle stage of a trend from engagement growth, volume and observation window, and shows how confident the model is in each stage.</p>
          </motion.div>
          <motion.div className="note" {...reveal} transition={{ ...reveal.transition, delay: 0.1 }}>
            <h3>What it does not do</h3>
            <p>It does not predict virality. Stage labels for the real data come from a growth rule we defined, so the score shows how well the model reproduces that rule, not real-world forecasting accuracy. Instagram and Reddit coverage is synthetic only.</p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
