import { useEffect, useRef } from "react";
import { CALENDLY_LINK } from "@/lib/siteConfig";

/**
 * Stretchy name tag on an elastic rope.
 *
 * The card's attach point (x, y, measured from the anchor) is a free 2D body.
 * The rope is a spring that only pulls when stretched past its rest length, so it
 * swings like a pendulum, stretches and boings when pulled, and goes slack (the
 * rope sags) when the card is lifted. The card itself tilts on a second spring
 * so it flops and wobbles on the end of the rope.
 *
 * Two variants:
 *  - "footer": hangs in the footer. A quick tap (no real drag) opens the booking link.
 *  - "peek": lives on every page, tucked behind the nav bar with just a corner showing.
 *    Click the corner and it drops out on its rope, ready to be dragged and swung.
 *    The "Book a call" pill on the card opens the booking link; the x button or
 *    Escape tucks it back behind the nav.
 */
const ROPE = 130; // rest length, px
const G = 1800; // gravity, px/s^2
const K = 190; // rope stiffness
const C_RAD = 2.5; // damping along a stretched rope
const AIR = 0.4; // air drag while the rope is taut, per second
const AIR_SLACK = 1.5; // extra drag while the rope is slack, so it doesn't fly away
const CEIL = 40; // the card bumps against the anchor housing here
const CEIL_BOUNCE = 0.5;
const MAX_PULL = ROPE * 2.7; // furthest you can drag it
const KA = 110; // card tilt spring
const CA = 7; // card tilt damping
const REST_Y = ROPE + G / K; // where it hangs at rest (rope stretches a little under weight)

export function HangingBadge({ variant = "footer" }: { variant?: "footer" | "peek" }) {
  const peek = variant === "peek";
  const zoneRef = useRef<HTMLDivElement>(null);
  const slideRef = useRef<HTMLDivElement>(null);
  const pivotRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<SVGPathElement>(null);
  const weaveRef = useRef<SVGPathElement>(null);
  const hitRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    const zone = zoneRef.current;
    const slide = slideRef.current;
    const pivot = pivotRef.current;
    const tilt = tiltRef.current;
    const base = baseRef.current;
    const weave = weaveRef.current;
    const hit = hitRef.current;
    if (!zone || !slide || !pivot || !tilt || !base || !weave || !hit) return;
    const card = tilt.querySelector<HTMLElement>(".hang-card")!;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let x = 0, y = REST_Y, vx = 0, vy = 0; // attach point
    let a = 0, av = 0; // card tilt (rad) and its speed
    let bias = 0; // extra tilt while dragging (jelly lean)
    let dragging = false;
    let visible = false;
    let raf = 0;
    let last = 0;
    let nudged = false;

    const phiOf = () => -Math.atan2(x, Math.max(y, 24));

    const paint = () => {
      pivot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      tilt.style.transform = `rotate(${a}rad)`;
      card.style.setProperty("--a", a.toFixed(4)); // slides the reflection across the metal
      const len = Math.hypot(x, y);
      // slack rope sags, stretched rope draws straight and thins out
      const sag = len < ROPE ? (ROPE - len) * 0.95 : 0;
      const d = `M0 0 Q ${(x / 2).toFixed(1)} ${(y / 2 + sag).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
      base.setAttribute("d", d);
      weave.setAttribute("d", d);
      hit.setAttribute("d", d);
      const w = len > ROPE ? Math.max(3, 9 * Math.pow(ROPE / len, 1.1)) : 9; // steel cable, thins as it stretches
      base.setAttribute("stroke-width", w.toFixed(1));
      weave.setAttribute("stroke-width", Math.max(1.5, w - 3.5).toFixed(1));
    };

    const step = (dt: number) => {
      const n = 4;
      const h = dt / n;
      for (let i = 0; i < n; i++) {
        if (!dragging) {
          let ax = 0;
          let ay = G;
          const len = Math.hypot(x, y) || 0.0001;
          let drag = AIR_SLACK;
          if (len > ROPE) {
            drag = AIR;
            const nx = x / len;
            const ny = y / len;
            const vr = vx * nx + vy * ny;
            const f = -(K * (len - ROPE) + C_RAD * vr);
            ax += f * nx;
            ay += f * ny;
          }
          ax -= drag * vx;
          ay -= drag * vy;
          vx += ax * h;
          vy += ay * h;
          x += vx * h;
          y += vy * h;
          if (y < CEIL) { y = CEIL; vy = Math.abs(vy) * CEIL_BOUNCE; }
        }
        const aa = -KA * (a - (phiOf() + bias)) - CA * av;
        av += aa * h;
        a += av * h;
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
      last = now;
      step(dt);
      paint();
      const calm =
        !dragging &&
        Math.abs(vx) < 0.4 && Math.abs(vy) < 0.4 &&
        Math.abs(x) < 0.4 && Math.abs(y - REST_Y) < 0.6 &&
        Math.abs(av) < 0.02 && Math.abs(a - phiOf()) < 0.004;
      if (calm) {
        x = 0; y = REST_Y; vx = vy = 0; a = 0; av = 0;
        paint();
        raf = 0;
        return;
      }
      raf = visible || dragging ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (reduced || raf) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    // ---- peek variant: tucked behind the nav until clicked ----
    const PEEK_SHOW = 54; // px of the card left showing under the nav
    let open = !peek;
    let downOnCta = false;
    const measure = () => {
      slide.style.setProperty("--hide", `${Math.round(REST_Y + 6 + card.offsetHeight - PEEK_SHOW)}px`);
    };
    const labelFor = (isOpen: boolean) =>
      isOpen
        ? "Always Been Closing name tag. Drag it to swing it. Press Escape to tuck it away."
        : "Always Been Closing name tag, tucked behind the menu. Press to pull it out and play with it.";
    const setOpen = (next: boolean) => {
      open = next;
      slide.classList.toggle("is-open", next);
      zone.closest(".peek-layer")?.classList.toggle("is-open", next);
      card.setAttribute("aria-expanded", String(next));
      card.setAttribute("aria-label", labelFor(next));
      if (next) {
        visible = true;
        vx = vy = 0; a = 0; av = 0;
        if (reduced) { x = 0; y = REST_Y; paint(); }
        else { x = 28; y = ROPE * 0.35; wake(); } // starts lifted and slack, so it drops and boings
      } else {
        dragging = false; visible = false; bias = 0;
        card.classList.remove("is-grabbed");
        x = 0; y = REST_Y; vx = vy = 0; a = 0; av = 0;
        paint();
      }
    };
    let ro: ResizeObserver | undefined;
    const onEsc = (e: KeyboardEvent) => { if (e.key === "Escape" && open && peek) { setOpen(false); document.querySelector<HTMLElement>(".peek-pill")?.focus({ preventScroll: true }); } };
    const closeBtn = tilt.querySelector<HTMLButtonElement>(".hang-close");
    const onClose = () => { if (!open) return; setOpen(false); };
    // Phones: the card is still swinging when you tap the x, and a moving target often never
    // gets a click. So the x acts on the touch itself (pointerdown). Keyboard still uses click.
    const onClosePointer = (e: PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    };
    const onPeekOpen = () => { if (!open) setOpen(true); };
    if (peek) {
      measure();
      ro = new ResizeObserver(measure);
      ro.observe(card);
      window.addEventListener("keydown", onEsc);
      window.addEventListener("peek:open", onPeekOpen);
      closeBtn?.addEventListener("pointerdown", onClosePointer);
      closeBtn?.addEventListener("click", onClose);
      card.setAttribute("aria-expanded", "false");
      card.setAttribute("aria-label", labelFor(false));
    }

    // ---- pointer handling (card and rope share it) ----
    let offX = 0, offY = 0;
    let startX = 0, startY = 0, startT = 0, moved = 0;
    let samples: { x: number; y: number; t: number }[] = [];

    const anchor = () => {
      const r = zone.getBoundingClientRect();
      return { x: r.left, y: r.top };
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== undefined && e.button > 0) return;
      const target = e.target as Element;
      if (peek) {
        if (target.closest?.(".hang-close")) return; // the x button handles itself
        if (!open) { e.preventDefault(); setOpen(true); return; } // first click pulls it out
      }
      downOnCta = !!target.closest?.(".hang-cta");
      const an = anchor();
      dragging = true;
      moved = 0;
      startX = e.clientX; startY = e.clientY; startT = performance.now();
      // keep the grab point under the finger (grabbing the rope grabs the card end)
      const onRope = (e.currentTarget as Element) === hit;
      offX = onRope ? 0 : e.clientX - an.x - x;
      offY = onRope ? 0 : e.clientY - an.y - y;
      samples = [{ x: e.clientX, y: e.clientY, t: startT }];
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
      card.classList.add("is-grabbed");
      vx = vy = 0;
      wake();
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      moved = Math.max(moved, Math.hypot(e.clientX - startX, e.clientY - startY));
      const an = anchor();
      let nx = e.clientX - an.x - offX;
      let ny = e.clientY - an.y - offY;
      const len = Math.hypot(nx, ny);
      if (len > MAX_PULL) { nx *= MAX_PULL / len; ny *= MAX_PULL / len; } // the rope can only stretch so far
      x = nx; y = ny;
      const t = performance.now();
      samples.push({ x: e.clientX, y: e.clientY, t });
      while (samples.length > 2 && t - samples[0].t > 90) samples.shift();
      // lean into the direction of travel
      const s0 = samples[0];
      const dt = (t - s0.t) / 1000;
      bias = dt > 0.001 ? Math.max(-0.6, Math.min(0.6, -((e.clientX - s0.x) / dt) * 0.0006)) : 0;
      if (reduced) paint();
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      bias = 0;
      card.classList.remove("is-grabbed");
      try { (e.currentTarget as Element).releasePointerCapture(e.pointerId); } catch { /* released */ }
      const s0 = samples[0];
      const s1 = samples[samples.length - 1];
      const dt = (s1.t - s0.t) / 1000;
      if (dt > 0.001) {
        vx = Math.max(-2800, Math.min(2800, (s1.x - s0.x) / dt));
        vy = Math.max(-2800, Math.min(2800, (s1.y - s0.y) / dt));
        av = Math.max(-14, Math.min(14, vx * -0.004));
      }
      const wasTap = moved < 6 && performance.now() - startT < 400;
      if (wasTap) {
        if (peek) {
          if (downOnCta) window.open(CALENDLY_LINK, "_blank", "noopener,noreferrer");
        } else {
          x = 0; y = REST_Y; vx = vy = 0;
          window.open(CALENDLY_LINK, "_blank", "noopener,noreferrer");
        }
      }
      if (reduced) { x = 0; y = REST_Y; a = 0; paint(); }
      wake();
    };
    const onEnter = () => {
      if (dragging || reduced || !open) return;
      vx += (x >= 0 ? 1 : -1) * 90;
      wake();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (peek && !open) { setOpen(true); return; }
        window.open(CALENDLY_LINK, "_blank", "noopener,noreferrer");
      }
    };

    const targets: Element[] = [card, hit];
    targets.forEach((el) => {
      el.addEventListener("pointerdown", onDown as EventListener);
      el.addEventListener("pointermove", onMove as EventListener);
      el.addEventListener("pointerup", onUp as EventListener);
      el.addEventListener("pointercancel", onUp as EventListener);
    });
    card.addEventListener("pointerenter", onEnter);
    card.addEventListener("keydown", onKey);

    paint();

    // The footer already has its own name tag, so the peeking one steps aside down there
    let suppressIo: IntersectionObserver | undefined;
    if (peek) {
      const layer = zone.closest<HTMLElement>(".peek-layer");
      const footerTag = document.querySelector<HTMLElement>(".site-footer .hang-zone:not(.hang-zone--peek)")
        ?? document.querySelector<HTMLElement>(".site-footer");
      if (layer && footerTag) {
        suppressIo = new IntersectionObserver(([entry]) => {
          const hide = entry.isIntersecting;
          layer.classList.toggle("is-suppressed", hide);
          if (hide && open) setOpen(false);
        }, { threshold: 0 });
        suppressIo.observe(footerTag);
      }
    }

    // Drop it in with a bounce the first time it scrolls into view
    const io = peek ? undefined : new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          if (!nudged && !reduced) {
            nudged = true;
            y = ROPE * 0.35; // start lifted and slack, then it drops and boings
            x = 28;
          }
          wake();
        }
      },
      { threshold: 0.05 }
    );
    io?.observe(card);

    return () => {
      io?.disconnect();
      ro?.disconnect();
      window.removeEventListener("keydown", onEsc);
      window.removeEventListener("peek:open", onPeekOpen);
      closeBtn?.removeEventListener("pointerdown", onClosePointer);
      closeBtn?.removeEventListener("click", onClose);
      suppressIo?.disconnect();
      cancelAnimationFrame(raf);
      targets.forEach((el) => {
        el.removeEventListener("pointerdown", onDown as EventListener);
        el.removeEventListener("pointermove", onMove as EventListener);
        el.removeEventListener("pointerup", onUp as EventListener);
        el.removeEventListener("pointercancel", onUp as EventListener);
      });
      card.removeEventListener("pointerenter", onEnter);
      card.removeEventListener("keydown", onKey);
    };
  }, [peek]);

  const zoneEl = (
    <div className={`hang-zone${peek ? " hang-zone--peek" : ""}`} ref={zoneRef}>
      <div className="hang-slide" ref={slideRef}>
      <div className="hang-anchor" aria-hidden="true" />
      <svg className="hang-rope" width="1" height="1" aria-hidden="true">
        <path ref={baseRef} className="rope-base" fill="none" strokeLinecap="round" />
        <path ref={weaveRef} className="rope-weave" fill="none" strokeLinecap="butt" />
        <path ref={hitRef} className="rope-hit" fill="none" strokeLinecap="round" data-cursor="hover" />
      </svg>
      <div className="hang-pivot" ref={pivotRef}>
        <div className="hang-tilt" ref={tiltRef}>
          <div
            className="hang-card"
            role={peek ? "button" : "link"}
            tabIndex={0}
            aria-label={peek ? undefined : "Always Been Closing name tag. Pull the rope to stretch it, click to book a call"}
            data-cursor="hover"
          >
            <img className="hang-tag-img" src="/brand/tag.webp" width={587} height={970} alt="" draggable={false} />
            {peek && <button className="hang-close" type="button" aria-label="Tuck the name tag away" data-cursor="hover">×</button>}
            <span className="hang-sr">Hello, we're Always Been Closing. Outsourced closing for founder-led B2B.</span>
            <span className="hang-cta"><span className="hang-sr">Book a call</span></span>
          </div>
        </div>
      </div>
      </div>
    </div>
  );

  return peek ? (
    <div className="peek-layer">
      {zoneEl}
      <button
        type="button"
        className="peek-pill"
        aria-label="Pull out the Always Been Closing name tag"
        data-cursor="hover"
        onClick={() => window.dispatchEvent(new Event("peek:open"))}
      >
        <span className="peek-pill-arrow" aria-hidden="true">‹</span>
        <span>Pull me</span>
      </button>
    </div>
  ) : zoneEl;
}
