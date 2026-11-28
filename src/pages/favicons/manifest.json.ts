import type { APIRoute } from "astro";
import { withBase } from "../../lib/site";

export const prerender = true;

export const GET: APIRoute = () => {
  const icons = [36, 48, 72, 96, 144, 192, 512].map((size) => ({
    src: withBase(`/favicons/android-icon-${size}x${size}.png`),
    sizes: `${size}x${size}`,
    type: "image/png",
  }));

  const manifest = {
    name: "XEPHYRUS",
    short_name: "XEPHYRUS",
    icons,
    theme_color: "#008cfe",
    background_color: "#f2f1ee",
    display: "standalone",
    start_url: withBase("/"),
    scope: withBase("/"),
  };

  return new Response(JSON.stringify(manifest, null, 2), {
    headers: { "Content-Type": "application/manifest+json; charset=utf-8" },
  });
};
