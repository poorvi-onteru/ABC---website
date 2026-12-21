import { useEffect, useRef } from "react";

/**
 * A "CLOSED WON" stamp that drops into the hero, bounces, settles on the ticker
 * and can be dragged and thrown. It lives in an absolutely positioned layer that
 * ignores pointer events, so only the stamp itself captures the mouse or finger.
 */
export function DropStamp() {
  const layerRef = useRef<HTMLDivElement>(null);
  const itemRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const item = itemRef.current;
    if (!layer || !item) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const G = 2300; // gravity px/s^2
    const BOUNCE = 0.5;
    const REST_ROT = -7; // deg the stamp settles at

    let W = layer.clientWidth;
    let H = layer.clientHeight;
    let w = item.offsetWidth;
    let h = item.offsetHeight;
    let x = 0, y = 0, vx = 0, vy = 0, rot = 0, vr = 0;
    let raf = 0;
    let last = 0;
    let dragging = false;
    let started = false;
    let timer = 0;

    const floor = () => H - h - 6;
    const draw = () => {
      item.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${rot}deg)`;
    };
    const measure = () => {
      W = layer.clientWidth;
      H = layer.clientHeight;
      w = item.offsetWidth;
      h = item.offsetHeight;
    };

    const step = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
      last = now;
      if (!dragging) {
        vy += G * dt;
        x += vx * dt;
        y += vy * dt;
        rot += vr * dt;

        if (y > floor()) {
          y = floor();
          if (Math.abs(vy) > 90) {
            vy = -vy * BOUNCE;
            vr *= 0.55;
            vr += vx * 0.05;
          } else {
            vy = 0;
          }
          vx *= 0.82; // floor friction
        }
        if (y < -h * 3) { y = -h * 3; vy = Math.abs(vy) * 0.3; }
        if (x < 0) { x = 0; vx = Math.abs(vx) * 0.5; vr *= 0.7; }
        if (x > W - w) { x = W - w; vx = -Math.abs(vx) * 0.5; vr *= 0.7; }

        const onFloor = y >= floor() - 0.5 && Math.abs(vy) < 5;
        if (onFloor) {
          // ease the tilt to its resting angle (nearest equivalent of REST_ROT)
          const turns = Math.round((rot - REST_ROT) / 360);
          const target = REST_ROT + turns * 360;
          vr += (target - rot) * 38 * dt;
          vr *= Math.pow(0.002, dt);
          vx *= Math.pow(0.02, dt);
        }
        if (onFloor && Math.abs(vx) < 2 && Math.abs(vr) < 1 && Math.abs(rot - (REST_ROT + Math.round((rot - REST_ROT) / 360) * 360)) < 0.3) {
          vx = 0; vr = 0;
          draw();
          raf = 0;
          return;
        }
      }
      draw();
      raf = requestAnimationFrame(step);
    };
    const wake = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(step);
    };

    const place = () => {
      measure();
      // Land near the gap between the headline and the signal card on wide screens
      x = Math.max(0, Math.min(W - w, W * (W > 900 ? 0.58 : 0.62) - w / 2));
      if (reduced) {
        y = floor();
        rot = REST_ROT;
        draw();
      } else {
        y = -h - 60;
        vy = 0;
        vx = W > 900 ? -40 : -20;
        rot = 18;
        vr = -70;
        draw();
        wake();
      }
      item.style.visibility = "visible";
    };

    // Start once the hero is actually on screen
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started) {
          started = true;
          timer = window.setTimeout(place, reduced ? 0 : 650);
        }
      },
      { threshold: 0.25 }
    );
    io.observe(layer);

    const ro = new ResizeObserver(() => {
      if (!started) return;
      const prevW = W;
      measure();
      if (W !== prevW) x = Math.max(0, Math.min(W - w, x));
      if (y > floor()) y = floor();
      draw();
      wake();
    });
    ro.observe(layer);

    // ---- dragging ----
    let offX = 0, offY = 0;
    let samples: { x: number; y: number; t: number }[] = [];
    const toLayer = (e: PointerEvent) => {
      const r = layer.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onDown = (e: PointerEvent) => {
      dragging = true;
      const p = toLayer(e);
      offX = p.x - x;
      offY = p.y - y;
      samples = [{ x: p.x, y: p.y, t: performance.now() }];
      item.setPointerCapture(e.pointerId);
      item.classList.add("is-grabbed");
      wake();
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const p = toLayer(e);
      x = Math.max(-w * 0.3, Math.min(W - w * 0.7, p.x - offX));
      y = Math.max(-h * 2, Math.min(floor(), p.y - offY));
      const t = performance.now();
      samples.push({ x: p.x, y: p.y, t });
      while (samples.length > 2 && t - samples[0].t > 90) samples.shift();
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      item.classList.remove("is-grabbed");
      try { item.releasePointerCapture(e.pointerId); } catch { /* already released */ }
      const a = samples[0];
      const b = samples[samples.length - 1];
      const dt = (b.t - a.t) / 1000;
      if (dt > 0.001) {
        vx = Math.max(-2600, Math.min(2600, (b.x - a.x) / dt));
        vy = Math.max(-2600, Math.min(2600, (b.y - a.y) / dt));
        vr = vx * 0.12;
      }
      wake();
    };
    item.addEventListener("pointerdown", onDown);
    item.addEventListener("pointermove", onMove);
    item.addEventListener("pointerup", onUp);
    item.addEventListener("pointercancel", onUp);

    return () => {
      io.disconnect();
      ro.disconnect();
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
      item.removeEventListener("pointerdown", onDown);
      item.removeEventListener("pointermove", onMove);
      item.removeEventListener("pointerup", onUp);
      item.removeEventListener("pointercancel", onUp);
    };
  }, []);

  return (
    <div className="drop-layer" ref={layerRef} aria-hidden="true">
      <div className="drop-item" ref={itemRef} data-cursor="hover" style={{ visibility: "hidden" }}>
        <span className="drop-top">Invoice paid · ABC-0001</span>
        <span className="drop-main">Closed<br />Won</span>
        <span className="drop-foot"><i />Drag me</span>
      </div>
    </div>
  );
}
