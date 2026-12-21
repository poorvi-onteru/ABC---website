import { useEffect, useRef } from "react";

/**
 * Giant "ALWAYS BEEN CLOSING" wordmark. The fill is a radial gradient (navy to
 * accent) whose centre follows the cursor over the footer. With no pointer
 * (touch, or the cursor is away) the glow drifts slowly on its own.
 */
const VB_W = 1000;
const CAP = 0.7; // cap height as a fraction of font-size, for tight vertical cropping

export function FooterWordmark({ trackRef }: { trackRef: React.RefObject<HTMLElement | null> }) {
  const gradRef = useRef<SVGRadialGradientElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const textRef = useRef<SVGTextElement>(null);
  const vbH = useRef(150);

  // Fit the word to the full width using its real rendered width (waits for the web fonts)
  useEffect(() => {
    const svg = svgRef.current;
    const text = textRef.current;
    if (!svg || !text) return;
    let cancelled = false;
    const fit = () => {
      if (cancelled) return;
      text.setAttribute("font-size", "100");
      const len = text.getComputedTextLength();
      if (!len) return;
      const size = (100 * VB_W) / len;
      const capH = size * CAP;
      text.setAttribute("font-size", size.toFixed(2));
      text.setAttribute("y", (capH + size * 0.02).toFixed(2));
      vbH.current = capH + size * 0.04;
      svg.setAttribute("viewBox", `0 0 ${VB_W} ${vbH.current.toFixed(2)}`);
    };
    fit();
    document.fonts?.ready.then(fit);
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const grad = gradRef.current;
    const wrap = wrapRef.current;
    const host = trackRef.current;
    if (!grad || !wrap || !host) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let tx = VB_W * 0.5, ty = vbH.current * 0.5, tr = 300; // target
    let cx = tx, cy = ty, cr = tr; // current
    let hovering = false;
    let visible = false;
    let raf = 0;

    const apply = () => {
      grad.setAttribute("cx", cx.toFixed(1));
      grad.setAttribute("cy", cy.toFixed(1));
      grad.setAttribute("r", Math.max(0.1, cr).toFixed(1));
    };

    const tick = (now: number) => {
      if (!hovering) {
        // idle drift along the word
        tx = VB_W * (0.5 + 0.38 * Math.sin(now / 2600));
        ty = vbH.current * 0.5;
        tr = 260;
      }
      cx += (tx - cx) * 0.12;
      cy += (ty - cy) * 0.12;
      cr += (tr - cr) * 0.1;
      apply();
      raf = visible ? requestAnimationFrame(tick) : 0;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = wrap.getBoundingClientRect();
      if (!r.width) return;
      hovering = true;
      tx = ((e.clientX - r.left) / r.width) * VB_W;
      ty = ((e.clientY - r.top) / r.height) * vbH.current;
      tr = 330;
    };
    const onLeave = () => { hovering = false; };

    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf && !reduced) raf = requestAnimationFrame(tick);
    });
    io.observe(wrap);
    apply();

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, [trackRef]);

  return (
    <div className="footer-giant" ref={wrapRef} aria-hidden="true">
      <svg ref={svgRef} viewBox={`0 0 ${VB_W} 120`} preserveAspectRatio="xMidYMid meet" focusable="false">
        <defs>
          <radialGradient ref={gradRef} id="abc-footer-glow" gradientUnits="userSpaceOnUse" cx="500" cy="75" r="300">
            <stop offset="0" className="fw-stop-hot" />
            <stop offset="0.45" className="fw-stop-mid" />
            <stop offset="1" className="fw-stop-base" />
          </radialGradient>
        </defs>
        <text ref={textRef} x="0" y="84" fontSize="120" fill="url(#abc-footer-glow)">
          ALWAYS BEEN CLOSING
        </text>
      </svg>
    </div>
  );
}
