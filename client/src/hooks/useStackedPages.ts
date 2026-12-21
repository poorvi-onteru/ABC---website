import { useEffect } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Stacked pages: every `.stack-panel` inside `main.is-stacked` is a sticky "page".
 * The next page slides up over the previous one, which stays put underneath and dims
 * as it gets covered (see stack.css).
 *
 * Two things are measured here, because CSS can't:
 *  --stick  how far up a panel may stick. A panel taller than the screen scrolls until
 *           its bottom edge meets the bottom of the screen, then stays put; shorter ones
 *           stick at the top. (min(0, screen height - panel height))
 *  --cover  0 to 1, how much of a panel the next one has covered so far (drives the dim).
 */
export function useStackedPages(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const main = document.querySelector<HTMLElement>("main.is-stacked");
    if (!main) return;
    const panels = Array.from(main.querySelectorAll<HTMLElement>(":scope > .stack-panel"));
    if (!panels.length) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const setStick = (el: HTMLElement) =>
      el.style.setProperty("--stick", `${Math.min(0, Math.round(window.innerHeight - el.offsetHeight))}px`);

    let raf = 0;
    const update = () => {
      raf = 0;
      if (reduced) return;
      const vh = window.innerHeight;
      const rects = panels.map((p) => p.getBoundingClientRect());
      panels.forEach((p, i) => {
        const next = rects[i + 1];
        let c = 0;
        if (next) {
          const overlap = rects[i].bottom - next.top; // how far the next page has climbed over this one
          c = Math.min(1, Math.max(0, overlap / Math.min(vh, rects[i].height)));
        }
        p.style.setProperty("--cover", c.toFixed(3));
        // a page that is fully covered is not painted at all: its filters, shadows and images
        // would otherwise be redrawn on every scroll frame for nothing
        p.classList.toggle("is-covered", c >= 0.999);
      });
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(update); };

    const ro = new ResizeObserver((entries) => {
      entries.forEach((e) => setStick(e.target as HTMLElement));
      queue();
    });
    panels.forEach((p) => { setStick(p); ro.observe(p); });
    const onResize = () => { panels.forEach(setStick); queue(); };

    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", onResize);
    update();
    const t = window.setTimeout(() => ScrollTrigger.refresh(), 400);

    return () => {
      window.clearTimeout(t);
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", onResize);
      panels.forEach((p) => { p.style.removeProperty("--stick"); p.style.removeProperty("--cover"); p.classList.remove("is-covered"); });
    };
  }, [active]);
}
