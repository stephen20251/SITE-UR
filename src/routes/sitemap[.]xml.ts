import { createFileRoute } from "@tanstack/react-router";
import { API_URL } from "@/lib/env";

// Plan du site pour Google (https://univreference.com/sitemap.xml), généré à chaque
// demande : pages principales + chaque actualité publiée, avec sa date de mise à jour.
const SITE = "https://univreference.com";

const PAGES: { path: string; changefreq: string; priority: string }[] = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/actualites", changefreq: "daily", priority: "0.8" },
  { path: "/online", changefreq: "weekly", priority: "0.8" },
  { path: "/actualites/archives", changefreq: "monthly", priority: "0.4" },
];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function newsEntries(): Promise<{ slug: string; updatedAt?: string; publishedAt?: string }[]> {
  try {
    const res = await Promise.race([
      fetch(`${API_URL}/news/public/sitemap`),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 4000)),
    ]);
    if (!res || !res.ok) return [];
    return (await res.json()) as { slug: string; updatedAt?: string; publishedAt?: string }[];
  } catch {
    return [];
  }
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const today = new Date().toISOString().slice(0, 10);
        const news = await newsEntries();
        const urls = [
          ...PAGES.map((p) => `  <url><loc>${SITE}${p.path}</loc><lastmod>${today}</lastmod><changefreq>${p.changefreq}</changefreq><priority>${p.priority}</priority></url>`),
          ...news.map((n) => {
            const d = (n.updatedAt ?? n.publishedAt ?? today).slice(0, 10);
            return `  <url><loc>${SITE}/actualites/${esc(encodeURIComponent(n.slug))}</loc><lastmod>${d}</lastmod><changefreq>monthly</changefreq><priority>0.6</priority></url>`;
          }),
        ];
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Pages publiques de l'Université Références (site officiel) -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
        return new Response(xml, {
          headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" },
        });
      },
    },
  },
});
