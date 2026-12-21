import { useRef, useState } from "react";

/**
 * A front page with three empty columns. Drag the client clippings from the tray
 * onto the page and they set into place. Drag one off the page, or tap it, to put
 * it back. Keyboard: Enter or Space on a clipping places or returns it.
 */
export type NewsItem = { company: string; headline: string; quote: string };

function Clip({
  item, index, placed, onDrop, onToggle,
}: {
  item: NewsItem; index: number; placed: boolean;
  onDrop: (index: number, slot: number | null) => void;
  onToggle: (index: number) => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const st = useRef({ sx: 0, sy: 0, moved: 0, down: false });

  const down = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button > 0) return;
    const el = ref.current!;
    el.setPointerCapture(e.pointerId);
    st.current = { sx: e.clientX, sy: e.clientY, moved: 0, down: true };
    el.style.transition = "none";
    el.classList.add("is-dragging");
  };
  const move = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!st.current.down) return;
    const dx = e.clientX - st.current.sx, dy = e.clientY - st.current.sy;
    st.current.moved = Math.max(st.current.moved, Math.hypot(dx, dy));
    ref.current!.style.transform = `translate(${dx}px, ${dy}px) rotate(${Math.max(-8, Math.min(8, dx * 0.03))}deg)`;
  };
  const up = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!st.current.down) return;
    st.current.down = false;
    const el = ref.current!;
    el.classList.remove("is-dragging");
    try { el.releasePointerCapture(e.pointerId); } catch { /* already released */ }

    if (st.current.moved < 6) { el.style.transform = ""; onToggle(index); return; }

    let hit: number | null = null;
    document.querySelectorAll<HTMLElement>("[data-news-slot]").forEach((s) => {
      const r = s.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) hit = Number(s.dataset.newsSlot);
    });
    if (hit !== null) { onDrop(index, hit); return; }
    if (placed) { onDrop(index, null); return; } // dragged off the page: back to the tray
    el.style.transition = "transform .4s cubic-bezier(.3, 1.4, .5, 1)"; // missed: spring back
    el.style.transform = "";
  };
  const key = (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onToggle(index); } };

  return (
    <button
      ref={ref}
      type="button"
      className={`clip ${placed ? "clip--placed" : "clip--tray"}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
      data-cursor="hover"
      aria-label={`${placed ? "Remove" : "Place"} clipping from ${item.company}`}
    >
      {placed ? (
        <>
          <span className="clip-kicker">{item.headline}</span>
          <span className="clip-quote">“{item.quote}”</span>
          <span className="clip-by">{item.company}</span>
        </>
      ) : (
        <>
          <span className="clip-kicker">{item.company}</span>
          <span className="clip-tag">{item.headline}</span>
        </>
      )}
    </button>
  );
}

export function NewspaperFront({ items }: { items: NewsItem[] }) {
  const [slots, setSlots] = useState<(number | null)[]>([null, null, null]);
  const used = new Set(slots.filter((s): s is number => s !== null));
  const tray = items.map((_, i) => i).filter((i) => !used.has(i)).slice(0, 3);
  const count = used.size;

  const drop = (i: number, slot: number | null) =>
    setSlots((prev) => {
      const next = prev.map((s) => (s === i ? null : s));
      if (slot !== null && next[slot] === null) next[slot] = i;
      return next;
    });
  const toggle = (i: number) =>
    setSlots((prev) => {
      if (prev.includes(i)) return prev.map((s) => (s === i ? null : s));
      const free = prev.indexOf(null);
      if (free === -1) return prev;
      const next = [...prev];
      next[free] = i;
      return next;
    });

  return (
    <div className="news-wrap" data-fx="off">
      <article className="news-paper" aria-label="Newspaper front page">
        <header className="news-mast">
          <span className="news-rule">Vol. 1</span>
          <h3>The Daily Close</h3>
          <span className="news-rule">Outsourced sales edition</span>
        </header>
        <div className="news-head">
          <p className="news-big">Local founder stops losing deals to slow follow-up</p>
          <p className="news-sub">Pipelines now have an owner, a next step and a number. Here is what the founders say.</p>
        </div>
        <div className="news-cols">
          {slots.map((s, i) => (
            <div key={i} className={`news-slot ${s !== null ? "is-filled" : ""}`} data-news-slot={i}>
              {s !== null ? (
                <Clip item={items[s]} index={s} placed onDrop={drop} onToggle={toggle} />
              ) : (
                <div className="news-empty" aria-hidden="true"><i /><i /><i /><i /><span>Drop a clipping here</span></div>
              )}
            </div>
          ))}
        </div>
      </article>

      <div className="news-tray">
        <span className="news-count">{count === 3 ? "Front page complete." : `${count} of 3 clippings on the front page. Drag one onto the page.`}</span>
        <div className="news-clips">
          {tray.map((i) => (
            <Clip key={i} item={items[i]} index={i} placed={false} onDrop={drop} onToggle={toggle} />
          ))}
        </div>
      </div>
    </div>
  );
}
