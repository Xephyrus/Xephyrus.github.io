import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";

/*
 * ---------------------------------------------------------------------------
 * GitHub Pages 部署配置
 * ---------------------------------------------------------------------------
 * 本仓库是「用户站点」：仓库名必须是 `<username>.github.io`，站点直接被
 * 发布在 https://xephyrus.github.io/ 根路径下，所以 `base` 必须是 "/"。
 *
 * 如果以后改成「项目站点」（https://<username>.github.io/<repo>/），只需在
 * 构建时提供环境变量，不要改代码：
 *
 *   SITE_URL=https://xephyrus.github.io BASE_PATH=/<repo> pnpm build
 *
 * 页面内的链接由 src/lib/site.ts 的 withBase() / absoluteUrl() 统一生成，
 * 因此 BASE_PATH 变化后 HTML、RSS、sitemap、JSON-LD、favicon 都会跟着变。
 * ---------------------------------------------------------------------------
 */

const SITE_URL = (process.env.SITE_URL?.trim() || "https://xephyrus.github.io")
  .replace(/\/+$/, "");
const rawBase = (process.env.BASE_PATH ?? "/").trim() || "/";
const BASE =
  rawBase === "/" ? "/" : `/${rawBase.replace(/^\/+|\/+$/g, "")}/`;

export default defineConfig({
  site: SITE_URL,
  base: BASE,

  // GitHub Pages 只提供静态文件：不要接任何 adapter，所有路由在构建时预渲染。
  output: "static",

  // 生成 /blog/index.html 这样的目录结构，GitHub Pages 可直接以 /blog/ 访问。
  build: {
    format: "directory",
  },

  compressHTML: true,
  integrations: [mdx()],
  markdown: {
    shikiConfig: {
      themes: {
        light: "vitesse-light",
        dark: "vitesse-dark",
      },
      defaultColor: false,
    },
  },
});
