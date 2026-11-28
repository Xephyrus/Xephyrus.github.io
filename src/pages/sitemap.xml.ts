import type { APIRoute } from "astro";
import { getAllPosts, getAllTags } from "../lib/posts";
import { demos } from "../data/demos";
import { absoluteUrl } from "../lib/site";

export const prerender = true;

const escapeXml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

export const GET: APIRoute = async () => {
  const posts = await getAllPosts();
  const tags = await getAllTags();
  const latest = posts[0]?.data.updatedDate ?? posts[0]?.data.pubDate;

  type Entry = {
    loc: string;
    lastmod?: string;
    changefreq: "daily" | "weekly" | "monthly" | "yearly";
    priority: string;
  };

  const entries: Entry[] = [
    {
      loc: absoluteUrl("/"),
      lastmod: latest ? isoDate(latest) : undefined,
      changefreq: "daily",
      priority: "1.0",
    },
    {
      loc: absoluteUrl("/blog/"),
      lastmod: latest ? isoDate(latest) : undefined,
      changefreq: "weekly",
      priority: "0.9",
    },
    {
      loc: absoluteUrl("/lab/"),
      lastmod: latest ? isoDate(latest) : undefined,
      changefreq: "monthly",
      priority: "0.9",
    },
    {
      loc: absoluteUrl("/about/"),
      lastmod: latest ? isoDate(latest) : undefined,
      changefreq: "monthly",
      priority: "0.7",
    },
    {
      loc: absoluteUrl("/tags/"),
      lastmod: latest ? isoDate(latest) : undefined,
      changefreq: "weekly",
      priority: "0.6",
    },
    {
      loc: absoluteUrl("/sitemap/"),
      lastmod: latest ? isoDate(latest) : undefined,
      changefreq: "monthly",
      priority: "0.3",
    },
  ];

  for (const post of posts) {
    entries.push({
      loc: absoluteUrl(`/blog/${post.id}/`),
      lastmod: isoDate(post.data.updatedDate ?? post.data.pubDate),
      changefreq: "monthly",
      priority: "0.8",
    });
  }

  for (const demo of demos) {
    entries.push({
      loc: absoluteUrl(`/lab/${demo.slug}/`),
      lastmod: latest ? isoDate(latest) : undefined,
      changefreq: "yearly",
      priority: "0.7",
    });
  }

  for (const [tag] of tags) {
    entries.push({
      loc: absoluteUrl(`/tags/${encodeURIComponent(tag)}/`),
      lastmod: latest ? isoDate(latest) : undefined,
      changefreq: "monthly",
      priority: "0.5",
    });
  }

  const urls = entries
    .map(
      (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>${
      entry.lastmod ? `\n    <lastmod>${entry.lastmod}</lastmod>` : ""
    }
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`,
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
