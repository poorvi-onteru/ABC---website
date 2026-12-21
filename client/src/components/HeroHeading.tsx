import { useEffect, useRef, useState } from "react";
import "./HeroHeading.css";

/**
 * The home page headline: typed out letter by letter in puffy liquid-chrome letters.
 *
 * Each letter is an image in /public/chrome-type, cut from the chrome alphabet sheet (scripts/chrome-alphabet-sheet.png) by
 * scripts/render-chrome-type.py. If you change the words, add the new characters there
 * and in WIDTHS below. Untyped letters use visibility, so the layout never jumps.
 */
const LINES: { words: string[]; accent?: number }[] = [
  { words: ["We", "Don\u2019t", "Advise", "On", "Sales."] },
  { words: ["We", "Close", "It."], accent: 1 },
];
const TOTAL = LINES.reduce((n, l) => n + l.words.join("").length, 0);
const LINE1_END = LINES[0].words.join("").length; // beat after "Sales."
// Movable letters. true: a dragged letter springs back to its place when let go.
// false: letters stay wherever you drop them (double-click the headline to reset).
const SPRING_BACK = true;
const LABEL = "We don\u2019t advise on sales. We close it.";

// glyph image widths in px, at an em size of 435px
const EM = 435;
const PAD = 6;
const WIDTHS: Record<string, number> = {"s-0057":470,"s-0045":308,"s-0044":369,"s-004f":375,"s-004e":363,"s-0054":300,"s-0041":384,"s-0056":348,"s-0049":175,"s-0053":330,"s-004c":316,"s-0043":375,"s-002e":142,"b-0043":375,"b-004c":316,"b-004f":375,"b-0053":330,"b-0045":308,"s-2019":192};
/** every glyph file the headline can use, so the intro loader can preload them */
export const HERO_GLYPHS = Object.keys(WIDTHS);
const glyph = (ch: string, accent: boolean) =>
  `${accent ? "b" : "s"}-${ch.toUpperCase().charCodeAt(0).toString(16).padStart(4, "0")}`;

function Letters({ n }: { n: number }) {
  let i = 0;
  return (
    <>
      {LINES.map((line, li) => (
        <span className="hh-line" key={li}>
          {line.words.map((word, wi) => (
            <span className="hh-w" key={wi}>
              {Array.from(word).map((ch, ci) => {
                const k = i++;
                const id = glyph(ch, line.accent === wi);
                return (
                  <span className="hh-slot" key={ci}>
                    {k === n && <span className="hh-caret" />}
                    <img
                      className={k < n ? "hh-c" : "hh-c is-off"}
                      src={`/chrome-type/${id}.webp`}
                      style={{ width: `${WIDTHS[id] / EM}em`, margin: `0 ${-PAD / EM}em` }}
                      alt=""
                      draggable={false}
                    />
                  </span>
                );
              })}
              {n >= TOTAL && i === TOTAL && <span className="hh-caret" />}
            </span>
          ))}
        </span>
      ))}
    </>
  );
}

/**
 * Drag any letter and throw it around. Each letter is a spring: it is pulled toward
 * its home position, with enough bounce to feel like liquid metal. Mouse and pen grab
 * immediately; on touch, a mostly sideways drag grabs the letter and a vertical swipe
 * still scrolls the page.
 */
function useMovableLetters(ref: React.RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const root = ref.current;
    if (!root || !enabled) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    type L = { el: HTMLElement; x: number; y: number; vx: number; vy: number; r: number; vr: number; held: boolean };
    const letters = new Map<HTMLElement, L>();
    let raf = 0;
    let last = 0;
    const K = 150, C = 8.5; // spring stiffness and damping (bouncy, settles in about a second)

    const draw = (l: L) => {
      l.el.style.transform = `translate3d(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px, 0) rotate(${l.r.toFixed(2)}deg)`;
    };
    const get = (el: HTMLElement) => {
      let l = letters.get(el);
      if (!l) { l = { el, x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, held: false }; letters.set(el, l); }
      return l;
    };
    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
      last = now;
      let busy = false;
      letters.forEach((l, el) => {
        if (l.held) { busy = true; return; }
        if (SPRING_BACK) {
          const n = 3, h = dt / n;
          for (let i = 0; i < n; i++) {
            l.vx += (-K * l.x - C * l.vx) * h; l.vy += (-K * l.y - C * l.vy) * h; l.vr += (-K * l.r - C * l.vr) * h;
            l.x += l.vx * h; l.y += l.vy * h; l.r += l.vr * h;
          }
          if (Math.abs(l.x) + Math.abs(l.y) + Math.abs(l.vx) * 0.05 + Math.abs(l.vy) * 0.05 + Math.abs(l.r) + Math.abs(l.vr) * 0.05 < 0.15) {
            l.x = l.y = l.vx = l.vy = l.r = l.vr = 0; draw(l); el.classList.remove("is-moving"); letters.delete(el); return;
          }
        } else {
          // stay where dropped: glide to a stop
          const f = Math.pow(0.02, dt);
          l.vx *= f; l.vy *= f; l.vr *= f; l.x += l.vx * dt; l.y += l.vy * dt; l.r += l.vr * dt;
          if (Math.abs(l.vx) + Math.abs(l.vy) < 3) { l.vx = l.vy = l.vr = 0; return; }
        }
        draw(l); busy = true;
      });
      raf = busy ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };

    // ---- pointer handling (delegated from the headline) ----
    let cur: L | null = null;
    let pid = -1;
    let px = 0, py = 0; // pointer at the last event
    let sx = 0, sy = 0; // pointer at grab
    let ox = 0, oy = 0; // letter offset at grab
    let samples: { x: number; y: number; t: number }[] = [];
    let pending: { el: HTMLElement; id: number; x: number; y: number; touch: boolean } | null = null;

    const grab = (el: HTMLElement, id: number, x: number, y: number) => {
      const l = get(el);
      cur = l; pid = id; l.held = true;
      sx = x; sy = y; ox = l.x; oy = l.y; l.vx = l.vy = l.vr = 0;
      samples = [{ x, y, t: performance.now() }];
      el.classList.add("is-held", "is-moving");
      try { el.setPointerCapture(id); } catch { /* element gone */ }
      wake();
    };
    const onDown = (e: PointerEvent) => {
      if (!root.classList.contains("is-typed") || (e.button !== undefined && e.button > 0)) return;
      const slot = (e.target as HTMLElement).closest<HTMLElement>(".hh-slot");
      if (!slot || !root.contains(slot)) return;
      if (e.pointerType === "touch") pending = { el: slot, id: e.pointerId, x: e.clientX, y: e.clientY, touch: true };
      else { e.preventDefault(); grab(slot, e.pointerId, e.clientX, e.clientY); }
    };
    const onMove = (e: PointerEvent) => {
      if (pending && e.pointerId === pending.id) {
        const dx = e.clientX - pending.x, dy = e.clientY - pending.y;
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) { const p = pending; pending = null; grab(p.el, p.id, e.clientX, e.clientY); }
        return;
      }
      if (!cur || e.pointerId !== pid) return;
      px = e.clientX; py = e.clientY;
      const t = performance.now();
      samples.push({ x: px, y: py, t });
      while (samples.length > 2 && t - samples[0].t > 90) samples.shift();
      cur.x = ox + (px - sx); cur.y = oy + (py - sy);
      // lean in the direction of travel, like a heavy letter on a hinge
      const s0 = samples[0]; const dt = (t - s0.t) / 1000;
      const vx = dt > 0.001 ? (px - s0.x) / dt : 0;
      cur.r += (Math.max(-28, Math.min(28, vx * 0.03)) - cur.r) * 0.35;
      draw(cur);
    };
    const release = (e: PointerEvent) => {
      if (pending && e.pointerId === pending.id) pending = null;
      if (!cur || e.pointerId !== pid) return;
      const l = cur; cur = null; pid = -1; l.held = false;
      l.el.classList.remove("is-held");
      try { l.el.releasePointerCapture(e.pointerId); } catch { /* released */ }
      const s0 = samples[0], s1 = samples[samples.length - 1];
      const dt = (s1.t - s0.t) / 1000;
      if (reduced) { l.x = l.y = l.vx = l.vy = l.r = l.vr = 0; draw(l); l.el.classList.remove("is-moving"); letters.delete(l.el); return; }
      if (dt > 0.001) {
        l.vx = Math.max(-2400, Math.min(2400, (s1.x - s0.x) / dt));
        l.vy = Math.max(-2400, Math.min(2400, (s1.y - s0.y) / dt));
        l.vr = Math.max(-500, Math.min(500, l.vx * 0.12));
      }
      wake();
    };
    const resetAll = () => {
      letters.forEach((l) => { l.vx = l.vy = l.vr = 0; l.x = l.y = l.r = 0; draw(l); l.el.classList.remove("is-moving"); });
      letters.clear();
    };

    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerup", release);
    root.addEventListener("pointercancel", release);
    if (!SPRING_BACK) root.addEventListener("dblclick", resetAll);
    return () => {
      cancelAnimationFrame(raf);
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerup", release);
      root.removeEventListener("pointercancel", release);
      root.removeEventListener("dblclick", resetAll);
      resetAll();
    };
  }, [ref, enabled]);
}

export function HeroHeading() {
  const h1Ref = useRef<HTMLHeadingElement>(null);
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [n, setN] = useState(reduced ? TOTAL : 0);
  const [idle, setIdle] = useState(reduced);

  // typing
  useEffect(() => {
    if (reduced) return;
    let i = 0;
    let t = 0;
    const tick = () => {
      i += 1;
      setN(i);
      if (i >= TOTAL) { t = window.setTimeout(() => setIdle(true), 2600); return; }
      const beat = i === LINE1_END ? 480 : 0;
      t = window.setTimeout(tick, 52 + Math.random() * 58 + beat);
    };
    // While the intro loader is up, hold the typing until the curtain starts to lift
    const held = document.documentElement.classList.contains("ld-hold");
    const begin = () => { window.clearTimeout(t); t = window.setTimeout(tick, 380); };
    let fallback = 0;
    if (held) {
      window.addEventListener("abc:reveal", begin, { once: true });
      fallback = window.setTimeout(begin, 8000);
    } else begin();
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(fallback);
      window.removeEventListener("abc:reveal", begin);
    };
  }, [reduced]);

  useMovableLetters(h1Ref, n >= TOTAL);

  return (
    <h1 ref={h1Ref} className={`hh${idle ? " is-idle" : ""}${n >= TOTAL ? " is-typed" : ""}`} aria-label={LABEL} data-fx="off">
      <span aria-hidden="true"><Letters n={n} /></span>
    </h1>
  );
}
