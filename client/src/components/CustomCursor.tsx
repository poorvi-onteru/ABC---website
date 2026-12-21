import { useEffect, useRef } from "react";

/** The dot that follows the mouse. Moved with a ref and one rAF per frame, so mouse movement never re-renders React. */
export function CustomCursor() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Only run on desktop devices with a mouse pointer
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const el = ref.current;
    if (!el) return;

    let x = -100, y = -100, raf = 0, shown = false, hovered = false;
    const paint = () => {
      raf = 0;
      el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
    };
    const show = (on: boolean) => {
      if (on === shown) return;
      shown = on;
      el.style.display = on ? "" : "none";
    };
    const onMove = (e: MouseEvent) => {
      x = e.clientX; y = e.clientY;
      if (!shown) paint(); // position it before it is shown, so it never flashes at the top-left corner
      show(true);
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const onOver = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      const next = !!(t.closest?.("button, a") || t.dataset?.cursor === "hover");
      if (next !== hovered) {
        hovered = next;
        el.classList.toggle("cursor-hover", next);
      }
    };
    const onLeave = () => show(false);

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mouseover", onOver, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseover", onOver);
      document.removeEventListener("mouseleave", onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <div ref={ref} className="custom-cursor" style={{ display: "none", transform: "translate3d(-100px, -100px, 0)" }} aria-hidden="true" />;
}
