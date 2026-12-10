"""스플래시 열림 애니메이션의 책 층 그림을 원본 책 그림에서 만든다(AQ4, D157 ⑦ 개정, 결정 V151).

원본 `logo/source/book-detailed.png`(2048, 위에서 본 닫힌 공책)에서 앞표지 판을 떼어 내고, 그 아래 속지 윗면과
표지 안쪽(넘어간 뒤 왼쪽 면), 넘어가는 속지 한 장(앞면, 뒷면), 왼쪽 면 그림자를 같은 질감과 색으로 만든다.
속지 면에는 노트 줄을 긋는다. 펼친 모습이 왼쪽으로 넓어지므로 모든 층은 원본 좌표를 오른쪽으로 OFFSET_X 민
3072 x 2048 캔버스에서 같은 자리로 만들고(겹쳐 그리면 맞음), 절반 크기 1536 x 1024로 내보낸다.

사용(저장소 루트):
  uv run --with pillow==11.0.0 --with numpy==2.1.3 python docs/identity/design/tools/splash_open.py
결과: docs/identity/design/logo/splash/*.png와 splash-open.json(층 자리, 경첩, 크기 환산)
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

DESIGN = Path(__file__).resolve().parents[1]
SOURCE = DESIGN / "logo" / "source" / "book-detailed.png"
FOREGROUND = DESIGN / "logo" / "icon-android-foreground.png"
OUT = DESIGN / "logo" / "splash"

SOURCE_SIZE = 2048
OFFSET_X = 1024  # 펼친 왼쪽 면이 원본 캔버스 왼쪽 밖(x -560)으로 나가므로 민 거리
CANVAS = (SOURCE_SIZE + OFFSET_X, SOURCE_SIZE)
# 내보내는 크기. 층 전체는 288 캔버스에서 약 265 단위이고 1.5배로 커지므로 화면 밀도 3배 기기에서 약 1190px.
# 원본 크기(3072)는 그보다 2.5배 커서 절반으로 줄여 앱 용량을 아낌
EXPORT = (CANVAS[0] // 2, CANVAS[1] // 2)

# 원본 좌표(px). 눈금 확대 그림으로 잰 값
HINGE_X = 505  # 책등 둥근 부분 오른쪽 홈. 앞표지 판이 이 선을 축으로 넘어감
BOARD = (HINGE_X, 285, 1572, 1692)  # 앞표지 판(왼, 위, 오른, 아래)
BOARD_RADIUS = 56  # 판 바깥(오른쪽) 모서리 둥글기
PAGES = (HINGE_X + 6, 296, 1592, 1722)  # 판을 걷으면 보이는 속지 윗면
PAGES_RADIUS = 40
TEXTURE_BOX = (760, 420, 1240, 900)  # 낙관과 가장자리 빛이 없는 표지 천 결
PAPER_SAMPLE = (1574, 700, 1586, 1300)  # 오른쪽 속지 단면(종이 색)
PAPER_LIGHTEN = 0.45  # 속지 단면 색을 흰색 쪽으로 섞는 비율
INSIDE_DARKEN = 28  # 표지 안쪽 천에 얹는 검정 알파(0~255)
SHADOW_COLOR = (70, 44, 40)  # 원본 그림자 색
SHADOW_OFFSET_Y = 18
SHADOW_BLUR = 22
SHADOW_OPACITY = 0.42
# 넘어가는 속지 한 장(판보다 조금 작아 펼친 왼쪽에 초록 테두리가 남음)
LEAF = (HINGE_X + 6, 304, 1560, 1676)
LEAF_RADIUS = 36
LEAF_SHADOW = (6, 8, 10, 0.22)  # 아래로 지는 얇은 그림자: x, y, 흐림, 진하기
# 노트 줄(모든 속지 면). 288 캔버스에서 간격 약 6.2, 1.5배로 커지면 약 9.3
LINE_SPACING = 72
LINE_WIDTH = 4
LINE_TOP = 150  # 면 위에서 첫 줄까지
LINE_BOTTOM = 70  # 마지막 줄 아래 여백
LINE_INSET = 44  # 줄 좌우 여백
LINE_COLOR = (128, 150, 134)  # 세이지 계열 옅은 줄
LINE_OPACITY = 0.42
GUTTER = 70  # 경첩 쪽 골 그늘 폭

# 스플래시 288 캔버스(V150)와의 환산: 전경 그림 1024 = 288 단위, 원본 px → 전경 px는 알파 상자로 맞춤
SPLASH_CANVAS = 288


def rounded_mask(size: tuple[int, int], box: tuple[int, int, int, int], radius: int, *, square_left: bool) -> Image.Image:
    """box 안을 채운 마스크. square_left면 왼쪽 두 모서리는 각지게(경첩 쪽) 둔다."""
    mask = Image.new("L", size, 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle(box, radius=radius, fill=255)
    if square_left:
        left, top, right, bottom = box
        draw.rectangle((left, top, left + radius, bottom), fill=255)
    return mask.filter(ImageFilter.GaussianBlur(1.2))


def tiled(texture: Image.Image, size: tuple[int, int]) -> Image.Image:
    """천 결을 깐다. 이웃 타일을 거울로 뒤집어 붙여 이음매(밝기 단차)가 생기지 않게 한다."""
    flips = {
        (False, False): texture,
        (True, False): texture.transpose(Image.Transpose.FLIP_LEFT_RIGHT),
        (False, True): texture.transpose(Image.Transpose.FLIP_TOP_BOTTOM),
        (True, True): texture.transpose(Image.Transpose.ROTATE_180),
    }
    out = Image.new("RGBA", size)
    for row, y in enumerate(range(0, size[1], texture.height)):
        for col, x in enumerate(range(0, size[0], texture.width)):
            out.paste(flips[(col % 2 == 1, row % 2 == 1)], (x, y))
    return out


def paper(size: tuple[int, int], color: tuple[int, int, int], grain: Image.Image) -> Image.Image:
    """종이 색 바탕에 표지 천 결을 아주 옅게 얹은 면(새 무늬를 만들지 않음)."""
    base = Image.new("RGBA", size, color + (255,))
    gray = tiled(grain, size).convert("L")
    mean = np.asarray(gray, dtype=np.float32).mean()
    delta = (np.asarray(gray, dtype=np.float32) - mean) * 0.18
    rgb = np.asarray(base, dtype=np.float32)[..., :3] + delta[..., None]
    out = np.dstack([np.clip(rgb, 0, 255), np.full(size[::-1], 255, np.float32)]).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def gutter_shade(size: tuple[int, int], edge_x: int, width: int, *, toward: int, strength: float) -> Image.Image:
    """경첩 쪽 골 그늘(검정, 알파 그라데이션). toward=+1이면 오른쪽으로 옅어짐."""
    alpha = np.zeros(size[::-1], np.float32)
    xs = np.arange(size[0], dtype=np.float32)
    dist = (xs - edge_x) * toward
    ramp = np.clip(1 - dist / width, 0, 1) * (dist >= 0)
    alpha[:] = (ramp ** 2) * 255 * strength
    shade = Image.new("RGBA", size, (40, 32, 24, 0))
    shade.putalpha(Image.fromarray(alpha.astype(np.uint8), "L"))
    return shade


def ruled(size: tuple[int, int], box: tuple[int, int, int, int]) -> Image.Image:
    """box 안에 가로 노트 줄을 긋는다(투명 바탕)."""
    lines = Image.new("RGBA", size, LINE_COLOR + (0,))
    mask = Image.new("L", size, 0)
    draw = ImageDraw.Draw(mask)
    left, top, right, bottom = box
    y = top + LINE_TOP
    while y <= bottom - LINE_BOTTOM:
        draw.rectangle((left + LINE_INSET, y, right - LINE_INSET, y + LINE_WIDTH - 1), fill=round(255 * LINE_OPACITY))
        y += LINE_SPACING
    lines.putalpha(mask.filter(ImageFilter.GaussianBlur(0.6)))
    return lines


def masked(image: Image.Image, mask: Image.Image) -> Image.Image:
    """image의 알파에 mask를 곱한다."""
    out = image.copy()
    out.putalpha(ImageChops.multiply(image.getchannel("A"), mask))
    return out


def shift(image: Image.Image) -> Image.Image:
    canvas = Image.new("RGBA", CANVAS, (0, 0, 0, 0))
    canvas.paste(image, (OFFSET_X, 0))
    return canvas


def build() -> dict:
    source = Image.open(SOURCE).convert("RGBA")
    size = source.size
    texture = source.crop(TEXTURE_BOX)
    edge = np.asarray(source.crop(PAPER_SAMPLE).convert("RGB")).reshape(-1, 3).mean(axis=0)
    page_color = tuple(int(v) for v in edge + (255 - edge) * PAPER_LIGHTEN)  # 단면은 그늘진 면이라 윗면은 밝게

    board_mask = rounded_mask(size, BOARD, BOARD_RADIUS, square_left=True)

    # 1) 앞표지 판: 원본에서 판 자리만
    cover_front = Image.new("RGBA", size, (0, 0, 0, 0))
    cover_front.paste(source, (0, 0), board_mask)

    # 2) 바탕: 판 자리를 뒤표지 천으로 메우고 속지 윗면을 얹음(원본의 책등, 속지 단면, 뒤표지, 끈, 그림자는 그대로)
    base = source.copy()
    back = Image.alpha_composite(tiled(texture, size), Image.new("RGBA", size, (0, 0, 0, 40)))
    base.paste(back, (0, 0), board_mask)
    pages_mask = rounded_mask(size, PAGES, PAGES_RADIUS, square_left=True)
    page_face = paper(size, page_color, texture)
    page_face = Image.alpha_composite(page_face, gutter_shade(size, PAGES[0], GUTTER, toward=1, strength=0.30))
    base.paste(page_face, (0, 0), pages_mask)
    base = Image.alpha_composite(base, masked(ruled(size, PAGES), pages_mask))
    # 경첩 홈 선(원본 책등과 이어지는 어두운 줄)은 원본에서 다시 얹음
    seam = Image.new("L", size, 0)
    ImageDraw.Draw(seam).rectangle((HINGE_X - 4, BOARD[1], HINGE_X + 6, BOARD[3]), fill=255)
    base.paste(source, (0, 0), ImageChops.multiply(seam, source.getchannel("A")))

    # 3) 표지 안쪽(펼친 왼쪽 면): 판을 경첩으로 뒤집은 자리. 같은 초록 천을 조금 어둡게(빛을 덜 받는 안쪽), 경첩 쪽 골 그늘
    hinge = HINGE_X + OFFSET_X
    board_shifted = (BOARD[0] + OFFSET_X, BOARD[1], BOARD[2] + OFFSET_X, BOARD[3])
    inside_mask = mirror_x(rounded_mask(CANVAS, board_shifted, BOARD_RADIUS, square_left=True), hinge)
    inside = Image.alpha_composite(tiled(texture, CANVAS), Image.new("RGBA", CANVAS, (0, 0, 0, INSIDE_DARKEN)))
    inside = Image.alpha_composite(inside, gutter_shade(CANVAS, hinge, GUTTER, toward=-1, strength=0.30))
    cover_inside = Image.new("RGBA", CANVAS, (0, 0, 0, 0))
    cover_inside.paste(inside, (0, 0), inside_mask)

    # 4) 왼쪽 면 그림자: 펼친 판 모양을 흐려 원본 그림자 색으로(원본 그림자를 뒤집으면 뒤표지 가장자리 기준이라 틈이 생김)
    shadow_mask = Image.new("L", CANVAS, 0)
    shadow_mask.paste(inside_mask, (0, SHADOW_OFFSET_Y))
    shadow_mask = shadow_mask.filter(ImageFilter.GaussianBlur(SHADOW_BLUR))
    shadow_alpha = np.asarray(shadow_mask, np.float32) * SHADOW_OPACITY
    shadow_alpha[:, hinge:] = 0
    shadow_left = Image.new("RGBA", CANVAS, SHADOW_COLOR + (0,))
    shadow_left.putalpha(Image.fromarray(shadow_alpha.astype(np.uint8), "L"))

    OUT.mkdir(parents=True, exist_ok=True)
    # 5) 속지 한 장: 앞면(오른쪽에 놓인 채)과 뒷면(경첩으로 넘어간 왼쪽). 둘 다 노트 줄, 경첩 쪽 골 그늘
    leaf_mask = rounded_mask(size, LEAF, LEAF_RADIUS, square_left=True)
    leaf_face = paper(size, page_color, texture)
    leaf_face = Image.alpha_composite(leaf_face, gutter_shade(size, LEAF[0], GUTTER, toward=1, strength=0.30))
    leaf_face = Image.alpha_composite(leaf_face, ruled(size, LEAF))
    dx, dy, blur, strength = LEAF_SHADOW
    shadow_mask = Image.new("L", size, 0)
    shadow_mask.paste(leaf_mask, (dx, dy))
    shadow_mask = shadow_mask.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: round(v * strength))
    leaf_shadow = Image.new("RGBA", size, SHADOW_COLOR + (0,))
    leaf_shadow.putalpha(shadow_mask)
    leaf_front = Image.alpha_composite(leaf_shadow, masked(leaf_face, leaf_mask))
    leaf_back = mirror_x(shift(leaf_front), hinge)

    layers = {
        "book-base.png": shift(base),
        "cover-front.png": shift(cover_front),
        "cover-inside.png": cover_inside,
        "leaf-front.png": shift(leaf_front),
        "leaf-back.png": leaf_back,
        "shadow-left.png": shadow_left,
    }
    files = {}
    for name, image in layers.items():
        path = OUT / name
        image.resize(EXPORT, Image.LANCZOS).save(path, optimize=True)
        files[name] = {"sha256": hashlib.sha256(path.read_bytes()).hexdigest(), "size": list(EXPORT)}

    # 전경 그림(스플래시 표지)과의 환산: 두 그림의 알파 상자로 배율과 자리를 맞춤
    fg_box = Image.open(FOREGROUND).getchannel("A").getbbox()
    src_box = source.getchannel("A").getbbox()
    px_to_fg = (fg_box[2] - fg_box[0]) / (src_box[2] - src_box[0])
    fg_to_splash = SPLASH_CANVAS / Image.open(FOREGROUND).width
    unit = px_to_fg * fg_to_splash  # 원본 px 하나가 스플래시 288 캔버스의 몇 단위(dp, pt)인지

    origin_x = fg_box[0] * fg_to_splash - src_box[0] * unit  # 원본 x=0이 스플래시 288 캔버스에서 놓이는 자리
    origin_y = fg_box[1] * fg_to_splash - src_box[1] * unit
    closed_center = (src_box[0] + src_box[2]) / 2  # 닫힌 책(그림자 포함) 가운데, 원본 px
    opened_center = ((2 * HINGE_X - BOARD[2]) + src_box[2]) / 2  # 펼친 책(왼쪽 면 ~ 원본 오른쪽 끝) 가운데

    def to_splash_x(px: float) -> float:
        return round(origin_x + px * unit, 2)

    return {
        "source": SOURCE.name,
        "sourceSha256": hashlib.sha256(SOURCE.read_bytes()).hexdigest(),
        "canvasPx": list(CANVAS),
        "exportPx": list(EXPORT),
        "offsetXPx": OFFSET_X,
        "hingeXPx": HINGE_X + OFFSET_X,
        "splash": {
            "note": "스플래시 288 캔버스 단위(dp, pt, 논리 px). 캔버스는 화면 전체 가운데(V150), 왼쪽 위가 (0, 0)",
            "unitPerPx": round(unit, 6),
            "layerRect": [to_splash_x(-OFFSET_X), round(origin_y, 2), round(CANVAS[0] * unit, 2), round(CANVAS[1] * unit, 2)],
            "hingeX": to_splash_x(HINGE_X),
            "closedCenterX": to_splash_x(closed_center),
            "openedCenterX": to_splash_x(opened_center),
            "slideX": round((closed_center - opened_center) * unit, 2),
            "boardRect": [to_splash_x(BOARD[0]), round(origin_y + BOARD[1] * unit, 2),
                          round((BOARD[2] - BOARD[0]) * unit, 2), round((BOARD[3] - BOARD[1]) * unit, 2)],
            "pagesRect": [to_splash_x(PAGES[0]), round(origin_y + PAGES[1] * unit, 2),
                          round((PAGES[2] - PAGES[0]) * unit, 2), round((PAGES[3] - PAGES[1]) * unit, 2)],
            "leafRect": [to_splash_x(LEAF[0]), round(origin_y + LEAF[1] * unit, 2),
                         round((LEAF[2] - LEAF[0]) * unit, 2), round((LEAF[3] - LEAF[1]) * unit, 2)],
        },
        "files": files,
    }


def mirror_x(image: Image.Image, axis: int) -> Image.Image:
    """세로선 x=axis를 축으로 좌우를 뒤집는다(캔버스 크기 그대로)."""
    flipped = image.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    dx = 2 * axis - image.width
    out = Image.new(image.mode, image.size, 0)
    out.paste(flipped, (dx, 0))
    return out


def main() -> None:
    facts = build()
    (OUT / "splash-open.json").write_text(json.dumps(facts, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
