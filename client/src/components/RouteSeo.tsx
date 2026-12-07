import { useEffect } from "react";
import { useLocation } from "wouter";
import seo from "@shared/seo-routes.json";

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

type SeoRoute = { path: string; canonicalPath?: string };

function upsert(selector: string, tag: "meta" | "link", attrs: Record<string, string>) {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (!el) {
    el = document.createElement(tag);
    document.head.appendChild(el);
  }
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
}

/**
 * Adds canonical + Open Graph tags and sends a GTM page-view event on every route change.
 * Titles and descriptions are set by usePageMeta in Home.tsx (same text as shared/seo-routes.json).
 * Renders nothing and never touches layout or scroll.
 */
export default function RouteSeo() {
  const [path] = useLocation();

  useEffect(() => {
    const route = (seo.routes as SeoRoute[]).find((r) => r.path === path);

    if (!route) {
      upsert('meta[name="robots"]', "meta", { name: "robots", content: "noindex" });
      document.head.querySelector('link[rel="canonical"]')?.remove();
      return;
    }

    document.head.querySelector('meta[name="robots"]')?.remove();
    const url = seo.siteUrl + (route.canonicalPath ?? route.path);
    const title = document.title;
    const description = document.head.querySelector('meta[name="description"]')?.getAttribute("content") ?? "";

    upsert('link[rel="canonical"]', "link", { rel: "canonical", href: url });
    upsert('meta[property="og:type"]', "meta", { property: "og:type", content: "website" });
    upsert('meta[property="og:title"]', "meta", { property: "og:title", content: title });
    upsert('meta[property="og:description"]', "meta", { property: "og:description", content: description });
    upsert('meta[property="og:url"]', "meta", { property: "og:url", content: url });

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: "virtual_page_view",
      page_path: path,
      page_location: seo.siteUrl + path,
      page_title: title,
    });
  }, [path]);

  return null;
}
