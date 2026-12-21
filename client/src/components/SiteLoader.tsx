import { useEffect, useRef, useState } from "react";
import { HERO_GLYPHS } from "./HeroHeading";
import "./SiteLoader.css";

/**
 * Intro loader.
 *
 * What it does, in order:
 *  1. A deep navy screen fades up with the ABC stamp, a hairline ring and the name.
 *  2. While that plays, the real assets (fonts, headline letters, stamp) are preloaded and the
 *     site is mounted UNDERNEATH the opaque screen, so all the heavy work happens where nobody
 *     can see it stutter.
 *  3. Once everything is loaded and the page has settled, the screen lifts away like a curtain.
 *     The lift only animates transform and opacity, so it runs on the GPU and stays smooth.
 *  4. The headline starts typing the moment the curtain begins to move (the "abc:reveal" event).
 *
 * All the looks live in SiteLoader.css. Timings you may want to change are below.
 */
const STAMP = "/brand/abc-stamp-navy-transparent.png";
const MOUNT_AT = 750; // ms after the intro starts: mount the site under the screen
const MIN_SHOW = 2600; // ms: the loader is never shorter than this, so it never just flashes
const MAX_SHOW = 9000; // ms: give up waiting on slow assets and open anyway
const LIFT_MS = 1250; // keep in step with --ld-lift in the CSS

const preload = (urls: string[], onEach: () => void) =>
  urls.map(
    (u) =>
      new Promise<void>((res) => {
        const i = new Image();
        i.src = u;
        const done = () => { onEach(); res(); };
        (i.decode ? i.decode() : Promise.reject()).then(done, done);
      })
  );

export function SiteLoader({ onReveal, onDone }: { onReveal: () => void; onDone: () => void }) {
  const [go, setGo] = useState(false);
  const [phase, setPhase] = useState<"in" | "out">("in");
  const numRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const cb = useRef({ onReveal, onDone });
  cb.current = { onReveal, onDone };
  const skipRef = useRef<() => void>(() => {});

  // Lock scroll and pause the site's own CSS animations until the curtain lifts
  useEffect(() => {
    const h = document.documentElement;
    h.classList.add("ld-lock", "ld-hold");
    return () => h.classList.remove("ld-lock", "ld-hold");
  }, []);

  // Wait for the stamp, then start the show
  useEffect(() => {
    let live = true;
    const start = () => { if (live) setGo(true); };
    const img = new Image();
    img.src = STAMP;
    (img.decode ? img.decode() : Promise.reject()).then(start, start);
    const t = window.setTimeout(start, 1200);
    return () => { live = false; window.clearTimeout(t); };
  }, []);

  useEffect(() => {
    if (!go) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t0 = performance.now();
    const timers: number[] = [];
    let raf = 0;
    let mounted = false;
    let settled = false;
    let assets = 0;
    let leaving = false;
    let shown = 0;

    // real progress: fonts + headline letters
    const urls = HERO_GLYPHS.map((g) => `/chrome-type/${g}.webp`);
    const total = urls.length + 1;
    const bump = () => { assets += 1; };
    preload(urls, bump);
    (document.fonts?.ready ?? Promise.resolve()).then(bump, bump);

    const mountSite = () => {
      if (mounted) return;
      mounted = true;
      cb.current.onReveal();
      // let React commit and the browser lay out / paint once before we call it settled
      requestAnimationFrame(() => requestAnimationFrame(() => timers.push(window.setTimeout(() => { settled = true; }, 350))));
    };
    timers.push(window.setTimeout(mountSite, reduced ? 100 : MOUNT_AT));

    const leave = () => {
      if (leaving) return;
      leaving = true;
      cancelAnimationFrame(raf);
      if (numRef.current) numRef.current.textContent = "100";
      if (barRef.current) barRef.current.style.transform = "scaleX(1)";
      mountSite();
      setPhase("out");
      // the content fades first, then the curtain lifts; the headline starts as it moves
      timers.push(window.setTimeout(() => {
        document.documentElement.classList.remove("ld-hold");
        window.dispatchEvent(new Event("abc:reveal"));
      }, reduced ? 0 : 380));
      timers.push(window.setTimeout(() => cb.current.onDone(), reduced ? 500 : 380 + LIFT_MS + 80));
    };
    skipRef.current = () => { if (!leaving) { timers.length = 0; leave(); } };

    const loop = (now: number) => {
      const el = now - t0;
      const byAssets = assets / total;
      const byTime = Math.min(1, el / MIN_SHOW);
      const target = Math.min(byAssets, byTime) * 100;
      shown += (target - shown) * 0.1;
      if (target >= 100 && shown > 99.2) shown = 100;
      if (numRef.current) numRef.current.textContent = String(Math.min(100, Math.round(shown))).padStart(3, "0");
      if (barRef.current) barRef.current.style.transform = `scaleX(${(shown / 100).toFixed(4)})`;
      if ((shown >= 100 && mounted && settled) || el > MAX_SHOW) { leave(); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => { cancelAnimationFrame(raf); timers.forEach((t) => window.clearTimeout(t)); };
  }, [go]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") skipRef.current(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const word = "We close it.";

  return (
    <div className={`ld-root${go ? " is-go" : ""}${phase === "out" ? " is-out" : ""}`} role="status" aria-label="Loading Always Been Closing">
      <div className="ld-curtain">
        <div className="ld-glow" aria-hidden="true" />
        <div className="ld-content">
          <div className="ld-mark" aria-hidden="true">
            <svg className="ld-ringsvg" viewBox="0 0 200 200">
              <circle className="ld-ring-base" cx="100" cy="100" r="98" />
              <circle className="ld-ring-draw" cx="100" cy="100" r="98" pathLength="1" />
            </svg>
            <span className="ld-stamp" style={{ ["--stamp" as string]: `url(${STAMP})` }}>
              <span className="ld-sheen" />
            </span>
          </div>
          <div className="ld-word" aria-hidden="true">
            {Array.from(word).map((c, i) => (
              <span key={i} style={{ ["--i" as string]: i }}>{c === " " ? " " : c}</span>
            ))}
          </div>
        </div>
        <div className="ld-foot" aria-hidden="true">
          <span className="ld-num"><span ref={numRef}>000</span></span>
          <span className="ld-line"><span ref={barRef} className="ld-fill" /></span>
        </div>
        <button type="button" className="ld-skip" onClick={() => skipRef.current()}>Skip</button>
        <div className="ld-lip" aria-hidden="true" />
      </div>
    </div>
  );
}
