"""토스판 스티커 그림(`web/toss/story/img/`)을 받은 그림에서 만든다(#1989, #2036).

소품은 바탕을 걷을 때 가장자리에 남은 마젠타를 지우고 떨어진 점을 버린다. 양은 흰 테두리의 두께를 하나로 맞춘다.
그림을 바꿀 때만 다시 돌린다. 받은 그림은 저장소에 없다.

사용(저장소 루트): uv run --no-project --python 3.12 --with pillow==11.0.0 --with numpy==2.1.3 --with scipy==1.14.1 \
  python docs/identity/design/tools/toss_stickers.py <받은 폴더: props/와 sheep/>
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

OUT = Path(__file__).resolve().parents[1] / "web/toss/story/img"
# 받은 이름 → 쓰는 이름. front~curl은 테두리가 이미 얇고 덧그림의 좌표(sheep.js)와 맞아 자르지 않는다
KEPT_SHEEP = {"front": "front", "side": "chew", "back": "back", "curl": "nap"}
TRIMMED_SHEEP = ("friends", "jump", "star", "trip", "wow", "cheer", "umbrella", "note", "desk", "piggy", "stretch", "look", "walk", "calendar", "wave")
UNUSED_PROPS = {"broom"}  # "미안했던 일 풀기 좋은 날"(AQ12)에는 빗자루보다 부치지 않은 편지가 맞다
EDGE = 9  # 남길 흰 테두리(폭 640 그림에서)
SHADOW = (8, 5, 0.3)  # 양의 그림자: 아래로, 흐림, 진하기. 움직이는 양에 CSS 그림자를 걸면 매번 다시 그려 느리다
NO_PINK = {"lantern", "mugs", "wave"}  # 분홍과 보라가 없는 소품. 안쪽에 갇힌 잔색까지 지운다
# 뛰는 양의 오른팔이 털에서 나오는 곳. 받은 그림에 선이 없어 긋는다
JUMP_ARM = [(392, 339), (399, 343), (403, 351), (401, 361), (403, 371), (410, 378), (419, 380), (425, 384), (426, 392), (431, 399)]
LINE = (76, 42, 29, 255)
SPECK = 60  # 이보다 작은 조각은 버림
TAIL = (124, 354, 268, 498)  # back-plain에서 꼬리의 자리


def rgba(path: Path) -> np.ndarray:
    return np.asarray(Image.open(path).convert("RGBA")).astype(float)


def save(pixels: np.ndarray, name: str) -> None:
    image = Image.fromarray(pixels.clip(0, 255).round().astype("uint8"), "RGBA")
    if name.startswith("sheep-"):
        image = with_shadow(image)
    image.save(OUT / f"{name}.webp", quality=86, alpha_quality=70, method=6)


def cropped(pixels: np.ndarray) -> np.ndarray:
    rows, columns = np.where(pixels[..., 3] > 8)
    return pixels[rows.min() : rows.max() + 1, columns.min() : columns.max() + 1]


def without_specks(alpha: np.ndarray) -> np.ndarray:
    labels, count = ndimage.label(alpha > 128)
    sizes = ndimage.sum(alpha > 128, labels, range(1, count + 1))
    kept = np.isin(labels, [i + 1 for i, size in enumerate(sizes) if size > SPECK])
    return np.where(ndimage.binary_dilation(kept, iterations=2), alpha, 0)


def without_pink(pixels: np.ndarray) -> np.ndarray:
    """마젠타가 섞인 만큼 초록을 올려 무채색으로 바꾸고, 밝은 것은 테두리의 흰색으로 만든다."""
    out = pixels.copy()
    red, green, blue = (out[..., i] for i in range(3))
    tinted = np.minimum(red, blue) - green > 2
    green[tinted] = np.minimum(red, blue)[tinted]
    pale = (out[..., :3].min(axis=2) > 170) & (np.ptp(out[..., :3], axis=2) < 24)
    out[pale, :3] = 255
    return out


def with_shadow(image: Image.Image) -> Image.Image:
    drop, blur, strength = SHADOW
    room = drop + blur * 2 if image.width < 640 else 0  # 덧그림이 있는 네 자세는 둘레가 이미 넉넉하다
    canvas = Image.new("RGBA", (image.width, image.height + room))
    alpha = Image.new("L", canvas.size)
    alpha.paste(image.getchannel("A").point(lambda value: round(value * strength)), (0, drop))
    canvas.paste((42, 18, 64, 255), (0, 0), alpha.filter(ImageFilter.GaussianBlur(blur)))
    clear = Image.new("RGBA", canvas.size)
    clear.paste(image, (0, 0))
    return Image.alpha_composite(canvas, clear)


def smooth(points: list[tuple[float, float]]) -> list[tuple[float, float]]:
    """모서리를 두 번 깎아 둥글린다(Chaikin)."""
    for _ in range(2):
        cut = [((3 * a + c) / 4, (3 * b + d) / 4) for (a, b), (c, d) in zip(points, points[1:])]
        cut2 = [((a + 3 * c) / 4, (b + 3 * d) / 4) for (a, b), (c, d) in zip(points, points[1:])]
        points = [points[0], *(point for pair in zip(cut, cut2) for point in pair), points[-1]]
    return points


def draw_line(pixels: np.ndarray, points: list[tuple[int, int]], width: float) -> np.ndarray:
    """네 배로 그려 줄인다. 끝과 꺾인 곳이 둥글다."""
    big = Image.new("RGBA", (pixels.shape[1] * 4, pixels.shape[0] * 4), (*LINE[:3], 0))
    pen, radius = ImageDraw.Draw(big), width * 2
    scaled = [(x * 4, y * 4) for x, y in smooth(points)]
    pen.line(scaled, fill=LINE, width=round(width * 4), joint="curve")
    for x, y in scaled:
        pen.ellipse((x - radius, y - radius, x + radius, y + radius), fill=LINE)
    base = Image.fromarray(pixels.clip(0, 255).round().astype("uint8"), "RGBA")
    return np.asarray(Image.alpha_composite(base, big.resize(base.size, Image.LANCZOS))).astype(float)


def clean_prop(pixels: np.ndarray) -> np.ndarray:
    """가장자리에서 초록보다 빨강과 파랑이 함께 센 만큼을 마젠타로 보고 뺀다."""
    out = pixels.copy()
    out[..., 3] = without_specks(pixels[..., 3])
    near_edge = ndimage.distance_transform_edt(out[..., 3] > 128) < 14
    spill = np.clip(np.minimum(pixels[..., 0], pixels[..., 2]) - pixels[..., 1] - 6, 0, None) * near_edge
    out[..., 0] -= spill
    out[..., 2] -= spill
    return cropped(out)


def white_edge(pixels: np.ndarray) -> float:
    """바깥에서 첫 어두운 선까지의 거리 가운데 값. 흰 테두리의 두께다."""
    depth = ndimage.distance_transform_edt(pixels[..., 3] > 128)
    dark = (pixels[..., :3].sum(axis=2) < 330) & (depth > 0)
    outline = dark & (ndimage.distance_transform_edt(~dark) == 0)
    return float(np.percentile(depth[outline], 5))


def trim_edge(pixels: np.ndarray) -> np.ndarray:
    depth = ndimage.distance_transform_edt(pixels[..., 3] > 128)
    out = pixels.copy()
    cut = max(0.0, white_edge(pixels) - EDGE)
    out[..., 3] = np.minimum(pixels[..., 3], np.clip(depth - cut, 0, 1) * 255)
    return cropped(out)


def main(source: Path) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for path in sorted((source / "props").glob("*.webp")):
        if path.stem in UNUSED_PROPS:
            continue
        cleaned = clean_prop(rgba(path))
        save(without_pink(cleaned) if path.stem in NO_PINK else cleaned, path.stem)
    for given, used in KEPT_SHEEP.items():
        save(rgba(source / f"sheep/{given}.webp"), f"sheep-{used}")
    for pose in TRIMMED_SHEEP:
        pixels = rgba(source / f"sheep/{pose}.webp")
        trimmed = trim_edge(pixels)
        if pose == "jump":
            trimmed = draw_line(trimmed, JUMP_ARM, 7)
        save(trimmed, f"sheep-{pose}")
        print(pose, "테두리", round(white_edge(pixels), 1), "→", round(white_edge(trimmed), 1), trimmed.shape[1], "x", trimmed.shape[0])
    left, top, right, bottom = TAIL
    save(rgba(source / "sheep/back-plain.webp")[top:bottom, left:right], "tail")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
