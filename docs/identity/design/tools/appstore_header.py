"""App Store 제품 페이지 헤더와 검색 결과에 같이 쓰는 공용 그림을 렌더합니다 (#1495).

Apple 규격(Creative assets specifications, Universal asset): 5244×2950 PNG(16:9), 투명 없음,
핵심 그림은 안전 영역 1402×962 (x 1921, y 660) 안. 헤더는 21:9, 검색 결과는 3:2로 잘립니다.

그림은 `store/appstore-header/compose.html`(Stitch 일러스트 `source.jpg` 위에 가로 조합 로고)을
2622×1475 CSS 픽셀, 배율 2로 찍어 `appstore-header.png`로 저장합니다. 글이 없어 세 언어 공통입니다.

실행(저장소 루트, Playwright Chromium 필요):
  uv run --with playwright python docs/identity/design/tools/appstore_header.py
검사만(렌더 없이 결과 PNG 크기와 투명 여부):
  python3 docs/identity/design/tools/appstore_header.py --check
"""
from __future__ import annotations

import argparse
import pathlib
import struct
import sys

DESIGN_DIR = pathlib.Path(__file__).resolve().parent.parent
HEADER_DIR = DESIGN_DIR / "store" / "appstore-header"
COMPOSE = HEADER_DIR / "compose.html"
OUTPUT = HEADER_DIR / "appstore-header.png"

SIZE = (5244, 2950)
SCALE = 2
VIEWPORT = (SIZE[0] // SCALE, SIZE[1] // SCALE)
SAFE_AREA = (1921, 660, 1921 + 1402, 660 + 962)  # Apple 공용 그림 안전 영역(왼쪽, 위, 오른쪽, 아래)


def render(compose: pathlib.Path = COMPOSE, output: pathlib.Path = OUTPUT) -> dict:
    """그림을 찍어 저장하고, 로고 상자(5244 기준)를 돌려줍니다."""
    from playwright.sync_api import sync_playwright

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        page = browser.new_page(
            viewport={"width": VIEWPORT[0], "height": VIEWPORT[1]}, device_scale_factor=SCALE
        )
        page.goto(compose.resolve().as_uri())
        page.wait_for_load_state("networkidle")
        box = page.evaluate(
            "(() => { const r = document.querySelector('.lockup').getBoundingClientRect();"
            " return [r.left, r.top, r.right, r.bottom]; })()"
        )
        page.screenshot(path=str(output), omit_background=False)
        browser.close()
    return {"logo": tuple(round(value * SCALE) for value in box)}


def png_info(path: pathlib.Path) -> tuple[int, int, int]:
    """PNG 머리(IHDR)에서 폭, 높이, 색 형식을 읽습니다. 색 형식 4와 6은 알파가 있습니다."""
    data = path.read_bytes()[:33]
    if data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        raise ValueError(f"PNG가 아님: {path}")
    width, height = struct.unpack(">II", data[16:24])
    return width, height, data[25]


def problems(output: pathlib.Path = OUTPUT, logo: tuple[int, int, int, int] | None = None) -> list[str]:
    found = []
    width, height, color_type = png_info(output)
    if (width, height) != SIZE:
        found.append(f"크기 {width}×{height}, 기대 {SIZE[0]}×{SIZE[1]}")
    if color_type in (4, 6):
        found.append("알파 채널이 있음(Apple은 투명을 받지 않음)")
    if logo:
        left, top, right, bottom = SAFE_AREA
        if logo[0] < left or logo[1] < top or logo[2] > right or logo[3] > bottom:
            found.append(f"로고 {logo}가 안전 영역 {SAFE_AREA} 밖으로 나감")
    return found


def strip_alpha(output: pathlib.Path = OUTPUT) -> None:
    """Chromium 스크린샷은 RGBA일 수 있어 RGB로 다시 저장합니다."""
    from PIL import Image

    image = Image.open(output)
    if image.mode != "RGB":
        image.convert("RGB").save(output, optimize=True)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--check", action="store_true", help="렌더하지 않고 결과 PNG만 검사")
    args = parser.parse_args()
    logo = None
    if not args.check:
        logo = render()["logo"]
        strip_alpha()
    found = problems(logo=logo)
    for line in found:
        print(line, file=sys.stderr)
    if not found:
        print(OUTPUT.relative_to(DESIGN_DIR.parents[2]), "통과")
    return 1 if found else 0


if __name__ == "__main__":
    raise SystemExit(main())
