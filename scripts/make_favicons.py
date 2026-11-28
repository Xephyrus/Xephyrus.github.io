"""Generate the full favicon set from scripts/assets/wing-source.png.

Run with the bundled Python (Pillow):

    python scripts/make_favicons.py
"""

from __future__ import annotations

import base64
import io
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
SRC = ROOT / "scripts" / "assets" / "wing-source.png"
FAVICONS = PUBLIC / "favicons"


def load_source() -> Image.Image:
    image = Image.open(SRC).convert("RGBA")
    if image.width != image.height:
        side = max(image.width, image.height)
        square = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        square.paste(
            image,
            ((side - image.width) // 2, (side - image.height) // 2),
        )
        image = square
    return image


SOURCE = load_source()


def icon(size: int) -> Image.Image:
    # Hamming avoids the alpha ringing/halo that Lanczos adds around the wing
    # at 16–32px, and keeps the source blue unchanged.
    return SOURCE.resize((size, size), Image.Resampling.HAMMING)


def write_png(path: Path, size: int) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    icon(size).save(path, format="PNG", optimize=True)


def write_ico(path: Path, sizes: tuple[int, ...]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    largest = max(sizes)
    frames = [icon(size) for size in sizes if size != largest]
    icon(largest).save(
        path,
        format="ICO",
        sizes=[(size, size) for size in sizes],
        append_images=frames,
    )


def write_svg(path: Path, size: int = 64) -> None:
    buffer = io.BytesIO()
    icon(size).save(buffer, format="PNG", optimize=True)
    payload = base64.b64encode(buffer.getvalue()).decode("ascii")
    path.write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" '
        f'viewBox="0 0 {size} {size}" role="img" aria-label="XEPHYRUS">'
        f'<image width="{size}" height="{size}" '
        f'href="data:image/png;base64,{payload}"/></svg>',
        encoding="utf-8",
    )


def main() -> None:
    # Standard browser + Android set (transparent).
    for size in (16, 32, 96):
        write_png(FAVICONS / f"favicon-{size}x{size}.png", size)
    for size in (36, 48, 72, 96, 144, 192, 512):
        write_png(FAVICONS / f"android-icon-{size}x{size}.png", size)

    # Apple touch icons.
    for size in (57, 60, 72, 76, 114, 120, 144, 152, 180):
        write_png(FAVICONS / f"apple-icon-{size}x{size}.png", size)

    # Windows tiles.
    for size in (70, 144, 150, 310):
        write_png(FAVICONS / f"ms-icon-{size}x{size}.png", size)

    # manifest.json / browserconfig.xml 由 src/pages/favicons/*.ts 在构建时
    # 生成，这样才能自动带上 GitHub Pages 的 base 路径；这里不再写静态文件。

    # Root icons used directly by BaseHead.
    write_ico(PUBLIC / "favicon.ico", (16, 32, 48, 64, 128, 256))
    write_svg(PUBLIC / "favicon.svg")

    print(f"source: {SRC} {SOURCE.size}")
    print(f"wrote favicons -> {FAVICONS}")
    print("wrote root favicon.ico / favicon.svg")


if __name__ == "__main__":
    main()
