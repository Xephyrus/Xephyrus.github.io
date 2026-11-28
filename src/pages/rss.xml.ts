import type { APIRoute } from "astro";
import rss from "@astrojs/rss";
import { getCollection } from "astro:content";
import { SITE_TITLE, SITE_DESCRIPTION } from "../consts";
import { absoluteUrl } from "../lib/site";

export const GET: APIRoute = async () => {
  const posts = await getCollection("blog");

  return rss({
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    // absoluteUrl 已包含 GitHub Pages 的 base，项目站点下也不会丢路径。
    site: absoluteUrl("/"),
    items: posts
      .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf())
      .map((post) => ({
        title: post.data.title,
        description: post.data.description,
        pubDate: post.data.pubDate,
        link: absoluteUrl(`/blog/${post.id}/`),
      })),
  });
};
