#!/usr/bin/env node
/**
 * GitHub Pages 构建产物体检。
 *
 * `pnpm build` 会在 astro build 之后自动运行本脚本；CI 里的
 * withastro/action 也是执行 `pnpm run build`，所以部署前一定会跑。
 *
 * 检查项：
 * 1. 静态输出必需的文件（index.html / 404.html / .nojekyll / RSS / sitemap…）
 * 2. base 路径是否正确（项目站点模式下不允许出现未加 base 的根路径链接）
 * 3. 是否残留旧域名 / 本地地址
 * 4. 发布体积是否接近 GitHub Pages 的 1 GB 上限
 */

import { existsSync } from "node:fs";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const dist = path.join(root, "dist");
const failures = [];
const warnings = [];

const rawBase = process.env.BASE_PATH ?? "/";
const expectedBase =
  rawBase === "/" ? "/" : `/${rawBase.replace(/^\/+|\/+$/g, "")}/`;
const site = (process.env.SITE_URL ?? "https://xephyrus.github.io").replace(
  /\/+$/,
  "",
);

function fail(message) {
  failures.push(message);
}

function warn(message) {
  warnings.push(message);
}

if (!existsSync(dist)) {
  fail("dist/ 不存在，请先执行 pnpm build");
} else {
  // 1. 必需文件 -------------------------------------------------------------
  const required = [
    "index.html",
    "404.html",
    ".nojekyll",
    "sitemap.xml",
    "rss.xml",
    "llms.txt",
    "llms-full.txt",
    "robots.txt",
    "favicon.ico",
    "favicon.svg",
    "fonts/fonts.css",
    "favicons/manifest.json",
    "favicons/browserconfig.xml",
  ];

  for (const file of required) {
    if (!existsSync(path.join(dist, file))) {
      fail(`缺少 dist/${file}`);
    }
  }

  if (
    existsSync(path.join(dist, ".nojekyll")) &&
    (await stat(path.join(dist, ".nojekyll"))).size !== 0
  ) {
    warn("dist/.nojekyll 不是空文件（内容不影响功能）");
  }

  // 2. 扫描文本产物 ---------------------------------------------------------
  const textExtensions = new Set([
    ".html",
    ".css",
    ".xml",
    ".txt",
    ".json",
    ".js",
  ]);
  const textFiles = [];
  let totalBytes = 0;
  let totalFiles = 0;
  const htmlFiles = [];

  async function walk(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
        continue;
      }
      totalFiles += 1;
      totalBytes += (await stat(full)).size;
      const ext = path.extname(entry.name);
      if (textExtensions.has(ext)) textFiles.push(full);
      if (ext === ".html") htmlFiles.push(full);
    }
  }
  await walk(dist);

  if (htmlFiles.length === 0) fail("dist/ 里没有任何 HTML 页面");
  if (!existsSync(path.join(dist, "_astro"))) fail("缺少 dist/_astro/ 静态资源");

  const rooted = /(?:href|src|data)="(\/[^"]*)"/g;

  for (const file of textFiles) {
    const rel = path.relative(dist, file).replaceAll("\\", "/");
    const content = await readFile(file, "utf8");

    if (content.includes("xephyrus.netlify.app")) {
      fail(`${rel} 残留旧站 Netlify 域名`);
    }
    if (content.includes("localhost")) {
      fail(`${rel} 残留 localhost 地址`);
    }

    if (expectedBase !== "/" && file.endsWith(".html")) {
      for (const match of content.matchAll(rooted)) {
        const value = match[1];
        if (value.startsWith("//") || value.startsWith(expectedBase)) continue;
        fail(`${rel} 的根路径资源未包含 base ${expectedBase}：${value}`);
      }
    }

    if (file.endsWith(".css") && expectedBase !== "/") {
      for (const match of content.matchAll(/url\(["']?(\/[^"')]+)/g)) {
        if (!match[1].startsWith(expectedBase)) {
          fail(`${rel} 的 CSS url() 未包含 base：${match[1]}`);
        }
      }
    }
  }

  // 3. 站内链接是否都能落到真实文件 ---------------------------------------
  const linkPattern = /(?:href|src)="([^"]+)"/g;
  for (const file of htmlFiles) {
    const rel = path.relative(dist, file).replaceAll("\\", "/");
    const content = await readFile(file, "utf8");

    for (const match of content.matchAll(linkPattern)) {
      const value = match[1].trim();
      if (
        !value ||
        value.startsWith("#") ||
        value.startsWith("//") ||
        /^[a-z][a-z\d+.-]*:/i.test(value)
      ) {
        continue;
      }
      if (!value.startsWith("/")) continue;
      if (expectedBase !== "/" && !value.startsWith(expectedBase)) continue;

      let pathname;
      try {
        pathname = decodeURIComponent(value.split("#")[0].split("?")[0]);
      } catch {
        continue;
      }
      if (expectedBase !== "/") {
        pathname = pathname.slice(expectedBase.length - 1);
      }

      let target = pathname.replace(/^\/+/, "");
      if (!target) target = "index.html";
      else if (pathname.endsWith("/")) target = `${target}index.html`;
      else if (!path.extname(target)) target = `${target}/index.html`;

      if (!existsSync(path.join(dist, target))) {
        fail(`${rel} 链接目标不存在：${value} → dist/${target}`);
      }
    }
  }

  // 4. canonical / sitemap 域名 --------------------------------------------
  const indexPath = path.join(dist, "index.html");
  if (existsSync(indexPath)) {
    const index = await readFile(indexPath, "utf8");
    const canonical = `${site}${expectedBase}`.replace(/\/+$/, "") + "/";
    if (!index.includes(`rel="canonical" href="${canonical}"`)) {
      fail(`index.html 的 canonical 不是 ${canonical}`);
    }
  }

  const sitemapPath = path.join(dist, "sitemap.xml");
  if (existsSync(sitemapPath)) {
    const sitemap = await readFile(sitemapPath, "utf8");
    if (!sitemap.includes(`${site}${expectedBase}`)) {
      fail(`sitemap.xml 的域名/base 不是 ${site}${expectedBase}`);
    }
  }

  // 5. 体积 ---------------------------------------------------------------
  const mb = totalBytes / (1024 * 1024);
  if (mb > 1024) {
    fail(`构建产物 ${mb.toFixed(1)} MB，超过 GitHub Pages 1 GB 限制`);
  } else if (mb > 512) {
    warn(
      `构建产物 ${mb.toFixed(1)} MB，已超过建议值 512 MB；注意 Pages 的 1 GB 上限`,
    );
  }

  console.log(
    `\n[verify-dist] ${htmlFiles.length} 个 HTML 页面 · ${totalFiles} 个文件 · ${mb.toFixed(1)} MB`,
  );
  console.log(`[verify-dist] site=${site}  base=${expectedBase}`);
  console.log(
    `[verify-dist] .nojekyll ${existsSync(path.join(dist, ".nojekyll")) ? "✓" : "✗"}`,
  );
}

for (const message of warnings) console.warn(`[verify-dist] 警告：${message}`);

if (failures.length > 0) {
  console.error("\n[verify-dist] 未通过：");
  for (const message of failures) console.error(`  ✗ ${message}`);
  process.exit(1);
}

console.log("[verify-dist] 全部检查通过 ✓\n");
