import { useEffect, useState } from "react";

export default function Nav() {
  const [light, setLight] = useState(false);

  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const y = 26; // vertical centre of the nav bar
      const hit = [...document.querySelectorAll("[data-theme]")].find((el) => {
        const r = el.getBoundingClientRect();
        return r.top <= y && r.bottom > y;
      });
      setLight(hit?.dataset.theme === "light");
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check); };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(raf); };
  }, []);

  return (
    <header className={"nav" + (light ? " light" : "")}>
      <div className="nav-inner">
        <a href="#top" className="brand">No-FOMO AI</a>
        <nav className="nav-links">
          <a href="#lifecycle">Lifecycle</a>
          <a href="#try">Try it</a>
          <a href="#method">Method</a>
          <a href="https://github.com/maanasruchandani/no-fomo-ai" target="_blank" rel="noreferrer">GitHub</a>
        </nav>
        <a href="#try" className="nav-cta">Try it</a>
      </div>
    </header>
  );
}
