# Xephyrus

技术分享 + 效果实验室，基于 [Astro](https://astro.build/) 静态生成，通过 **GitHub Actions + 官方 Astro Action** 发布到 **GitHub Pages**：

**https://xephyrus.github.io/**

一边写前端工程笔记，一边把做过的界面实验搬上来：纯 CSS 图形、SVG 动画、数据可视化、移动端交互。视觉语言参考 [ArtCraft](https://getartcraft.com/) 的纸张 / HUD / 瑞士编辑排版，保留首屏科技栈卡片场与右侧标尺滚动条两个标志性效果。2026 年从旧的静态 HTML 站点迁移为 Astro 项目。

## 技术栈

- **Astro 7.5.6**（`output: "static"` 静态输出、Content Collections、MDX、Shiki 双主题）
- **pnpm 12.30.1**（`packageManager` 固定）· Node.js `>=22.23.4`（CI 使用 Node 24）
- 依赖安全：`pnpm-workspace.yaml` 的 `overrides` 锁定 `css-what` / `domutils` / `semver` 安全版本；`pnpm audit` 请走官方 registry（多数镜像不提供完整 audit）
- 手写 CSS（无 Tailwind / Bootstrap）、全量 TypeScript effect 模块；`astro.config.ts` 使用 `@types/node`
- 自托管 Archivo Display / Inter / Geist Mono / Instrument Serif（SIL OFL）
- 站点本身无前端框架运行时；旧 demo 按需加载本地 Vue 2 / ECharts，较新实验（如音乐播放器）使用原生 ESM

## 功能

- **效果实验室 `/lab/`**：9 个可交互 demo；详情页含实现要点、技术栈，以及带 SVG 箭头的 PREV / NEXT 翻页
- Markdown / MDX 博客（Content Collections），标签归档（`/tags`、`/tags/[tag]`）
- RSS、XML Sitemap + 可视化索引 `/sitemap/`
- 浅色 / 深色双主题、中文界面与日期格式
- 首屏 18 个技术栈卡片沿六条螺旋臂运行；hover 冻结全场
- 右侧 60px 标尺滚动条；页面主滚动条隐藏，内层滚动区域使用主题化细滚动条
- 自定义 404、代码块复制、黄金回旋展示
- GEO / AI 检索：`llms.txt`、`llms-full.txt`、JSON-LD、AI 爬虫 robots 规则
- 构建后体检：`.nojekyll`、404、base 路径、站内链接、1 GB 体积上限

## 本地开发

```bash
pnpm install
pnpm dev          # http://localhost:4321
pnpm build        # 生成 dist/ 并执行部署体检
pnpm preview      # 预览构建结果
pnpm check        # astro check 类型检查
pnpm audit --registry https://registry.npmjs.org
```

> `pnpm --version` 需为 `12.30.1` 或更高；`package.json` 已设置 `packageManager`，pnpm 会自动切换。
> pnpm 12.30+ 的 `overrides` / `allowBuilds` / `minimumReleaseAgeExclude` 写在 `pnpm-workspace.yaml`，不再放 `package.json` 的 `pnpm` 字段。
> 若国内镜像尚未同步最新 `@astrojs/*` 包，可用 `pnpm install --registry https://registry.npmjs.org`。

## 目录结构

```
.github/workflows/deploy.yml  # GitHub Pages 部署工作流（withastro/action@v6）
pnpm-workspace.yaml           # allowBuilds、overrides、minimumReleaseAgeExclude
scripts/
  make_favicons.py            # 从翅膀源图生成整套 favicon
  verify-dist.mjs             # 构建产物 / base / .nojekyll / 体积检查
src/
  assets/                     # 文章配图
  components/                 # Header / Footer / DemoCard / HeroSpiral…
  content/blog/               # 博客文章（.md / .mdx）
  data/demos.ts               # 实验室索引：标题、技术栈、实现要点、缩略图
  data/profile.ts             # 技能、爱好、成长轨迹
  effects/                    # 螺旋动画、标尺滚动条、reveal
  layouts/                    # BaseLayout / BlogPost / Page
  lib/site.ts                 # site / base / withBase() / absoluteUrl()
  pages/lab/                  # /lab/ 索引与 /lab/[slug]/ 详情页
  pages/                      # 首页、博客、标签、RSS、sitemap、llms.txt…
  styles/                     # tokens / base / chrome / cards / lab / 页面样式
public/
  .nojekyll                   # 关闭 GitHub Pages 的 Jekyll 处理
  audio/                      # 实验室托管音频（如音乐播放器曲目）
  favicons/                   # 浏览器 / Apple / Android / Windows 图标
  fonts/                      # 自托管字体、fonts.css、OFL 许可证
  images/                     # 黄金回旋等站点图片
  lab/
    demo-scrollbar.css        # 注入到每个 demo 的共享细滚动条
    <slug>/play/              # 每个实验的独立静态页（HTML/CSS/JS 或 ESM）
    music-player/play/modules/# 原生 ESM：音频引擎、波形、UI
    thumbs/                   # 实验室卡片缩略图（720×450 webp）
    previews/                 # 详情页大图（1280×800 webp）
    vendor/                   # 仅旧 demo 使用的本地 Vue 2 / ECharts
docs/
  design-system.md            # 设计规范
  effects.md                  # 可复用效果
```

## 写文章

在 `src/content/blog/` 新建 Markdown 文件：

```md
---
title: "标题"
pubDate: 2026-07-28
description: "一句话摘要"
author: "Xephyrus"
heroImage: "../../assets/blog.jpg"
category: "前端基础"
tags: ["astro", "博客"]
---

正文从这里开始。
```

`heroImage` 可选；封面建议 **1456×720（2:1）**，宽度 ≤1600px，JPEG 质量约 82，单张 ≤200KB。Astro 构建时会按显示尺寸生成响应式图片。

---

## 效果实验室

首页的 `LAB` 区块和 `/lab/` 是这个项目的主线之一。每个实验由三部分组成：

| 位置 | 作用 |
|---|---|
| `public/lab/<slug>/play/index.html` | 完整可运行的 demo：HTML / CSS / JS（或 ESM） |
| `src/data/demos.ts` | 标题、描述、分类、年份、技术栈、3 条实现要点、缩略图 + 大图路径 |
| `src/pages/lab/[slug].astro` | Astro 详情页：说明、懒加载截图、技术栈、SVG PREV / NEXT 翻页 |

当前实验：

| # | 实验 | 技术点 |
|---|---|---|
| 01 | 心跳 Tab 导航 | SVG polyline、clip 擦除、CSS 图标网格 |
| 02 | 浏览器市场份额 | ECharts 柱状图 + 玫瑰图、image:// 图标 |
| 03 | 卡片式下载页 | CSS 变量驱动的堆叠卡片、scale / blur |
| 04 | 移动端支付界面 | 深色卡片、磨砂玻璃、sticky 底部 Tab |
| 05 | 3D 标签云 | Fibonacci 球面、旋转矩阵、鼠标惯性 |
| 06 | 纯 CSS iPhone 摄像头 | 渐变、内阴影、伪元素 |
| 07 | 虚拟导航 & 黏性布局 | 滚动监听、sticky 分类头、IntersectionObserver 懒加载 |
| 08 | Glitch 404 | clip-path 分段、伪元素错位 |
| 09 | SoundCloud 风格播放器 | 原生 ESM、GainNode 淡入淡出、波形峰值/进度缓存、Media Session |

### 为什么详情页用截图，而不是 iframe

- **iframe 会拖慢整页**：旧 demo 带 Vue 2、ECharts、几十个 CSS 图标和图片，嵌进页面后即使不操作也持续占用内存与 CPU，移动端尤其明显。
- **详情页只加载一张图**：1280×800 的 WebP 截图，`loading="lazy"` + `decoding="async"`，滚动到附近才请求，不执行任何 demo JavaScript。
- **完整 demo 仍然能玩**：点击截图或「运行 demo」会在新窗口打开 `/lab/<slug>/play/index.html`，需要交互时才加载 demo 运行时。
- **样式隔离**：demo 的 `body`、`#app`、全局 `*` 选择器只影响它自己的页面。
- **卡片更轻**：首页和 `/lab/` 使用 720×450 缩略图，同样懒加载。
- **滚动条统一**：`public/lab/demo-scrollbar.css` 被注入到每个 demo 的 `<head>`；浅色页面用深色半透明滑块，`data-demo-theme="dark"` 的页面自动切换为浅色滑块。

### 音乐播放器（`music-player`）

较新的实验，不依赖 `vendor/`：

- 入口 `player.mjs` + `modules/`：`audio-engine` / `waveform` / `app` / `track` / `icons` / `utils`
- `<audio>` → `MediaElementSource` → `GainNode`；播放/暂停约 20–25ms `linearRamp`，避免咔哒声
- 波形三层离屏缓存；峰值与播放进度写入 `localStorage`，再次进入可跳过整轨解码
- Media Session、键盘控制（空格 / ←→ / ↑↓）、底部迷你条与时间轴评论
- 曲目文件放在 `public/audio/`，封面在 `play/assets/`

### 新增一个实验

1. 在 `public/lab/<slug>/play/index.html` 放一个能独立打开的页面，资源用相对路径；在 `</head>` 前加 `<link rel="stylesheet" href="../../demo-scrollbar.css">`，深色页面给 `<html>` 加 `data-demo-theme="dark"`。新实验优先原生 ESM；旧风格才引入 `vendor/` 的 Vue / ECharts。
2. 在 `src/data/demos.ts` 增加一条记录（slug、标题、技术栈、实现要点、缩略图与大图路径）。
3. 生成 720×450 的 `public/lab/thumbs/<slug>.webp` 和 1280×800 的 `public/lab/previews/<slug>.webp`，`/lab/`、首页和详情页会自动使用。
4. `pnpm build`，`verify-dist` 会检查缩略图、大图、站内链接与 base 路径。

## 部署到 GitHub Pages

参考：[Astro 官方 GitHub Pages 部署文档](https://docs.astro.build/en/guides/deploy/github/)、[withastro/action](https://github.com/withastro/action)、[GitHub Pages 使用限制](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)。

### 1. 一次性设置

1. 打开仓库 **Settings → Pages**。
2. **Build and deployment → Source** 选择 **GitHub Actions**（不要选 “Deploy from a branch”）。
3. 推送到 `master`，或到 **Actions → Deploy to GitHub Pages → Run workflow** 手动触发。

> **必须选 GitHub Actions。** 如果仍选 “Deploy from a branch”，GitHub 会额外运行 Jekyll，把 `src/` 下的 `.astro` 当成 Markdown 解析并报错；分支部署还会和 Actions 部署互相覆盖。

工作流文件：`.github/workflows/deploy.yml`

- `withastro/action@v6`：自动安装 pnpm / Node 24、安装依赖、执行 `pnpm run build`，并把 `dist/` 上传为 Pages artifact。它内部使用 `actions/upload-pages-artifact@v5` 且开启 `include-hidden-files: true`，所以 **`.nojekyll` 也会进入 artifact**。
- `actions/deploy-pages@v5`：发布 artifact，输出线上 URL。
- 权限最小化：`contents: read`、`pages: write`、`id-token: write`。
- `concurrency` 固定为 `github-pages` 且不打断正在进行的发布。

> 第一次部署如果报 “Get Pages site failed”，通常是 **Settings → Pages → Source** 还没切到 GitHub Actions。

### 2. 静态输出

`astro.config.ts` 显式声明：

```ts
export default defineConfig({
  site: "https://xephyrus.github.io",
  base: "/",
  output: "static",
  build: { format: "directory" },
});
```

- **没有 adapter**：全部页面、`rss.xml`、`sitemap.xml`、`llms.txt`、`robots.txt`、manifest 都在构建时预渲染成文件，运行时不依赖 Node。
- `build.format: "directory"` 让页面输出为 `/blog/index.html`，GitHub Pages 可直接用 `/blog/` 访问。
- 不要在 `src/pages` 里写需要服务端运行的 API 路由（GitHub Pages 不执行服务端代码）。

### 3. base 路径（最容易出错的地方）

| 站点类型 | 仓库名 | `site` | `base` | 线上地址 |
|---|---|---|---|---|
| **用户站点（本项目）** | `Xephyrus.github.io` | `https://xephyrus.github.io` | `/` | `https://xephyrus.github.io/` |
| 项目站点 | 任意，例如 `blog` | `https://xephyrus.github.io` | `/blog/` | `https://xephyrus.github.io/blog/` |

**本项目是用户站点，`base` 必须为 `/`。** 写成 `/Xephyrus.github.io/` 会让所有资源 404。

如果需要改造成项目站点，不用改源码，构建时传环境变量即可：

```bash
# macOS / Linux / Git Bash
SITE_URL=https://xephyrus.github.io BASE_PATH=/blog pnpm build
```

```powershell
# Windows PowerShell
$env:SITE_URL = "https://xephyrus.github.io"
$env:BASE_PATH = "/blog"
pnpm build
```

CI 里如果部署到项目站点，在 `.github/workflows/deploy.yml` 的 build job 上加同名 `env` 即可。

站内链接全部由 `src/lib/site.ts` 生成，避免手写 `/blog/` 之类的根路径：

- `withBase("/blog/")` → `/blog/` 或 `/<repo>/blog/`
- `absoluteUrl("/blog/")` → 带域名的绝对地址，供 canonical、Open Graph、RSS、sitemap、JSON-LD 使用
- `public/fonts/fonts.css` 里的 `@font-face` 使用**相对路径**，因此子路径部署时字体也不会丢

新增链接时请使用这两个函数，不要直接写 `href="/xxx"`。

### 4. `.nojekyll`

`public/.nojekyll` 是空文件，构建后位于 `dist/.nojekyll`。它的作用：

- 关闭 GitHub Pages 的 Jekyll 处理，避免 Jekyll 忽略 `_astro/` 这类以下划线开头的目录（Jekyll 默认会忽略 `_` 开头的文件/目录）。
- 使用 Actions 发布时 GitHub 不会跑 Jekyll，但保留它可以避免以后切回分支发布时 `_astro/` 被 Jekyll 忽略。
- `withastro/action@v6` 上传 artifact 时开启了隐藏文件，`.nojekyll` 不会在打包时被丢掉。

`scripts/verify-dist.mjs` 会强制检查 `dist/.nojekyll`，缺失时构建直接失败。

### 5. GitHub Pages 的功能限制

| 限制 | 说明 | 本项目如何应对 |
|---|---|---|
| **仅静态文件** | 不执行服务端代码，没有 Node/PHP 运行时、没有数据库 | `output: "static"`，所有路由预渲染 |
| **发布体积 ≤ 1 GB** | 站点发布目录（dist）不能超过 1 GB；源码仓库建议 ≤ 1 GB | 用 Astro 压缩图片、字体子集化；`verify-dist.mjs` 超过 512 MB 警告、1 GB 失败 |
| **部署超时 10 分钟** | Pages 服务本身的单次部署超过 10 分钟会失败 | 构建轻量（几十秒级）；workflow 的 build job 另设 15 分钟外层保护 |
| **带宽软限制 100 GB/月** | 超出可能被限速或收到提醒 | 静态资源带内容哈希，重复访问由浏览器缓存命中 |
| **构建频率软限制 10 次/小时** | **仅限分支发布**；使用自定义 Actions 工作流不受此限制 | 本项目使用 Actions，仍建议合并提交、避免频繁推送 |
| **没有服务端重定向** | 不能配置 301/302 规则 | 用 `404.html` 兜底；旧链接可写 meta refresh 页面 |
| **自定义 404** | 根目录的 `404.html` 会被自动使用 | `src/pages/404.astro` → `dist/404.html` |
| **路径大小写敏感** | Linux 文件系统区分大小写 | 所有路径统一小写，避免本地 Windows 正常、线上 404 |
| **HTTPS 强制** | `github.io` 默认启用 HTTPS | canonical / sitemap 全部使用 `https://` |
| **一个账号一个用户站点** | 用户/组织站点只能有一个 | 本仓库即用户站点，其他项目请用项目站点 + `BASE_PATH` |
| **站点公开** | Pages 站点默认公开可访问 | 不要提交密钥、私人数据；构建产物会公开 |

其他注意：

- 不要在仓库里提交 `dist/`、`node_modules/`、`.astro/`（`.gitignore` 已处理）。
- **不要**为 `github.io` 仓库添加 `public/CNAME`；只有绑定自定义域名时才需要。
- 环境变量只影响**构建时**；GitHub Pages 上没有运行时环境变量。
- 构建产物里的绝对路径必须以 `base` 开头；`verify-dist.mjs` 会在 `BASE_PATH` 非 `/` 时逐页检查。

### 6. 构建体检

`pnpm build` 在 `astro build` 之后自动执行 `node scripts/verify-dist.mjs`，CI 里同样会跑。检查内容：

- `dist/index.html`、`404.html`、`.nojekyll`、`rss.xml`、`sitemap.xml`、`llms.txt` 等是否存在
- canonical / sitemap 的域名与 `base` 是否正确
- 是否残留旧站域名 `xephyrus.netlify.app`、`localhost`
- `BASE_PATH` 非 `/` 时，HTML 的 `href/src/data` 与 CSS 的 `url()` 是否都带 base
- 站内链接（HTML 的 `href` / `src`）是否都能落到 `dist/` 里的真实文件
- 构建产物是否接近 1 GB 上限

手动执行：`pnpm verify`。

### 7. 常见问题

| 现象 | 原因 | 处理 |
|---|---|---|
| 页面能开，CSS/JS 404 | `base` 与仓库类型不匹配 | 用户站点用 `/`；项目站点用 `/<repo>/`，并确认 `verify-dist` 通过 |
| Actions 里 build 失败 | Node / pnpm 版本或 lockfile 不一致 | 使用 Node 24 + pnpm 12.30.1；本地安装后提交 `pnpm-lock.yaml` 与 `pnpm-workspace.yaml` |
| `pnpm audit` 误报或失败 | 镜像源不提供完整 audit / 包版本 | 使用 `pnpm audit --registry https://registry.npmjs.org` |
| 部署成功但仍是旧页面 | 浏览器 / CDN 缓存 | 强制刷新；Actions 里确认最新 run 成功 |
| 访问子页面 404 | 只部署了 `dist` 的一部分，或 `.nojekyll` 丢失 | 检查 artifact 与 `dist/` 目录结构 |
| 自定义域名打不开 | DNS / CNAME 未配置 | 先按 GitHub 文档配置 DNS，再加 `public/CNAME` |

## 性能

- 首屏卡片只写 `transform / opacity / z-index`，离屏自动暂停；Canvas DPR 上限 1.5
- 顶栏毛玻璃 `blur(8px)` + 60% 纸色；尺子 9px blur + `contain: paint`
- 尺子章节高亮缓存文档位置，滚动时不再逐帧读取布局
- 图片由 Astro 生成响应式尺寸；字体自托管、`font-display: swap`
- 实验室详情页的大图使用 `loading="lazy"`；Vue / ECharts / ESM 播放器只在点击「运行 demo」后的新窗口加载
- 音乐播放器缓存波形峰值与播放进度，重复进入时跳过整轨解码

## 设计文档

- [设计系统](docs/design-system.md)
- [可复用效果](docs/effects.md)

## 许可证

代码 MIT © Xephyrus。字体为各自 SIL Open Font License，许可证文本位于 `public/fonts/OFL-*.txt`。视觉参考 ArtCraft，不包含其品牌素材。
