import { useEffect } from "react";

/**
 * One shared "light source" for every chrome surface (nav bar, name tags).
 * Sets --lx (0..1) on <html>: the cursor's horizontal position, nudged by scroll,
 * so the highlight on the metal slides as you move the mouse or scroll the page.
 * On touch screens it follows scroll alone. Smoothed, and paused when nothing moves.
 */
export function useChromeLight() {
  useEffect(() => {
    const root = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.style.setProperty("--lx", "0.45");
      return;
    }
    let target = 0.5;
    let current = 0.5;
    let mouseX = 0.5;
    let raf = 0;

    const compute = () => {
      const scroll = window.scrollY / Math.max(1, window.innerHeight);
      // mouse sets the base, scroll sweeps the light across as the page moves
      target = ((mouseX + scroll * 0.22) % 1 + 1) % 1;
    };
    const tick = () => {
      // take the short way round so the light never snaps across the bar
      let d = target - current;
      if (d > 0.5) d -= 1;
      if (d < -0.5) d += 1;
      current = (current + d * 0.1 + 1) % 1;
      root.style.setProperty("--lx", current.toFixed(4));
      raf = Math.abs(d) > 0.0008 ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => { compute(); if (!raf) raf = requestAnimationFrame(tick); };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      mouseX = e.clientX / Math.max(1, window.innerWidth);
      kick();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", kick, { passive: true });
    kick();
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", kick);
      cancelAnimationFrame(raf);
    };
  }, []);
}
