import { useEffect, useRef, useState } from "react";

/** Big metallic number that counts up the first time it scrolls into view. */
export function HeroNumeral({ value, suffix = "", label }: { value: number; suffix?: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || value <= 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(value);
      return;
    }
    let raf = 0;
    let started = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || started) return;
        started = true;
        const t0 = performance.now();
        const dur = 2200;
        const tick = (now: number) => {
          const p = Math.min(1, (now - t0) / dur);
          const eased = 1 - Math.pow(1 - p, 4); // ease-out quart
          setN(Math.round(value * eased));
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value]);

  if (value <= 0) return null;

  return (
    <div className="hero-numeral" ref={ref} data-fx="off">
      <div className="numeral-figure" aria-label={`${value}${suffix} ${label}`}>
        <span className="numeral-digits" aria-hidden="true">{n}</span>
        <span className="numeral-suffix" aria-hidden="true">{suffix}</span>
      </div>
      <span className="numeral-label">{label}</span>
    </div>
  );
}
