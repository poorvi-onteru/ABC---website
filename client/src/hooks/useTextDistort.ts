import { useEffect } from "react";

// Which text gets the effect. Add or remove selectors to taste.
const TARGETS = [
  "h1",
  "h2",
  ".about-statement",
  ".about-mission",
  ".chapter h3",
  ".service-block h3",
  ".workbench h3",
  ".signal-quote",
  ".contact-form h3",
].join(", ");

// Tuning
const RADIUS = 130;       // how far from the cursor letters react (px)
const PUSH = 9;           // how far letters part away from the cursor (px)
const TILT = 5;           // gentle tilt (degrees)
const GROW = 0.07;        // extra scale right under the cursor (0.07 = 7%)
const EASE = 0.14;        // letters following the cursor: lower = softer and slower
const CURSOR_EASE = 0.3;  // smoothing of the cursor itself: lower = smoother

type Glyph = {
  el: HTMLElement;
  cx: number; // resting centre on screen
  cy: number;
  x: number;  // current animated values
  y: number;
  r: number;
  s: number;
  on: boolean;
};

type Group = {
  glyphs: Glyph[];
  box: DOMRect | null;
  measured: boolean;
  active: number;
};

export function useTextDistort() {
  useEffect(() => {
    // Desktop with a real mouse only, and respect reduced motion
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!canHover || reduced) return;

    const groups = new Map<HTMLElement, Group>();

    // Split a heading into words and letters (screen readers still get the full text)
    const split = (root: HTMLElement) => {
      if (groups.has(root)) return;
      const full = root.innerText.replace(/\s+/g, " ").trim();
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const nodes: Text[] = [];
      while (walker.nextNode()) nodes.push(walker.currentNode as Text);

      const glyphs: Glyph[] = [];
      nodes.forEach((node) => {
        const text = node.nodeValue ?? "";
        if (!text.trim()) return;
        const frag = document.createDocumentFragment();
        text.split(/(\s+)/).forEach((token) => {
          if (!token) return;
          if (/^\s+$/.test(token)) {
            frag.appendChild(document.createTextNode(token));
            return;
          }
          const word = document.createElement("span");
          word.className = "fx-word";
          word.setAttribute("aria-hidden", "true");
          Array.from(token).forEach((ch) => {
            const c = document.createElement("span");
            c.className = "fx-char";
            c.textContent = ch;
            word.appendChild(c);
            glyphs.push({ el: c, cx: 0, cy: 0, x: 0, y: 0, r: 0, s: 1, on: false });
          });
          frag.appendChild(word);
        });
        node.replaceWith(frag);
      });

      const sr = document.createElement("span");
      sr.className = "fx-sr";
      sr.textContent = full;
      root.prepend(sr);
      groups.set(root, { glyphs, box: null, measured: false, active: 0 });
      dirty = true;
    };

    const scan = () => document.querySelectorAll<HTMLElement>(TARGETS).forEach(split);

    // Cursor state
    let mx = 0;
    let my = 0;
    let cx = 0; // smoothed cursor
    let cy = 0;
    let inside = false;
    let dirty = true; // layout cache needs refreshing (scroll, resize, new headings)
    let raf = 0;
    let last = 0;
    let lastScan = 0;

    // Measure letter positions once, then reuse until scroll or resize
    const measure = (grp: Group) => {
      grp.glyphs.forEach((g) => {
        const b = g.el.getBoundingClientRect();
        // Remove the offset we applied so a letter never reacts to its own movement
        g.cx = b.left + b.width / 2 - g.x;
        g.cy = b.top + b.height / 2 - g.y;
      });
      grp.measured = true;
    };

    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(48, now - last || 16.7);
      last = now;
      const k = 1 - Math.pow(1 - EASE, dt / 16.7);
      const kc = 1 - Math.pow(1 - CURSOR_EASE, dt / 16.7);

      cx += (mx - cx) * kc;
      cy += (my - cy) * kc;
      let busy = inside && (Math.abs(mx - cx) > 0.3 || Math.abs(my - cy) > 0.3);

      if (dirty) {
        groups.forEach((grp, root) => {
          grp.box = root.getBoundingClientRect();
          grp.measured = false;
        });
        dirty = false;
      }

      groups.forEach((grp) => {
        const b = grp.box;
        if (!b) return;
        const near =
          inside &&
          cx > b.left - RADIUS &&
          cx < b.right + RADIUS &&
          cy > b.top - RADIUS &&
          cy < b.bottom + RADIUS;

        if (!near && grp.active === 0) return;
        if (near && !grp.measured) measure(grp);

        let active = 0;
        for (const g of grp.glyphs) {
          let tx = 0;
          let ty = 0;
          let tr = 0;
          let ts = 1;

          if (near && grp.measured) {
            const dx = g.cx - cx;
            const dy = g.cy - cy;
            const d = Math.hypot(dx, dy);
            if (d < RADIUS) {
              const t = 1 - d / RADIUS;
              const e = t * t * (3 - 2 * t); // smoothstep: soft falloff, no hard edge
              const inv = d > 0.001 ? 1 / d : 0;
              tx = dx * inv * PUSH * e;
              ty = dy * inv * PUSH * e * 0.6;
              tr = Math.max(-1, Math.min(1, dx / RADIUS)) * TILT * e;
              ts = 1 + GROW * e;
            }
          }

          g.x += (tx - g.x) * k;
          g.y += (ty - g.y) * k;
          g.r += (tr - g.r) * k;
          g.s += (ts - g.s) * k;

          const live =
            Math.abs(g.x) > 0.02 || Math.abs(g.y) > 0.02 || Math.abs(g.r) > 0.02 || Math.abs(g.s - 1) > 0.002;

          if (live) {
            g.el.style.transform =
              `translate3d(${g.x.toFixed(2)}px, ${g.y.toFixed(2)}px, 0) ` +
              `rotate(${g.r.toFixed(2)}deg) scale(${g.s.toFixed(3)})`;
            if (!g.on) {
              g.el.classList.add("fx-on");
              g.on = true;
            }
            active++;
          } else if (g.on) {
            g.el.style.transform = "";
            g.el.classList.remove("fx-on");
            g.on = false;
            g.x = 0;
            g.y = 0;
            g.r = 0;
            g.s = 1;
          }
        }
        grp.active = active;
        if (active > 0) busy = true;
      });

      if (busy) raf = requestAnimationFrame(tick);
    };

    const schedule = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      if (!inside) {
        inside = true;
        cx = mx; // snap so the effect never sweeps in from elsewhere
        cy = my;
      }
      const now = performance.now();
      if (now - lastScan > 1000) {
        lastScan = now;
        scan(); // picks up headings that rendered late
      }
      schedule();
    };

    const onLeave = () => {
      inside = false;
      schedule(); // lets letters ease back to rest
    };

    const onLayout = () => {
      dirty = true;
      schedule();
    };

    // Split after fonts load so letter positions are correct
    const start = () => window.setTimeout(scan, 500);
    if (document.fonts?.ready) document.fonts.ready.then(start);
    else start();

    document.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onLayout, { passive: true });
    window.addEventListener("resize", onLayout);
    document.documentElement.addEventListener("mouseleave", onLeave);

    return () => {
      document.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onLayout);
      window.removeEventListener("resize", onLayout);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);
}