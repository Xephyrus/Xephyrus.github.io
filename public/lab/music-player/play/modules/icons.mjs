/**
 * Lucide icons — https://lucide.dev/
 * Replaces every [data-lucide] node with an inline SVG.
 */
import { createIcons, icons } from "https://cdn.jsdelivr.net/npm/lucide@0.474.0/+esm";

export function mountIcons() {
  createIcons({
    icons,
    attrs: {
      "stroke-width": 1.75,
      "aria-hidden": "true",
    },
    nameAttr: "data-lucide",
  });
}
