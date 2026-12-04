"""App Store 제품 페이지 헤더와 검색 결과에 같이 쓰는 공용 그림을 만듭니다 (#1495).

Apple 규격(Creative assets specifications, Universal asset): 5244×2950 PNG(16:9), 투명 없음,
핵심 그림은 안전 영역 1402×962 (x 1921, y 660) 안. 헤더(21:9)와 검색 결과(3:2)로 잘려도 남는
가운데 4425×2247 안에 화면 판이 보이게 둡니다.

바탕은 스크린샷 틀과 같은 `gradient.today` 라이트, 로고는 가로 조합(`logo/lockup.png`)을
안전 영역 가운데에 둡니다. 좌우 바깥 자리에는 app 스토어 스크린샷에서 오린 오늘, 달력 화면 판을
기울여 그림 아래 끝까지 이어지게 둡니다. 화면 안 글이 언어마다 달라 언어마다 한 장입니다.

실행(저장소 루트, Pillow 필요):
  uv run --with pillow==11.0.0 python docs/identity/design/tools/appstore_header.py <스토어 이미지 폴더>
<스토어 이미지 폴더>는 app 생성 명령의 출력(`<언어>/appStore/<순서>-<장면>.png`)입니다.
"""
from __future__ import annotations

import argparse
import math
import pathlib
import sys

TOOLS_DIR = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(TOOLS_DIR))

import landing_shots  # noqa: E402
import store  # noqa: E402

DESIGN_DIR = TOOLS_DIR.parent
OUT_DIR = DESIGN_DIR / "store" / "appstore-header"
LOCKUP = DESIGN_DIR / "logo" / "lockup.png"

SIZE = (5244, 2950)
SAFE_AREA = (1921, 660, 1921 + 1402, 660 + 962)  # Apple 공용 그림 안전 영역(왼쪽, 위, 오른쪽, 아래)
LOCALES = ("ko", "en", "ja")

LOCKUP_WIDTH = 1240
PANEL_WIDTH = 1000
PANEL_TOP = 900  # 기울인 판의 아래 끝이 그림 밖(2950 아래)으로 빠지는 높이
# (장면, 판 가운데 x, 기울기 도). 좌우 판은 검색 결과 자르기(x 410~4835) 안에 들어옵니다.
PANELS = (("today", 1160, 5.0), ("calendar", SIZE[0] - 1160, -5.0))
SHADOW = {"y": 48, "blur": 110, "rgba": (40, 50, 40, 36)}


def hex_rgb(value: str) -> tuple[int, int, int]:
    value = value.lstrip("#")
    return tuple(int(value[i:i + 2], 16) for i in (0, 2, 4))


def gradient(size: tuple[int, int], start: str, end: str, angle: float):
    """CSS linear-gradient(<angle>deg, start, end)와 같은 바탕입니다."""
    from PIL import Image

    width, height = size
    radians = math.radians(angle)
    dx, dy = math.sin(radians), -math.cos(radians)
    length = abs(width * dx) + abs(height * dy)
    a, b = hex_rgb(start), hex_rgb(end)
    # 그라데이션 방향 축의 값만 계산한 작은 그림을 늘려 씁니다(축에 수직인 방향은 색이 같음).
    small = Image.new("RGB", (width // 4, height // 4))
    pixels = small.load()
    for y in range(small.height):
        for x in range(small.width):
            px, py = x * 4 - width / 2, y * 4 - height / 2
            t = min(1.0, max(0.0, (px * dx + py * dy) / length + 0.5))
            pixels[x, y] = tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
    return small.resize(size, Image.Resampling.BICUBIC)


def panel(source: pathlib.Path, frame: dict):
    """스크린샷에서 화면 판을 위 두 모서리만 둥글게 오려 PANEL_WIDTH로 줄입니다."""
    from PIL import Image, ImageDraw

    box = landing_shots.crop_box(frame)
    radius = frame["screen"]["radius"]
    image = Image.open(source).convert("RGBA").crop(box)
    mask = Image.new("L", image.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (0, 0, image.width - 1, image.height + radius), radius=radius, fill=255
    )
    image.putalpha(mask)
    height = round(image.height * PANEL_WIDTH / image.width)
    return image.resize((PANEL_WIDTH, height), Image.Resampling.LANCZOS)


def place(canvas, image, center_x: int, top: int, angle: float) -> None:
    """판을 기울여 그림자와 함께 얹습니다. 기울기 축은 판 위 가운데입니다."""
    from PIL import Image, ImageFilter

    rotated = image.rotate(angle, resample=Image.Resampling.BICUBIC, expand=True)
    # 회전 전 위 가운데 점이 회전 뒤 어디로 가는지 계산해 그 점을 (center_x, top)에 맞춥니다.
    w, h = image.size
    radians = math.radians(angle)
    ox, oy = 0, -h / 2  # 판 가운데 기준 위 가운데 점
    rx = ox * math.cos(radians) + oy * math.sin(radians)
    ry = -ox * math.sin(radians) + oy * math.cos(radians)
    left = round(center_x - (rotated.width / 2 + rx))
    upper = round(top - (rotated.height / 2 + ry))

    alpha = rotated.getchannel("A")
    shadow = Image.new("RGBA", rotated.size, SHADOW["rgba"][:3] + (0,))
    shadow.putalpha(alpha.point(lambda v: v * SHADOW["rgba"][3] // 255))
    pad = SHADOW["blur"] * 2
    shadow_layer = Image.new("RGBA", (shadow.width + pad * 2, shadow.height + pad * 2), (0, 0, 0, 0))
    shadow_layer.paste(shadow, (pad, pad))
    shadow_layer = shadow_layer.filter(ImageFilter.GaussianBlur(SHADOW["blur"] / 2))
    canvas.alpha_composite(shadow_layer, (left - pad, upper - pad + SHADOW["y"]))
    canvas.alpha_composite(rotated, (left, upper))


def lockup():
    from PIL import Image

    image = Image.open(LOCKUP).convert("RGBA")
    height = round(image.height * LOCKUP_WIDTH / image.width)
    return image.resize((LOCKUP_WIDTH, height), Image.Resampling.LANCZOS)


def make(source_dir: pathlib.Path, out_dir: pathlib.Path = OUT_DIR) -> list[pathlib.Path]:
    from PIL import Image

    doc = store.load()
    frame = doc["frames"]["appStore"]
    background = doc["background"]
    base = gradient(SIZE, background["from"], background["to"], background["angle"])
    mark = lockup()
    safe_left, safe_top, safe_right, safe_bottom = SAFE_AREA
    mark_left = (safe_left + safe_right - mark.width) // 2
    mark_top = (safe_top + safe_bottom - mark.height) // 2

    out_dir.mkdir(parents=True, exist_ok=True)
    written = []
    for locale in LOCALES:
        canvas = base.convert("RGBA")
        for scene_id, center_x, angle in PANELS:
            name = landing_shots.source_name(scene_id, doc["scenes"])
            place(canvas, panel(source_dir / locale / "appStore" / name, frame), center_x, PANEL_TOP, angle)
        canvas.alpha_composite(mark, (mark_left, mark_top))
        path = out_dir / f"{locale}.png"
        canvas.convert("RGB").save(path, optimize=True)
        written.append(path)
    return written


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("source_dir", type=pathlib.Path)
    args = parser.parse_args()
    for path in make(args.source_dir):
        print(path.relative_to(DESIGN_DIR.parents[2]))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
