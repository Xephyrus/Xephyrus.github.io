/**
 * 站点 URL / base 路径工具。
 *
 * GitHub Pages 有两种发布方式：
 * - 用户站点 `<user>.github.io`  → base 为 "/"
 * - 项目站点 `<user>.github.io/<repo>/` → base 为 "/<repo>/"
 *
 * 所有站内链接和 public 资源都通过这里生成，避免切换发布方式后出现 404。
 * `import.meta.env.SITE` / `BASE_URL` 由 astro.config.ts 的 site / base 注入。
 */

const rawSite = import.meta.env.SITE ?? "https://xephyrus.github.io";
export const SITE_ORIGIN = String(rawSite).replace(/\/+$/, "");
export const BASE_PATH = import.meta.env.BASE_URL;

/** 在站内路径前加上 Astro base（base 为 "/" 时原样返回）。 */
export function withBase(path = "/"): string {
  if (/^[a-z][a-z\d+.-]*:/i.test(path) || path.startsWith("//")) return path;

  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (BASE_PATH === "/") return normalized;

  const base = BASE_PATH.endsWith("/") ? BASE_PATH.slice(0, -1) : BASE_PATH;
  // 已经是带 base 的路径（例如 Astro 生成的 image.src）时不要重复拼接。
  if (normalized === base || normalized.startsWith(`${base}/`)) {
    return normalized;
  }
  return normalized === "/" ? `${base}/` : `${base}${normalized}`;
}

/** 生成带域名与 base 的绝对 URL，用于 canonical、Open Graph、RSS。 */
export function absoluteUrl(path = "/"): string {
  return new URL(withBase(path), `${SITE_ORIGIN}/`).href;
}
