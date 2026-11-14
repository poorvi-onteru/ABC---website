import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const DIM = 0.2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

// Wrap every word in a <span>, keeping child elements like <em> intact
function splitWords(root: HTMLElement): HTMLElement[] {
  const words: HTMLElement[] = [];
  const walk = (node: Node) => {
    Array.from(node.childNodes).forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        (child.textContent ?? "").split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(part));
          } else {
            const span = document.createElement("span");
            span.textContent = part;
            words.push(span);
            frag.appendChild(span);
          }
        });
        node.replaceChild(frag, child);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        walk(child);
      }
    });
  };
  walk(root);
  return words;
}

export function initScrollEffects() {
  try {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      console.info("[scroll effects] skipped: your OS 'reduce motion' setting is on.");
      return () => {};
    }

    const originals = new Map<HTMLElement, string>();
    let ctx: gsap.Context | undefined;
    let lastWidth = window.innerWidth;
    let timer: number | undefined;

    const restoreText = () => originals.forEach((html, el) => (el.innerHTML = html));

    const build = () => {
      const small = window.innerWidth < 768;

      ctx = gsap.context(() => {
        /* ---------- Zoom in / zoom out ---------- */
        gsap.utils.toArray<HTMLElement>("[data-zoom]").forEach((el) => {
          const exitOnly = el.dataset.zoom === "out";
          const from = parseFloat(el.dataset.zoomFrom ?? "") || (small ? 0.94 : 0.86);
          const to = parseFloat(el.dataset.zoomTo ?? "") || (small ? 0.96 : 0.92);

          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: el,
              start: exitOnly ? "top top" : "top bottom",
              end: "bottom top",
              scrub: 0.5,
            },
          });
          if (!exitOnly) {
            tl.fromTo(el, { scale: from, opacity: 0.15 }, { scale: 1, opacity: 1, duration: 0.3 });
          }
          tl.to(el, { scale: 1, opacity: 1, duration: exitOnly ? 0.3 : 0.35 });
          tl.to(el, { scale: to, opacity: 0.35, duration: exitOnly ? 0.7 : 0.35 });
        });

        /* ---------- Word-by-word highlight ----------
           dim → bright as the text arrives, bright → dim as it leaves.
           Opacity is computed from scroll progress, so it reverses exactly. */
        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
          if (!originals.has(el)) originals.set(el, el.innerHTML);
          const words = splitWords(el);
          const n = words.length;
          if (!n) return;

          const last: number[] = new Array(n).fill(-1);
          const paint = (p: number) => {
            const inP = clamp(p / 0.45);          // first 45%: words light up in order
            const outP = clamp((p - 0.55) / 0.45); // last 45%: words dim in order
            for (let i = 0; i < n; i++) {
              const a = clamp(inP * (n + 2) - i);
              const b = clamp(outP * (n + 2) - i);
              const o = +(DIM + (1 - DIM) * a * (1 - b)).toFixed(3);
              if (o !== last[i]) {
                words[i].style.opacity = String(o);
                last[i] = o;
              }
            }
          };

          ScrollTrigger.create({
            trigger: el,
            start: "top 90%",
            end: "bottom 10%",
            onUpdate: (self) => paint(self.progress),
            onRefresh: (self) => paint(self.progress),
          });
          paint(0);
        });
      });
    };

    const teardown = () => {
      ctx?.revert();
      restoreText();
    };

    build();
    document.fonts?.ready.then(() => {
      teardown();
      build();
    });

    // Rebuild only when the width changes (ignores mobile URL-bar height changes)
    const onResize = () => {
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        teardown();
        build();
      }, 200);
    };
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      window.clearTimeout(timer);
      teardown();
    };
  } catch (err) {
    console.warn("Scroll effects disabled:", err);
    return () => {};
  }
}