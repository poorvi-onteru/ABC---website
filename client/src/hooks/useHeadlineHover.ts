import { useEffect } from "react";

/**
 * Headline hover effect.
 * Splits headlines into letters. Letters near the cursor lift, push away and
 * grow slightly, and the effect keeps updating while you scroll under a resting
 * cursor. Styles for .fx-word / .fx-char / .fx-on / .fx-sr live in index.css.
 *
 * Covers every h1-h4 plus the large statement lines. Add data-fx="off" to any
 * element that should be left alone. New headlines that appear later (route
 * changes, remounted content) are picked up automatically.
 *
 * Call it once per page component, or once in App.tsx to cover every page.
 */
const HEADLINES = "h1, h2, h3, h4, .about-statement, .about-mission, .signal-quote";

export function useHeadlineHover() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    // Mouse-style devices only, and respect reduced motion
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    type Char = { el: HTMLElement; x: number; y: number; s: number; on: boolean };
    type Heading = { el: HTMLElement; chars: Char[] };

    const RADIUS = 150; // how far from the cursor letters react (px)
    const PUSH = 22; // how far letters get pushed away (px)
    const LIFT = 8; // extra upward lift (px)
    const GROW = 0.25; // extra scale at the cursor
    const EASE = 0.14; // 0..1, higher = snappier

    let headings: Heading[] = [];
    let px = -9999;
    let py = -9999;
    let active = false;
    let raf = 0;
    let scanTimer = 0;
    let cancelled = false;

    const split = (root: HTMLElement) => {
      if (root.dataset.fxReady || root.closest('[data-fx="off"]')) return;

      // Drop any screen-reader copy left from an earlier split before reading the text
      root.querySelectorAll(":scope > .fx-sr").forEach((n) => n.remove());
      const fullText = (root.textContent ?? "").trim();
      if (!fullText) return;
      root.dataset.fxReady = "1";

      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const nodes: Text[] = [];
      while (walker.nextNode()) nodes.push(walker.currentNode as Text);

      const chars: Char[] = [];
      nodes.forEach((node) => {
        const text = node.nodeValue ?? "";
        if (!text.trim()) return;
        const frag = document.createDocumentFragment();
        text.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(part));
            return;
          }
          const word = document.createElement("span");
          word.className = "fx-word";
          word.setAttribute("aria-hidden", "true");
          for (const ch of Array.from(part)) {
            const c = document.createElement("span");
            c.className = "fx-char";
            c.textContent = ch;
            word.appendChild(c);
            chars.push({ el: c, x: 0, y: 0, s: 1, on: false });
          }
          frag.appendChild(word);
        });
        node.parentNode?.replaceChild(frag, node);
      });

      // Screen readers get the whole heading as one piece of text
      const sr = document.createElement("span");
      sr.className = "fx-sr";
      sr.textContent = fullText;
      root.appendChild(sr);

      headings.push({ el: root, chars });
    };

    // Split new headlines, and re-split any whose letters were removed or rebuilt
    const scan = () => {
      if (cancelled) return;
      headings = headings.filter((h) => {
        const alive = h.chars.length > 0 && h.chars[0].el.isConnected;
        if (!alive) delete h.el.dataset.fxReady;
        return alive;
      });
      document.querySelectorAll<HTMLElement>(HEADLINES).forEach(split);
    };

    const scheduleScan = (delay: number) => {
      window.clearTimeout(scanTimer);
      scanTimer = window.setTimeout(scan, delay);
    };

    const tick = () => {
      let moving = false;

      for (const h of headings) {
        const r = h.el.getBoundingClientRect();
        const near =
          active &&
          r.width > 0 &&
          px > r.left - RADIUS &&
          px < r.right + RADIUS &&
          py > r.top - RADIUS &&
          py < r.bottom + RADIUS;

        for (const c of h.chars) {
          if (!near && !c.on) continue;

          let tx = 0;
          let ty = 0;
          let ts = 1;

          if (near) {
            const b = c.el.getBoundingClientRect();
            // Resting centre = measured centre minus the offset we applied
            const cx = b.left + b.width / 2 - c.x;
            const cy = b.top + b.height / 2 - c.y;
            const dx = cx - px;
            const dy = cy - py;
            const d = Math.hypot(dx, dy);
            if (d < RADIUS) {
              const f = Math.pow(1 - d / RADIUS, 2);
              const nx = d ? dx / d : 0;
              const ny = d ? dy / d : -1;
              tx = nx * f * PUSH;
              ty = ny * f * PUSH * 0.6 - f * LIFT;
              ts = 1 + f * GROW;
            }
          }

          c.x += (tx - c.x) * EASE;
          c.y += (ty - c.y) * EASE;
          c.s += (ts - c.s) * EASE;

          const done = Math.abs(tx - c.x) < 0.05 && Math.abs(ty - c.y) < 0.05 && Math.abs(ts - c.s) < 0.002;

          if (done && tx === 0 && ty === 0 && ts === 1) {
            c.x = 0;
            c.y = 0;
            c.s = 1;
            if (c.on) {
              c.el.style.transform = "";
              c.el.classList.remove("fx-on");
              c.on = false;
            }
          } else {
            if (done) {
              c.x = tx;
              c.y = ty;
              c.s = ts;
            } else {
              moving = true;
            }
            c.el.style.transform = `translate3d(${c.x.toFixed(2)}px, ${c.y.toFixed(2)}px, 0) scale(${c.s.toFixed(3)})`;
            if (!c.on) {
              c.on = true;
              c.el.classList.add("fx-on");
            }
          }
        }
      }

      raf = moving ? requestAnimationFrame(tick) : 0;
    };

    const start = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      px = e.clientX;
      py = e.clientY;
      active = true;
      start();
    };
    const onLeave = () => {
      active = false;
      start();
    };
    const onScroll = () => {
      if (active) start();
    };
    const onResize = () => scheduleScan(500);

    // Wait for fonts (and other scripts that rewrite headings) before the first split
    const init = () => scheduleScan(350);
    if (document.fonts?.ready) document.fonts.ready.then(init);
    else init();

    // Pick up headlines that appear later: other pages, remounted or changed text
    const observer = new MutationObserver(() => scheduleScan(200));
    observer.observe(document.body, { childList: true, subtree: true });

    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    return () => {
      cancelled = true;
      observer.disconnect();
      window.clearTimeout(scanTimer);
      cancelAnimationFrame(raf);
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, []);
}

export default useHeadlineHover;