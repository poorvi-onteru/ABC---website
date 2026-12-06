import { useEffect } from "react";
import { useLocation } from "wouter";
import seo from "@shared/seo-routes.json";

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

function upsert(selector: string, tag: "meta" | "link", attrs: Record<string, string>) {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (!el) {
    el = document.createElement(tag);
    document.head.appendChild(el);
  }
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
}

export default function RouteSeo() {
  const [path] = useLocation();

  useEffect(() => {
    const route = seo.routes.find((r) => r.path === path);

    if (!route) {
      upsert('meta[name="robots"]', "meta", { name: "robots", content: "noindex" });
      document.head.querySelector('link[rel="canonical"]')?.remove();
      return;
    }

    const title = path === "/" ? route.title : `${route.title} | ${seo.siteName}`;
    const url = seo.siteUrl + path;

    document.title = title;
    upsert('meta[name="description"]', "meta", { name: "description", content: route.description });
    upsert('link[rel="canonical"]', "link", { rel: "canonical", href: url });
    upsert('meta[property="og:title"]', "meta", { property: "og:title", content: title });
    upsert('meta[property="og:description"]', "meta", { property: "og:description", content: route.description });
    upsert('meta[property="og:url"]', "meta", { property: "og:url", content: url });
    document.head.querySelector('meta[name="robots"]')?.remove();

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: "virtual_page_view",
      page_path: path,
      page_location: url,
      page_title: title,
    });
  }, [path]);

  return null;
}