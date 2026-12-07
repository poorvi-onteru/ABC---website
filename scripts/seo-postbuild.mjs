// Runs after `vite build`. Bakes per-route <title>/description/canonical/OG tags into real HTML files
// (so crawlers and link previews see them without running JavaScript), and writes sitemap.xml + robots.txt.
import fs from "node:fs";
import path from "node:path";

const cfg = JSON.parse(fs.readFileSync("shared/seo-routes.json", "utf8"));
const outDir = path.resolve("dist/public");
const template = fs.readFileSync(path.join(outDir, "index.html"), "utf8");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

for (const route of cfg.routes) {
  const url = cfg.siteUrl + (route.canonicalPath ?? route.path);
  const tags = [
    `<title>${esc(route.title)}</title>`,
    `<meta name="description" content="${esc(route.description)}">`,
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${esc(route.title)}">`,
    `<meta property="og:description" content="${esc(route.description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta name="twitter:card" content="summary">`,
  ].join("\n    ");

  const html = template
    .replace(/<title>[\s\S]*?<\/title>/, "")
    .replace(/<meta name="description"[^>]*>/, "")
    .replace("</head>", `    ${tags}\n  </head>`);

  // "/services" is served from services.html (vercel.json has cleanUrls: true)
  const file = route.path === "/" ? path.join(outDir, "index.html") : path.join(outDir, route.path + ".html");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

// Sitemap: canonical URLs only (aliases like /ai-tools point at /products, so they are left out)
const today = new Date().toISOString().slice(0, 10);
const urls = cfg.routes
  .filter((r) => !r.canonicalPath)
  .map((r) => `  <url><loc>${cfg.siteUrl}${r.path === "/" ? "/" : r.path}</loc><lastmod>${today}</lastmod></url>`)
  .join("\n");
fs.writeFileSync(
  path.join(outDir, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
);
fs.writeFileSync(path.join(outDir, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${cfg.siteUrl}/sitemap.xml\n`);
console.log(`SEO: wrote ${cfg.routes.length} route pages, sitemap.xml, robots.txt`);
