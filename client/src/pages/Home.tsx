import { useTheme } from "@/contexts/ThemeContext";
import { useLocation } from "wouter";
import { CustomCursor } from "@/components/CustomCursor";
import { useScrollEffects } from "@/hooks/useScrollEffects";
import { HangingBadge } from "@/components/HangingBadge";
import { HeroHeading } from "@/components/HeroHeading";
import { HeroNumeral } from "@/components/CountUp";
import { FooterWordmark } from "@/components/FooterWordmark";
import { ProofCollage, type CollageCard } from "@/components/ProofCollage";
import { HERO_STAT } from "@/lib/siteConfig";
import { NewspaperFront } from "@/components/play/NewspaperFront";
import { useHeadlineHover } from "@/hooks/useHeadlineHover";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useStackedPages } from "@/hooks/useStackedPages";

gsap.registerPlugin(ScrollTrigger);

type ProductKey = "prospecting" | "outreach";
type Notice = { tone: "success" | "error" | "neutral"; text: string } | null;

const CALENDLY_LINK = "https://calendly.com/alwaysbeenclosing1";
const CONTACT_EMAIL = "deals@alwaysbeenclosing.com";

const PRODUCT_COPY: Record<ProductKey, { label: string; title: string; body: string }> = {
  prospecting: {
    label: "Scout Engine",
    title: "Up to 100 verified prospects matching your ICP.",
    body: "Tell us who you're selling to. We email you a verified CSV or Excel file within 24 to 48 hours.",
  },
  outreach: {
    label: "Custom Pipeline",
    title: "Full-cycle sales motion & follow-up discipline.",
    body: "No scraped lists or guessed emails. Real execution from sales floors we've actually run.",
  },
};

function isProductsPath(path: string) {
  return path === "/products" || path === "/ai-tools";
}

function usePageMeta(path: string) {
  useEffect(() => {
    const meta = document.querySelector('meta[name="description"]') ?? document.createElement("meta");
    meta.setAttribute("name", "description");

    if (LEGAL_PAGES[path]) {
      document.title = `${LEGAL_PAGES[path].title} | Always Been Closing`;
      meta.setAttribute("content", `${LEGAL_PAGES[path].title} for Always Been Closing.`);
    } else if (path.includes("services")) {
      document.title = "Services: Outsourced Closing & Fractional Sales Leadership | Always Been Closing";
      meta.setAttribute(
        "content",
        "Two ways Always Been Closing runs sales for you: outsourced closing that owns your pipeline end to end, and fractional sales leadership that runs your sales team without a full-time hire."
      );
    } else if (path.includes("about")) {
      document.title = "About | Always Been Closing, Built by Vedanth Shetty";
      meta.setAttribute(
        "content",
        "Always Been Closing was built from real sales floors: a nightclub cold-calling team, a design agency's pipeline, and a frozen-food distributor's inbound leads. Meet the founder."
      );
    } else if (path.includes("products") || path.includes("ai-tools")) {
      document.title = "ABC Scout Engine: AI-Powered Lead Generation | Always Been Closing";
      meta.setAttribute(
        "content",
        "Self-serve AI lead generation from Always Been Closing. ABC Scout Engine finds up to 100 verified prospects matching your ICP, per batch."
      );
    } else if (path.includes("contact")) {
      document.title = "Contact | Book a Call With Always Been Closing";
      meta.setAttribute(
        "content",
        "Book a 20-minute call with Always Been Closing to talk about outsourced closing, fractional sales leadership, or our AI prospecting tools."
      );
    } else {
      document.title = "Always Been Closing | Outsourced Sales & Fractional Sales Leadership";
      meta.setAttribute(
        "content",
        "Always Been Closing runs the sales motion for founder-led B2B companies through outsourced closing, fractional sales leadership, and AI-powered prospecting. Built from real sales floors, not theory."
      );
    }

    if (!meta.parentElement) document.head.appendChild(meta);
  }, [path]);
}

function scrollToSection(id: string) {
  requestAnimationFrame(() => {
    const el = document.getElementById(id);
    if (!el) return;
    // Stacked pages stick, so a page reports where it is stuck, not where it lives in the
    // document. Measure it un-stuck for a moment to get its real position.
    const prev = el.style.position;
    el.style.position = "relative";
    const top = el.getBoundingClientRect().top + window.scrollY;
    el.style.position = prev;
    const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    window.scrollTo({ top: Math.max(0, top - margin), behavior: "smooth" });
  });
}

function BrandMark() {
  return (
    <img className="abc-stamp" src="/brand/abc-stamp-navy-transparent.png" alt="Always Been Closing ABC stamp" />
  );
}

// Button label that rolls up to a second copy of itself on hover (styled in index.css)
function RollLabel({ children }: { children: string }) {
  return (
    <span className="roll">
      <span className="roll-in" data-label={children}>{children}</span>
    </span>
  );
}

const LOGOS = [
  { name: "Zodiak Lounge", src: "/logos/zodiak.png", dark: true },
  { name: "TWT", src: "/logos/twt.png" },
  { name: "Amitpreneur", src: "/logos/amitpreneur.png" },
  { name: "Padmavathi Marketing", src: "/logos/padmavathi.png" },
  { name: "Mellow Designs", src: "/logos/mellow.png" },
  { name: "Joules Health", src: "/logos/joules.png" },
];

// Cards for the proof collage: three real reviews interleaved with client logos
function buildCollageCards(): CollageCard[] {
  const l = (name: string): CollageCard => {
    const logo = LOGOS.find((x) => x.name === name)!;
    return { kind: "logo", company: logo.name, logo: logo.src, dark: logo.dark };
  };
  return LOGOS.map((x) => l(x.name));
}

function Ticker() {
  // Repeated 4x so the loop stays seamless even on very wide screens
  const items = [...LOGOS, ...LOGOS, ...LOGOS, ...LOGOS];
  const marqueeRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const marquee = marqueeRef.current;
    const track = trackRef.current;
    if (!marquee || !track) return;

    // The CSS animation, controlled so its speed can change smoothly
    const anim = track.getAnimations()[0];
    if (!anim) return; // e.g. reduced motion is on

    const NORMAL = 1;
    const SLOW = 0.2; // 20% speed on hover. Raise for faster, lower for slower.
    let target = NORMAL;
    let raf = 0;

    const step = () => {
      const diff = target - anim.playbackRate;
      if (Math.abs(diff) < 0.005) {
        anim.playbackRate = target;
        raf = 0;
        return;
      }
      anim.playbackRate += diff * 0.08; // easing amount
      raf = requestAnimationFrame(step);
    };

    const setTarget = (value: number) => {
      target = value;
      if (!raf) raf = requestAnimationFrame(step);
    };

    const onEnter = () => setTarget(SLOW);
    const onLeave = () => setTarget(NORMAL);

    marquee.addEventListener("pointerenter", onEnter);
    marquee.addEventListener("pointerleave", onLeave);
    return () => {
      marquee.removeEventListener("pointerenter", onEnter);
      marquee.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="logo-marquee" ref={marqueeRef} aria-label="Brands we have worked with">
      <div className="logo-track" ref={trackRef}>
        {items.map((logo, index) => (
          <div className={`logo-card ${logo.dark ? "logo-card--dark" : ""}`} key={`${logo.name}-${index}`}>
            <img
              src={logo.src}
              alt={logo.name}
              loading="lazy"
              onError={(e) => {
                e.currentTarget.style.display = "none";
                e.currentTarget.nextElementSibling?.removeAttribute("hidden");
              }}
            />
            <span className="logo-fallback" hidden>{logo.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function NavLogo() {
  // The nav is silver chrome in both themes, so it always uses the light-background logo video
  const mode = "light";
  const reduced = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  return (
    <video
      key={mode}
      className="nav-logo"
      src={`/brand/abc-logo-${mode}.mp4`}
      poster={`/brand/abc-logo-${mode}-poster.png`}
      autoPlay={!reduced}
      loop
      muted
      playsInline
      preload="auto"
      role="img"
      aria-label="Always Been Closing ABC stamp"
    />
  );
}

function SiteHeader() {
  const [location, setLocation] = useLocation();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  const go = (target: string) => {
    setMenuOpen(false);

    // Products lives on its own route (the other sections are hidden there)
    if (target === "#products") {
      if (isProductsPath(location)) window.scrollTo({ top: 0, behavior: "smooth" });
      else setLocation("/products");
      return;
    }

    if (target.startsWith("#")) {
      const id = target.slice(1);
      if (location !== "/") {
        // Wait for the home sections to show again and for layout to be re-measured
        setLocation("/");
        window.setTimeout(() => scrollToSection(id), 300);
      } else {
        scrollToSection(id);
      }
      return;
    }

    setLocation(target);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <header className="site-header">
      <div className="nav-shell chrome-nav">
        <button className="wordmark flex items-center gap-2 bg-transparent cursor-pointer" onClick={() => go("/")} aria-label="Go to home">
          <NavLogo />
          <span>Always Been Closing</span>
        </button>

        <nav className={`main-nav ${menuOpen ? "is-open" : ""}`} aria-label="Main navigation">
          <button className="cursor-pointer uppercase text-xs font-semibold tracking-wider" onClick={() => go("#services")}><RollLabel>Services</RollLabel></button>
          <button className="cursor-pointer uppercase text-xs font-semibold tracking-wider" onClick={() => go("#about")}><RollLabel>About</RollLabel></button>
          <button className="cursor-pointer uppercase text-xs font-semibold tracking-wider" onClick={() => go("#products")}><RollLabel>Products</RollLabel></button>
          <button className="cursor-pointer uppercase text-xs font-semibold tracking-wider" onClick={() => go("#proof")}><RollLabel>Proof</RollLabel></button>
          <button className="cursor-pointer uppercase text-xs font-semibold tracking-wider" onClick={() => go("#contact")}><RollLabel>Contact</RollLabel></button>
        </nav>

        <div className="nav-actions flex items-center gap-4 ml-auto">
          <button className="theme-toggle cursor-pointer flex items-center gap-2 text-xs uppercase font-semibold" onClick={toggleTheme} aria-label="Toggle theme">
            <span className="theme-dot w-2 h-2 rounded-full border border-current inline-block" />
            <RollLabel>{theme === "light" ? "Dark" : "Light"}</RollLabel>
          </button>

          <a className="header-cta chrome-cta bg-navy text-white px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-1 shadow hover:opacity-90 transition-all" href={CALENDLY_LINK} target="_blank" rel="noopener noreferrer">
            <RollLabel>Book a call</RollLabel> <span>↗</span>
          </a>

          <button className="menu-toggle md:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu" aria-expanded={menuOpen}>
            <span className="block w-6 h-0.5 bg-current my-1" />
            <span className="block w-6 h-0.5 bg-current my-1" />
          </button>
        </div>
      </div>
    </header>
  );
}

function Notice({ notice }: { notice: Notice }) {
  if (!notice) return null;
  return <div className={`notice notice-${notice.tone}`} role={notice.tone === "error" ? "alert" : "status"}>{notice.text}</div>;
}

function ProductWorkbench() {
  const [product, setProduct] = useState<ProductKey>("prospecting");
  const [industry, setIndustry] = useState("");
  const [companySize, setCompanySize] = useState("");
  const [title, setTitle] = useState("");
  const [geography, setGeography] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "checkout">("idle");
  const [notice, setNotice] = useState<Notice>(null);
  const [batchId, setBatchId] = useState("");
  const timeoutRef = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timeoutRef.current), []);

  const active = PRODUCT_COPY[product];
  const isValid = Boolean(industry && companySize && title && geography);

  const reset = (next: ProductKey) => {
    setProduct(next);
    setStatus("idle");
    setNotice(null);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setNotice(null);
    if (!isValid) {
      setNotice({ tone: "error", text: "Complete all ICP filter fields to continue." });
      return;
    }
    setStatus("loading");
    timeoutRef.current = window.setTimeout(() => {
      setBatchId(`SCOUT-${Math.floor(1000 + Math.random() * 8999)}`);
      setStatus("ready");
      setNotice({ tone: "success", text: "Your ABC Scout Engine batch is configured. Checkout unlocks the verified prospect CSV export." });
    }, 1500);
  };

  const loadRazorpay = () =>
    new Promise<boolean>((resolve) => {
      if ((window as any).Razorpay) return resolve(true);
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const beginCheckout = async () => {
    setStatus("checkout");
    setNotice(null);

    try {
      const loaded = await loadRazorpay();
      if (!loaded) throw new Error("Razorpay failed to load");

      const res = await fetch("/api/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ industry, companySize, title, geography }),
      });
      if (!res.ok) throw new Error("Order creation failed");
      const order = await res.json();

      const rzp = new (window as any).Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: "Always Been Closing",
        description: "ABC Scout Engine: 1 batch (up to 100 verified leads)",
        theme: { color: "#1D44B8" },
        handler: async (response: any) => {
          try {
            const verify = await fetch("/api/razorpay/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(response),
            });
            const result = await verify.json();
            setStatus("ready");
            setNotice(
              result.verified
                ? {
                    tone: "success",
                    text: "Payment received. Your verified prospect file will be emailed within 24 to 48 hours.",
                  }
                : { tone: "error", text: "Payment could not be verified. Please contact us." }
            );
          } catch {
            setStatus("ready");
            setNotice({ tone: "error", text: "Could not confirm your payment. Please contact us." });
          }
        },
        modal: { ondismiss: () => setStatus("ready") },
      });

      rzp.on("payment.failed", () => {
        setStatus("ready");
        setNotice({ tone: "error", text: "Payment failed. Please try again." });
      });

      rzp.open();
    } catch (err) {
      console.error(err);
      setStatus("ready");
      setNotice({ tone: "error", text: "Could not start checkout. Please try again." });
    }
  };

  const download = () => {
    const header = "company,contact,role,email,location,fit";
    const rows =
      "Padmavati Marketing,General Manager,GM,contact@padmavati.example,Bangalore,High\n" +
      "Mellow Designs,Founder,Founder,founder@mellow.example,Remote,High";
    const blob = new Blob([`${header}\n${rows}\n`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `abc-scout-${batchId || "sample"}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="workbench" data-aos="zoom-in" data-aos-delay="150">
      <div className="workbench-lock" aria-hidden="true" inert>
      <div className="workbench-topline">
        <div>
          <span className="eyebrow">ABC Scout Engine / AI Prospecting</span>
          <h3>Tell us who you're selling to.<br /><em>We'll email you the list.</em></h3>
        </div>
        <div className="account-state">
          <span className="account-indicator online" />
          <span>Pay per batch, no account needed</span>
        </div>
      </div>

      <div className="product-tabs" role="tablist" aria-label="Products">
        {(Object.keys(PRODUCT_COPY) as ProductKey[]).map((key) => (
          <button key={key} role="tab" aria-selected={product === key} className={product === key ? "active" : ""} onClick={() => reset(key)}>
            <span>{PRODUCT_COPY[key].label}</span>
            <strong>{key === "prospecting" ? "ABC Scout Engine" : "Custom Pipeline"}</strong>
          </button>
        ))}
      </div>

      <div className="workbench-grid">
        <div className="product-intro">
          <span className="product-index">{active.label}</span>
          <h4><span key={product}>{active.title}</span></h4>
          <p>{active.body}</p>
          <div className="processing-note"><span className="status-line" />Delivery: within 24 to 48 hours via CSV/Excel.</div>
        </div>
        <form className="product-form" onSubmit={submit}>
          {product === "prospecting" ? (
            <>
              <label>Target Industry<input value={industry} onChange={(event) => setIndustry(event.target.value)} placeholder="e.g. B2B SaaS, Distribution" /></label>
              <label>Company Size<select value={companySize} onChange={(event) => setCompanySize(event.target.value)}><option value="">Choose range</option><option>1-20 people</option><option>21-100 people</option><option>101-500 people</option></select></label>
              <label>Job Title<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Founder, VP of Sales" /></label>
              <label>Target Location<input value={geography} onChange={(event) => setGeography(event.target.value)} placeholder="e.g. India, US, Remote" /></label>
              <div className="form-footer">
                <span>Flat fee: $89 per batch (up to 100 verified leads)</span>
                <button className="primary-button" type="submit" disabled={status === "loading" || status === "checkout"}>
                  <RollLabel>
                    {status === "loading" ? "Compiling..." : status === "checkout" ? "Opening checkout..." : "Get Your First Batch"}
                  </RollLabel>
                </button>
              </div>
            </>
          ) : (
            <div className="form-footer">
              <span>Custom engagements are scoped on a call.</span>
              <a className="primary-button" href={CALENDLY_LINK} target="_blank" rel="noopener noreferrer">
                <RollLabel>Book a call</RollLabel> <span>↗</span>
              </a>
            </div>
          )}
        </form>
      </div>

      <Notice notice={notice} />
      {status === "loading" && <div className="skeleton-result" aria-label="Loading batch preview"><span /><span /><span /></div>}
      {status === "ready" && (
        <div className="batch-result">
          <div>
            <span className="eyebrow">Batch {batchId}</span>
            <strong>100 verified prospects configured</strong>
            <p>File compilation is queued for 24 to 48 hour delivery. Paid export unlocks direct CSV download.</p>
          </div>
          <div className="result-actions">
            <button className="secondary-button" onClick={download}><RollLabel>Download sample CSV</RollLabel></button>
            <button className="primary-button" onClick={beginCheckout}><RollLabel>Proceed to checkout ($89)</RollLabel></button>
          </div>
        </div>
      )}
      </div>
      <div className="workbench-soon" role="status"><span>Prospective Products Coming Soon!</span></div>
    </div>
  );
}

function WaitlistForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setStatus("error");
      setMessage("Enter a valid email address.");
      return;
    }
    setStatus("loading");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: value }),
      });
      if (!res.ok) throw new Error("Request failed");
      setStatus("done");
      setMessage("You're on the list. We'll email you when our prospective products launch.");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("Could not join the waitlist. Please try again.");
    }
  };

  return (
    <form className="waitlist" onSubmit={submit} noValidate>
      <h3>Join the waitlist</h3>
      <p>Get an email the day our prospective products open.</p>
      <div className="waitlist-row">
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@company.com"
          aria-label="Email address"
          autoComplete="email"
          required
        />
        <button className="primary-button" type="submit" disabled={status === "loading"}>
          <RollLabel>{status === "loading" ? "Joining..." : "Join waitlist"}</RollLabel>
        </button>
      </div>
      {message && (
        <div className={`notice ${status === "done" ? "notice-success" : "notice-error"}`} role={status === "error" ? "alert" : "status"}>
          {message}
        </div>
      )}
    </form>
  );
}

const REVIEWS = [
  {
    company: "Padmavati Marketing",
    headline: "Consistent Process",
    quote:
      "Their support brought more consistency to our sales process and helped us turn more of our enquiries into business.",
    author: "General Manager, Padmavati Marketing",
  },
  {
    company: "Mellow Designs",
    headline: "Organised Pipeline",
    quote:
      "Having someone take responsibility for the pipeline from the first call to the final conversation made our sales process much more organised.",
    author: "Founder, Mellow Designs",
  },
  {
    company: "Monday Morning Media",
    headline: "Proactive Outbound",
    quote:
      "It gave us a more consistent way to reach potential clients, start conversations, and create opportunities we wouldn't necessarily have found through inbound enquiries alone.",
    author: "Founder, Monday Morning Media",
  },
];

const CHAPTERS = [
  { label: "Zodiak" },
  { label: "Mellow Designs" },
  { label: "NueFind" },
  { label: "Padmavati" },
];

const PRINCIPLES = [
  {
    n: "01",
    title: "Own the pipeline",
    body: "Every opportunity has an owner.",
    detail: "Every conversation has a next step, and every qualified opportunity has someone responsible for it.",
  },
  {
    n: "02",
    title: "Follow up on everything",
    body: "No lead goes quiet on our watch.",
    detail: "Deals are lost to slow follow-up. We make sure that doesn't happen to yours.",
  },
  {
    n: "03",
    title: "Close what's closeable",
    body: "Then report it in numbers.",
    detail: "We report on every engagement in numbers you can check, not in frameworks.",
  },
];

function Principle({ n, title, body, detail }: (typeof PRINCIPLES)[number]) {
  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    el.style.setProperty("--mx", `${x}px`);
    el.style.setProperty("--my", `${y}px`);
    el.style.setProperty("--rx", `${(y / r.height - 0.5) * -8}deg`);
    el.style.setProperty("--ry", `${(x / r.width - 0.5) * 8}deg`);
  };
  const onLeave = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };
  return (
    <div className="principle">
      <article className="principle-card" tabIndex={0} onPointerMove={onMove} onPointerLeave={onLeave}>
        <h3>{title}</h3>
        <p>{body}</p>
        <p className="principle-detail">{detail}</p>
      </article>
    </div>
  );
}

function useAboutMotion(rootRef: React.RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const story = root.querySelector<HTMLElement>(".story");
    const mm = gsap.matchMedia();

    // Reduced motion: show all chapters as a normal stacked list
    mm.add(
      "(prefers-reduced-motion: reduce)",
      () => {
        story?.classList.add("is-static");
        return () => story?.classList.remove("is-static");
      },
      root
    );

    mm.add(
      "(prefers-reduced-motion: no-preference)",
      () => {
        const countEl = root.querySelector<HTMLElement>("[data-count]");
        const meter = root.querySelector<HTMLElement>(".target-meter");

        if (story) {
          const chapters = gsap.utils.toArray<HTMLElement>(".chapter", story);
          const dots = gsap.utils.toArray<HTMLElement>(".story-dot", story);
          const rail = story.querySelector<HTMLElement>(".story-rail-fill");
          const fill = story.querySelector<HTMLElement>(".meter-fill");
          const n = chapters.length;
          const counter = { v: 0 };

          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: story,
              start: "top top",
              end: `+=${n * 90}%`,
              pin: true,
              scrub: 0.6,
              anticipatePin: 1,
              invalidateOnRefresh: true,
            },
          });

          // Chapter 1: the 400 to 700 counter and the bar that overshoots the target
          if (countEl) countEl.textContent = "0";
          tl.to(
            counter,
            {
              v: 700,
              duration: 1.2,
              onUpdate: () => {
                if (countEl) countEl.textContent = String(Math.round(counter.v));
                meter?.classList.toggle("is-past", counter.v >= 400);
              },
            },
            0
          );
          if (fill) tl.fromTo(fill, { scaleX: 0 }, { scaleX: 1, duration: 1.2 }, 0);

          // Chapters cross-fade as you scroll; dots light up as progress
          chapters.forEach((ch, i) => {
            if (i > 0) tl.fromTo(ch, { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.5 }, i * 2);
            if (i < n - 1) tl.to(ch, { autoAlpha: 0, y: -60, duration: 0.5 }, i * 2 + 1.5);
            if (dots[i]) tl.fromTo(dots[i], { opacity: 0.3, scale: 1 }, { opacity: 1, scale: 1.4, duration: 0.3 }, i * 2);
          });
          tl.to({}, { duration: 1 }, (n - 1) * 2 + 0.5); // hold on the last chapter
          if (rail) tl.fromTo(rail, { scaleY: 0 }, { scaleY: 1, duration: tl.duration() }, 0);
        }

        // Principle cards rise in one after another
        const cards = gsap.utils.toArray<HTMLElement>(".principle", root);
        if (cards.length) {
          gsap.fromTo(
            cards,
            { y: 50, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.7,
              ease: "power2.out",
              stagger: 0.12,
              scrollTrigger: { trigger: ".principles", start: "top 85%", toggleActions: "play none none reverse" },
            }
          );
        }

        requestAnimationFrame(() => ScrollTrigger.refresh());

        return () => {
          if (countEl) countEl.textContent = "700";
          meter?.classList.remove("is-past");
        };
      },
      root
    );

    return () => mm.revert();
  }, [rootRef]);
}

function AboutSection() {
  const root = useRef<HTMLElement>(null);
  useAboutMotion(root);

  return (
    <section className="about-section stack-panel" id="about" ref={root}>
      <p className="about-statement" data-reveal>
        We didn't learn sales from a book. Always Been Closing was built by Vedanth Shetty out of actual sales
        floors, from nightclubs in Manipal to design agency pipelines and frozen-food distributors.
      </p>

      {/* Pinned scroll story */}
      <div className="story">
        <div className="story-inner">
          <div className="story-track" aria-hidden="true">
            <div className="story-rail"><span className="story-rail-fill" /></div>
            <ol className="story-dots">
              {CHAPTERS.map((c) => (
                <li key={c.label}><i className="story-dot" /><span>{c.label}</span></li>
              ))}
            </ol>
          </div>

          <div className="story-chapters">
            <article className="chapter">
              <span className="chapter-kicker">Zodiak, Manipal</span>
              <h3>A nightclub, a cold-calling script, and a team built from scratch.</h3>
              <div className="target-meter">
                <div className="meter-track">
                  <span className="meter-fill" />
                  <span className="meter-target"><em>Target 400</em></span>
                </div>
                <div className="meter-count">
                  <b data-count>700</b>
                  <span>event attendees <strong className="meter-beat">(target beaten)</strong></span>
                </div>
              </div>
            </article>

            <article className="chapter">
              <span className="chapter-kicker">Mellow Designs</span>
              <h3>Seven months as Senior Sales Executive.</h3>
              <p>
                Building and running the sales team at a branding and creative agency, reporting straight to the
                owner, and turning inbound ad enquiries into closed business. Generated ₹40 Lakh+ in revenue.
              </p>
            </article>

            <article className="chapter">
              <span className="chapter-kicker">NueFind</span>
              <h3>The same training approach, passed on to interns.</h3>
              <p>What worked on a nightclub floor and in an agency pipeline became something a team could be taught.</p>
            </article>

            <article className="chapter">
              <span className="chapter-kicker">Today</span>
              <h3>Live agency engagements, like Padmavati Marketing.</h3>
              <p>Own the pipeline. Follow up on everything. Close what's closeable.</p>
            </article>
          </div>
        </div>
      </div>

      {/* Interactive principle cards */}
      <div className="principles">
        {PRINCIPLES.map((p) => (
          <Principle key={p.n} {...p} />
        ))}
      </div>

      <p className="about-mission" data-reveal>
        We don't sell frameworks. We run your pipeline, or we run your sales team, and we report on both in
        numbers you can check.
      </p>
    </section>
  );
}

const LEGAL = {
  entity: "NueFind Ventures Private Limited",
  cin: "U47912KA2026PTC216402",
  domain: "alwaysbeenclosing.com",
  address:
    "4th Floor, D. No. 127/2, Nisargasamruddhi Building, 3rd Main, 3rd Cross, Malleshpalya, New Thippasandra Post, Bengaluru, Karnataka 560075, India",
  // Used for support, privacy and grievance mail. Change any of these if you have separate addresses.
  supportEmail: CONTACT_EMAIL,
  privacyEmail: CONTACT_EMAIL,
  grievanceEmail: CONTACT_EMAIL,
  phone: "", // add a number and it appears on the Contact and Grievance pages
  gst: "", // add the GST number and it appears in the footer
  effective: "13 November 2026",
};

type LegalBlock = { h?: string; p?: string[]; ul?: string[] };
type LegalDoc = { title: string; effective?: boolean; blocks: LegalBlock[] };

const phoneText = LEGAL.phone ? ` Phone: ${LEGAL.phone}` : "";

const LEGAL_PAGES: Record<string, LegalDoc> = {
  "/privacy-policy": {
    title: "Privacy Policy",
    effective: true,
    blocks: [
      {
        p: [
          `Always Been Closing ("ABC", "we", "us") is operated by **${LEGAL.entity}** (CIN: ${LEGAL.cin}), ${LEGAL.address}. This policy explains what ${LEGAL.domain} collects, why, how long we keep it, and your rights under India's Digital Personal Data Protection Act, 2023 ("DPDP Act") and the IT Act, 2000 and its rules.`,
        ],
      },
      {
        h: "What we collect",
        ul: [
          "Contact and enquiry details submitted through our forms (name, email, company, phone, message)",
          "The email address you submit to join the prospective products waitlist",
          "Booking details when you schedule a call through Calendly (name, email, chosen time)",
          "Payment details when you pay for ABC Scout Engine, processed directly by Razorpay. We never see or store your card, UPI, or bank details ourselves",
          "The targeting criteria (ICP filters, target-customer details) you submit when ordering an ABC Scout Engine batch",
          "Standard technical data (IP address, browser type, pages visited) via cookies. See the Cookie Policy",
        ],
      },
      {
        h: "Why we collect it",
        ul: [
          "To respond to enquiries and book calls",
          "To deliver what you've paid for (for example, emailing your ABC Scout Engine CSV)",
          "To process payment through Razorpay",
          "To send service-related communication",
          "To improve the website",
        ],
        p: [
          "We do not sell your personal data. (Separately: ABC Scout Engine delivers third-party lead data to clients. See the Lead-Data Sourcing Statement for how that data is sourced.)",
        ],
      },
      {
        h: "How long we keep it",
        ul: [
          "Enquiry and booking data: as long as needed to respond, plus a short records-retention window",
          "Client and contract data: for the engagement's duration and as required under Indian tax and company law (typically 8 years)",
          "Payment data: held by Razorpay under its own retention policy. We retain only the transaction reference",
        ],
      },
      {
        h: "Your rights",
        p: [
          `Under the DPDP Act, you can ask what personal data we hold about you, ask us to correct or erase it (subject to legal retention requirements), withdraw consent, and raise a grievance. See the Grievance Officer page for details. To exercise any of these, email ${LEGAL.privacyEmail}.`,
        ],
      },
      {
        h: "Third parties we share data with",
        p: [
          "Razorpay (payments), Calendly (scheduling), and no analytics tool currently. We don't share your data with anyone else except where the law requires it.",
        ],
      },
      { h: "Changes", p: ["We'll update this page if our practices change, and update the effective date above."] },
    ],
  },

  "/terms": {
    title: "Terms & Conditions",
    blocks: [
      {
        p: [
          `These Terms govern use of ${LEGAL.domain} and any service or product bought from Always Been Closing ("ABC"), operated by **${LEGAL.entity}** (CIN: ${LEGAL.cin}), ${LEGAL.address}. Using this website, or engaging our services, means you agree to these Terms.`,
        ],
      },
      {
        h: "Services",
        p: [
          'ABC provides Outsourced Sales Closing and Fractional Sales Leadership on a quote basis, each governed by a separate signed Statement of Work ("SOW") or Master Service Agreement ("MSA"). These Terms apply alongside, and never override, a signed SOW or MSA.',
        ],
      },
      {
        h: "ABC Scout Engine (self-serve product)",
        ul: [
          "You submit your target-customer filters and pay the listed batch price via Razorpay.",
          "We deliver up to 100 verified leads as a CSV or Excel file to your email within 24 to 48 hours of payment (see the Delivery Policy).",
          "We take reasonable steps to verify the data but can't guarantee every lead is current, reachable, or converts to a sale (see the Disclaimer).",
        ],
      },
      { h: "Payment", p: ["All payments are processed securely through Razorpay. We never store your card or bank details."] },
      {
        h: "Intellectual property",
        p: [
          "Website content, and any playbooks, SOPs, or methodology built for a client engagement, stay ABC's property unless a signed SOW or MSA says otherwise.",
        ],
      },
      {
        h: "Limitation of liability",
        p: [
          "Outcomes from our services depend on factors outside our control: your market, product, pricing, and team. We don't guarantee specific revenue, conversion, or hiring results. Our liability on any claim is capped at the fees paid for the specific service or product the claim relates to.",
        ],
      },
      {
        h: "Governing law",
        p: ["These Terms are governed by the laws of India. Disputes are subject to the exclusive jurisdiction of the courts of Bengaluru, Karnataka."],
      },
      { h: "Changes", p: ["We may update these Terms. Using the website after a change means you accept it."] },
    ],
  },

  "/refund-policy": {
    title: "Refund & Cancellation Policy",
    blocks: [
      {
        h: "ABC Scout Engine (one-time batch purchase)",
        ul: [
          "**Before delivery:** cancel within 24 hours of payment for a full refund, as long as sourcing hasn't started.",
          `**After delivery:** each batch is a custom, data-based deliverable, so we don't refund once the CSV is sent, except where it's materially defective (fewer verified leads than paid for, or data that doesn't match your submitted filters). Report this within 7 days of delivery to ${LEGAL.supportEmail} and we'll re-run the batch or refund the affected portion.`,
          "Approved refunds are returned to the original payment method via Razorpay within 5 to 7 business days.",
        ],
      },
      {
        h: "Outsourced Closing & Fractional Sales Leadership (retainer services)",
        ul: [
          "These run on the minimum 3-month term set in the signed SOW.",
          "Cancelling after the minimum term requires 30 days' written notice, per the SOW.",
          "Retainer fees already paid for the current month aren't refunded. No further retainer is billed once the notice period ends.",
        ],
      },
      {
        h: "How to request",
        p: [`Email ${LEGAL.supportEmail} with your order or invoice reference. We'll confirm receipt within 48 hours.`],
      },
    ],
  },

  "/delivery-policy": {
    title: "Delivery Policy",
    blocks: [
      {
        p: ["ABC Scout Engine is a digital deliverable, not a physical product. There's no shipping involved."],
        ul: [
          "Once payment is confirmed via Razorpay, our team sources and verifies your batch of up to 100 leads against the filters you submitted.",
          "The completed CSV or Excel file is emailed to the address on your order **within 24 to 48 hours**.",
          `Haven't received it within 48 hours? Contact ${LEGAL.supportEmail} and we'll check the status or escalate it.`,
        ],
      },
      {
        p: [
          "Outsourced Closing and Fractional Sales Leadership are ongoing services delivered per the schedule in your signed SOW. They are not a one-time delivery, so this policy doesn't apply to them.",
        ],
      },
    ],
  },

  "/grievance-officer": {
    title: "Grievance Officer",
    blocks: [
      {
        p: [
          `In accordance with the IT Act, 2000 and the Consumer Protection (E-Commerce) Rules, 2020, the Grievance Officer for Always Been Closing (operated by ${LEGAL.entity}) is:`,
        ],
        ul: [
          "**Name:** Vedanth Shetty",
          "**Designation:** Founder",
          `**Email:** ${LEGAL.grievanceEmail}`,
          ...(LEGAL.phone ? [`**Phone:** ${LEGAL.phone}`] : []),
          `**Address:** ${LEGAL.address}`,
        ],
      },
      { p: ["Complaints are acknowledged within 48 hours and resolved within one month of receipt."] },
    ],
  },

  "/cookie-policy": {
    title: "Cookie Policy",
    blocks: [
      {
        p: [`${LEGAL.domain} uses cookies to:`],
        ul: [
          "Keep the website working properly (essential and session cookies)",
          "Understand how visitors use the site (none currently, only essential cookies plus what Calendly and Razorpay set)",
          "Support the Calendly booking widget and Razorpay checkout, which set their own cookies under their own policies",
        ],
      },
      {
        h: "For visitors from the EU/EEA",
        p: [
          "Our use of cookies is also subject to the GDPR for EU/EEA visitors. You can withdraw consent for non-essential cookies at any time via the banner or your browser settings.",
        ],
      },
    ],
  },

  "/disclaimer": {
    title: "Disclaimer",
    blocks: [
      {
        ul: [
          "**No guaranteed results.** Outsourced Closing and Fractional Sales Leadership involve sales execution and advisory work. Outcomes depend on your market, product, pricing, and team. We don't guarantee any specific revenue, close rate, or hiring result.",
          "**Lead-data accuracy.** ABC Scout Engine sources and verifies lead data using third-party tools and publicly available information. We take reasonable steps to verify each lead but can't guarantee every contact stays current, reachable, or accurate after delivery. Data changes over time.",
          "**Not professional advice.** Nothing on this website is legal, financial, or tax advice.",
        ],
      },
    ],
  },

  "/lead-data-sourcing": {
    title: "Lead-Data Sourcing Statement",
    blocks: [
      {
        ul: [
          "**What we source.** Business contact information (name, business email, phone, job title, company) from publicly available sources and licensed third-party data and enrichment tools. Not from hacking, scraping private accounts, or buying stolen data.",
          "**What buyers agree to.** Clients buying an ABC Scout Engine batch agree to use the data only for legitimate business outreach, to honor opt-out and unsubscribe requests from the people in it, and not to resell the raw list.",
          `**Opt-out for people in the data.** Anyone on a delivered list can ask to be removed from future batches by emailing ${LEGAL.privacyEmail}. We maintain a suppression list.`,
        ],
      },
    ],
  },
};

const LEGAL_LINKS: { path: string; label: string }[] = [
  { path: "/privacy-policy", label: "Privacy Policy" },
  { path: "/terms", label: "Terms & Conditions" },
  { path: "/refund-policy", label: "Refund & Cancellation" },
  { path: "/delivery-policy", label: "Delivery Policy" },
  { path: "/cookie-policy", label: "Cookie Policy" },
  { path: "/disclaimer", label: "Disclaimer" },
  { path: "/lead-data-sourcing", label: "Lead-Data Sourcing" },
  { path: "/grievance-officer", label: "Grievance Officer" },
];

// **bold** markers in the copy above become <strong>
const rich = (text: string) =>
  text.split("**").map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part));

function LegalDocument({ doc }: { doc: LegalDoc }) {
  return (
    <article className="legal">
      <h1>{doc.title}</h1>
      {doc.effective && <p className="legal-date">Effective date: {LEGAL.effective}.</p>}
      {doc.blocks.map((block, i) => (
        <div key={i}>
          {block.h && <h2>{block.h}</h2>}
          {block.p?.map((text, j) => <p key={j}>{rich(text)}</p>)}
          {block.ul && <ul>{block.ul.map((text, j) => <li key={j}>{rich(text)}</li>)}</ul>}
        </div>
      ))}
    </article>
  );
}

function CookieBanner({ onManage }: { onManage: () => void }) {
  const [visible, setVisible] = useState(() => {
    try {
      return localStorage.getItem("abc-cookie-consent") !== "accepted";
    } catch {
      return true;
    }
  });
  if (!visible) return null;

  const accept = () => {
    try {
      localStorage.setItem("abc-cookie-consent", "accepted");
    } catch {
      /* storage blocked: the banner just hides for this visit */
    }
    setVisible(false);
  };

  return (
    <div className="cookie-banner" role="dialog" aria-label="Cookie notice">
      <p>We use cookies to run this site and understand how it's used. By continuing, you agree to our Cookie Policy.</p>
      <div className="cookie-actions">
        <button className="primary-button" onClick={accept}><RollLabel>Accept</RollLabel></button>
        <button className="secondary-button" onClick={onManage}><RollLabel>Manage preferences</RollLabel></button>
      </div>
    </div>
  );
}

function Home() {
  const [location, setLocation] = useLocation();
  const { theme } = useTheme();
  const path = location || "/";
  usePageMeta(path);
  const legal = LEGAL_PAGES[path];
  useStackedPages(!legal);

  // Dim the home background artwork as the visitor scrolls past the first screen.
  // Runs at most once per frame, and writes only when the value actually changes
  // (setting a custom property on .site-shell restyles the whole page, so it must be rare).
  useEffect(() => {
    const shell = document.querySelector<HTMLElement>(".site-shell");
    let last = -1;
    let raf = 0;
    const apply = () => {
      raf = 0;
      const t = Math.min(1, window.scrollY / (window.innerHeight * 0.7));
      const v = Math.round(t * 0.7 * 50) / 50; // 0.02 steps
      if (v === last) return;
      last = v;
      shell?.style.setProperty("--art-dim", v.toFixed(2));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(apply); };
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, [path]);

  // Triggers animations continuously when scrolling up and down
  useScrollEffects();

  // Letters in every headline react to the cursor (and keep reacting while you scroll)
  useHeadlineHover();

  // Button hover effect: remember which side the cursor entered and left from,
  // so the fill wipes in and out in that direction (styles live in index.css)
  useEffect(() => {
    const selector =
      ".primary-button, .header-cta, .secondary-button, .arrow-link, .footer-up, .theme-toggle, .main-nav button, .footer-theme button, .product-tabs button";

    const track = (e: PointerEvent) => {
      const btn = (e.target as HTMLElement).closest?.(selector) as HTMLElement | null;
      if (!btn) return;
      // Ignore moves between the button's own children
      if (e.relatedTarget instanceof Node && btn.contains(e.relatedTarget)) return;
      const r = btn.getBoundingClientRect();
      btn.style.setProperty("--ox", `${e.clientX - r.left}px`);
      btn.style.setProperty("--oy", `${e.clientY - r.top}px`);
    };

    document.addEventListener("pointerover", track);
    document.addEventListener("pointerout", track);
    return () => {
      document.removeEventListener("pointerover", track);
      document.removeEventListener("pointerout", track);
    };
  }, []);

  const isProductsPage = isProductsPath(path);

  // Route change: re-measure the page, then scroll.
  // Switching to/from /products shows and hides whole sections, so every cached
  // scroll position (the pinned About story, the scroll-reveal animations) is stale
  // until it is refreshed. That stale state is what left the Products page blank.
  useEffect(() => {
    const section =
      path === "/services" ? "services"
      : path === "/about" ? "about"
      : path === "/contact" ? "contact"
      : "top";

    const raf = requestAnimationFrame(() => {
      window.dispatchEvent(new Event("resize"));
      ScrollTrigger.refresh();

      if (isProductsPage || section === "top") window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      else scrollToSection(section);
    });

    return () => cancelAnimationFrame(raf);
  }, [path, isProductsPage]);

  const year = useMemo(() => new Date().getFullYear(), []);
  const collageCards = useMemo(buildCollageCards, []);
  const footerRef = useRef<HTMLElement>(null);

  return (
    <div className={`site-shell ${theme === "dark" ? "is-dark" : "is-light"} ${isProductsPage ? "is-products-page" : ""} ${legal ? "" : "has-art"}`}>
      <CustomCursor />
      <SiteHeader />
      <HangingBadge variant="peek" />

      <main className={legal ? undefined : "is-stacked"}>
        {legal ? <LegalDocument doc={legal} /> : (<>
        {/* HERO SECTION: one message, one action, one proof point */}
        <section className="hero stack-panel" id="top">
          <div className="hero-main" data-aos="reveal-up">
            <HeroHeading />
          </div>
          <div className="hero-side" data-aos="reveal-up" data-aos-delay="200">
            <p className="hero-lede">Always Been Closing runs the sales motion for founder-led B2B companies by closing deals, running pipelines, and leading sales teams, so you don't have to hire, manage, or guess.</p>
          </div>
          <div className="hero-foot">
            <HeroNumeral value={HERO_STAT.value} suffix={HERO_STAT.suffix} label={HERO_STAT.label} />
            <span className="hero-status"><i /> Accepting calls</span>
          </div>
        </section>

        <div className="ticker-wrap" data-aos="reveal-up">
          <Ticker />
        </div>

        {/* SERVICES SECTION */}
        <section className="services-section stack-panel" id="services">
          <div data-aos="reveal-up">
            <div className="section-intro"><h2>We run two kinds of <em>engagements.</em></h2><p>Both are built from sales floors we've actually run, not frameworks we read about.</p></div>
          </div>
          <div className="service-pair">
            <article className="service-block" data-aos="reveal-up" data-aos-delay="150">
              <div className="service-number">A</div>
              <div>
                <h3>Outsourced Closing</h3>
                <p>Your leads, our close. We run and own the sales process end to end, from first response to signed deal, and report straight to you.</p>
              </div>
            </article>
            <article className="service-block" data-aos="reveal-up" data-aos-delay="300">
              <div className="service-number">B</div>
              <div>
                <h3>Fractional Sales Leadership</h3>
                <p>Senior sales leadership without the full-time hire. Pipeline reviews, forecasting, and coaching for teams that already have reps but no one steering them.</p>
              </div>
            </article>
          </div>
          <div className="service-footnote how-it-works" data-aos="reveal-up">
            <span className="how-label">How it works</span>
            <ol className="how-steps">
              <li><span>Define your ICP and pricing floor in writing.</span></li>
              <li><span>We run your pipeline.</span></li>
              <li><span>You get closed, paid revenue with full reporting.</span></li>
            </ol>
          </div>
        </section>

        {/* ABOUT SECTION */}
        <AboutSection />

        {/* PRODUCTS SECTION */}
        <section className="products-section stack-panel" id="products">
          <div className="products-header" data-aos="reveal-up"><div className="products-aside">ABC Scout Engine: AI-Powered Lead Generation.<br /><span>No retainer, no contract, pay per batch ($89).</span></div></div>
          <ProductWorkbench />
          <WaitlistForm />
        </section>

        {/* PROOF SECTION (client proof collage; replaces the old review grid) */}
        <div className="stack-panel proof-stack">
        <ProofCollage cards={collageCards} />
        <p className="review-disclosure collage-disclosure">Results shown are specific to the clients named and aren't guaranteed for every engagement. Each client has consented to their testimonial being published.</p>

        <section className="extras-section" aria-label="Front page">
          <NewspaperFront items={REVIEWS} />
        </section>
        </div>

        {/* CONTACT SECTION */}
        <section className="contact-section stack-panel" id="contact">
          <div className="contact-copy" data-aos="reveal-up">
            <h2>Let's Talk <em>Pipeline.</em></h2>
            <p>Tell us what's not closing, and we'll tell you straight whether we're the right fit, with no deck, no pitch, just a real conversation.</p>
            <div className="contact-details">
              <span className="contact-email">Or email us at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></span>
              <span className="contact-email">Registered office: {LEGAL.address}{LEGAL.phone ? `. Phone: ${LEGAL.phone}` : ""}</span>
            </div>
          </div>
          <div className="contact-form" data-aos="zoom-in" data-aos-delay="200">
            <h3 className="text-xl font-bold mb-2">Stop Losing Deals to Slow Follow-Up.</h3>
            <p className="text-sm opacity-80 mb-6">Book a 20-minute call with Always Been Closing.</p>
            <a className="primary-button inline-flex w-full justify-center" href={CALENDLY_LINK} target="_blank" rel="noopener noreferrer">
              <RollLabel>Book a Call</RollLabel> <span>↗</span>
            </a>
          </div>
        </section>

        </>)}
      </main>
      <footer className="site-footer" ref={footerRef}>
        <HangingBadge />
        <div className="footer-main">
          <button className="wordmark" onClick={() => { setLocation("/"); window.scrollTo({ top: 0, behavior: "smooth" }); }}><BrandMark /><span>Always Been Closing</span></button>
          <p>
            Always Been Closing runs the sales motion for founder-led B2B companies.
            <br />
            <a className="footer-email" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </p>
          <button className="footer-up" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}><RollLabel>Back to top</RollLabel> <span>↗</span></button>
        </div>
        <FooterWordmark trackRef={footerRef} />
        <div className="footer-bottom">
          <span>© {year} Always Been Closing. All rights reserved.</span>
          <span>Operated by NueFind Ventures Private Limited (CIN: U47912KA2026PTC216402).</span>
        </div>
        <div className="footer-legal">
          <p>
            {LEGAL.entity}, CIN: {LEGAL.cin}.{LEGAL.gst ? ` GST: ${LEGAL.gst}.` : ""} Registered office: {LEGAL.address}.
          </p>
          <nav aria-label="Legal">
            {LEGAL_LINKS.map((link) => (
              <a
                key={link.path}
                href={link.path}
                onClick={(event) => {
                  event.preventDefault();
                  setLocation(link.path);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      </footer>
      <CookieBanner onManage={() => { setLocation("/cookie-policy"); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
    </div>
  );
}

export default Home;