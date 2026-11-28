import type { APIRoute } from "astro";
import { SITE_DESCRIPTION, SITE_TITLE } from "../consts";
import { getAllPosts } from "../lib/posts";
import { demos } from "../data/demos";
import { absoluteUrl } from "../lib/site";

export const prerender = true;

export const GET: APIRoute = async () => {
  const posts = await getAllPosts();
  const absolute = (path: string) => absoluteUrl(path);

  const lines = [
    `# ${SITE_TITLE}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    "Xephyrus 的技术分享与效果实验室，记录前端工程实践、界面实验与学习笔记。内容以中文为主，",
    "覆盖 TypeScript、CSS、Astro、工程化与可视化。",
    "",
    "## 页面",
    "",
    `- [首页](${absolute("/")}): 站点入口、实验室、最新文章与技术栈索引`,
    `- [实验室](${absolute("/lab/")}): 8 个可交互的界面实验`,
    `- [博客归档](${absolute("/blog/")}): 全部文章，按发布时间倒序`,
    `- [标签索引](${absolute("/tags/")}): 按主题浏览文章`,
    `- [关于](${absolute("/about/")}): 作者介绍、成长轨迹与技术栈`,
    `- [站点地图](${absolute("/sitemap/")}): 页面、章节、实验、文章与标签索引`,
    "",
    "## 实验室",
    "",
    ...demos.map(
      (demo) =>
        `- [${demo.title}](${absolute(`/lab/${demo.slug}/`)}): ${demo.subtitle}（${demo.category}，${demo.year}）`,
    ),
    "",
    "## 文章",
    "",
    ...posts.map(
      (post) =>
        `- [${post.data.title}](${absolute(`/blog/${post.id}/`)}): ${post.data.description}`,
    ),
    "",
    "## 订阅与索引",
    "",
    `- [RSS](${absolute("/rss.xml")})`,
    `- [Sitemap](${absolute("/sitemap.xml")})`,
    `- [LLM 全文](${absolute("/llms-full.txt")})`,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
