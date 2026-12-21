import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Client proof that fans in around a headline as you scroll.
 * Cards come from real client reviews and logos. To use a result screenshot or a
 * "meeting booked" reply instead, give a card an `image` (path under /public) and
 * it renders the picture in place of the text.
 */
export type CollageCard =
  | { kind: "quote"; company: string; headline: string; quote: string; image?: string }
  | { kind: "logo"; company: string; logo: string; dark?: boolean; image?: string };

// Final position (percent of the stage), tilt, and a depth value for light parallax
const SLOTS = [
  { left: 0, top: 3, rot: -5 },
  { left: 39, top: -2, rot: 3 },
  { left: 75, top: 6, rot: 5 },
  { left: 2, top: 61, rot: 4 },
  { left: 40, top: 78, rot: -3 },
  { left: 74, top: 56, rot: -4 },
];

type Mark = { x: number; y: number; r: number; n: number };

export function ProofCollage({ cards }: { cards: CollageCard[] }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const toolRef = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<Record<number, Mark>>({});
  const stampCount = useRef(0);

  // A CLOSED stamp follows the mouse over the collage. Click a card to stamp it.
  const moveTool = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const stage = stageRef.current, tool = toolRef.current;
    if (!stage || !tool) return;
    const r = stage.getBoundingClientRect();
    tool.style.transform = `translate3d(${e.clientX - r.left}px, ${e.clientY - r.top}px, 0)`;
    tool.classList.add("is-on");
    stage.classList.add("is-stamping");
  };
  const hideTool = () => {
    toolRef.current?.classList.remove("is-on", "is-down");
    stageRef.current?.classList.remove("is-stamping");
  };
  const pressTool = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const tool = toolRef.current;
    if (!tool) return;
    tool.classList.add("is-down");
    window.setTimeout(() => tool.classList.remove("is-down"), 170);
  };
  const stamp = (i: number, e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = r.width ? ((e.clientX - r.left) / r.width) * 100 : 50;
    const y = r.height ? ((e.clientY - r.top) / r.height) * 100 : 50;
    const clamp = (n: number) => Math.min(80, Math.max(20, n));
    setMarks((m) => ({ ...m, [i]: { x: clamp(x), y: clamp(y), r: -14 + Math.random() * 8, n: ++stampCount.current } }));
  };

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const mm = gsap.matchMedia();
    mm.add("(min-width: 900px)", () => {
      const els = gsap.utils.toArray<HTMLElement>(".collage-card", stage);
      const head = stage.querySelector<HTMLElement>(".collage-head");
      const sr = stage.getBoundingClientRect();
      const cx = sr.left + sr.width / 2;
      const cy = sr.top + sr.height / 2;

      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        scrollTrigger: { trigger: stage, start: "top 88%", end: "center 52%", scrub: 0.7 },
      });
      if (head) tl.from(head, { opacity: 0, scale: 0.92, y: 30, duration: 0.5 }, 0);
      els.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        // start stacked behind the headline, then fan out to the slot
        const dx = cx - (r.left + r.width / 2);
        const dy = cy - (r.top + r.height / 2);
        tl.from(
          el,
          { x: dx * 0.9, y: dy * 0.9, rotation: SLOTS[i % SLOTS.length].rot * -3, scale: 0.55, opacity: 0, duration: 1 },
          0.1 + i * 0.07
        );
        const cap = el.querySelector(".collage-caption");
        if (cap) tl.from(cap, { opacity: 0, y: 8, duration: 0.3 }, 0.9 + i * 0.05);
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <section className="collage-section" id="proof" aria-label="Client proof">
      <div className="collage-stage" ref={stageRef} onPointerMove={moveTool} onPointerLeave={hideTool} onPointerDown={pressTool}>
        <div className="collage-head">
          <h2>
            Always been <em>closing.</em>
          </h2>
          <p>Straight from the founders and teams whose pipelines we run.</p>
          <p className="collage-hint">Click a card to close it.</p>
        </div>

        {cards.map((card, i) => {
          const slot = SLOTS[i % SLOTS.length];
          return (
            <figure
              key={`${card.company}-${i}`}
              className={`collage-card collage-card--${card.kind}${card.kind === "logo" && card.dark ? " is-dark-logo" : ""}`}
              style={{ ["--l" as string]: `${slot.left}%`, ["--t" as string]: `${slot.top}%`, ["--r" as string]: `${slot.rot}deg` }}
              onClick={(e) => stamp(i, e)}
            >
              {card.image ? (
                <img className="collage-shot" src={card.image} alt={`${card.company} result`} loading="lazy" />
              ) : card.kind === "quote" ? (
                <blockquote>“{card.quote}”</blockquote>
              ) : (
                <img className="collage-logo" src={card.logo} alt={card.company} loading="lazy" />
              )}
              {marks[i] && (
                <span key={marks[i].n} className="ink-stamp" aria-hidden="true" style={{ left: `${marks[i].x}%`, top: `${marks[i].y}%`, ["--sr" as string]: `${marks[i].r}deg` }}>
                  Closed
                </span>
              )}
            </figure>
          );
        })}

        <div className="stamp-tool" ref={toolRef} aria-hidden="true">
          <div className="stamp-body">
            <span className="stamp-handle" />
            <span className="stamp-face">Closed</span>
          </div>
        </div>
      </div>
    </section>
  );
}
