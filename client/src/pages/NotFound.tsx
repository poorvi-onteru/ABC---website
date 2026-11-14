import { useEffect } from "react";
import { useLocation } from "wouter";
import "../not-found.css";

export default function NotFound() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.appendChild(robots);
    if (window.location.pathname !== "/404") window.history.replaceState({}, "", "/404");
    document.title = "Page not found | Always Been Closing";
    return () => robots.remove();
  }, []);

  return (
    <main className="not-found-page">
      <div className="not-found-inner">
        <span className="eyebrow">404 / Nothing here</span>
        <h1>Wrong<br /><em>turn.</em></h1>
        <p>The page you asked for does not exist. The useful next move is home.</p>
        <button className="primary-button" onClick={() => setLocation("/")}>Back to home <span>↗</span></button>
      </div>
    </main>
  );
}
