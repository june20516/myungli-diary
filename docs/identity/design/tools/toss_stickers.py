"""토스판 첫머리의 스티커 그림(`web/toss/story/img/`)을 받은 그림에서 만든다(#1989).

소품은 바탕을 걷을 때 가장자리에 남은 마젠타를 지우고 떨어진 점을 버린다. 양은 흰 테두리의 두께를 하나로 맞춘다.
그림을 바꿀 때만 다시 돌린다. 받은 그림은 저장소에 없다.

사용(저장소 루트): uv run --no-project --python 3.12 --with pillow==11.0.0 --with numpy==2.1.3 --with scipy==1.14.1 \
  python docs/identity/design/tools/toss_stickers.py <받은 폴더: props/와 sheep/>
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

OUT = Path(__file__).resolve().parents[1] / "web/toss/story/img"
# 받은 이름 → 쓰는 이름. front~curl은 테두리가 이미 얇고 덧그림의 좌표(sheep.js)와 맞아 자르지 않는다
KEPT_SHEEP = {"front": "front", "side": "chew", "back": "back", "curl": "nap"}
TRIMMED_SHEEP = ("friends", "jump", "star", "trip", "wow")
EDGE = 9  # 남길 흰 테두리(폭 640 그림에서)
SPECK = 60  # 이보다 작은 조각은 버림
TAIL = (124, 354, 268, 498)  # back-plain에서 꼬리의 자리


def rgba(path: Path) -> np.ndarray:
    return np.asarray(Image.open(path).convert("RGBA")).astype(float)


def save(pixels: np.ndarray, name: str) -> None:
    Image.fromarray(pixels.clip(0, 255).round().astype("uint8"), "RGBA").save(OUT / f"{name}.webp", quality=88, method=6)


def cropped(pixels: np.ndarray) -> np.ndarray:
    rows, columns = np.where(pixels[..., 3] > 8)
    return pixels[rows.min() : rows.max() + 1, columns.min() : columns.max() + 1]


def without_specks(alpha: np.ndarray) -> np.ndarray:
    labels, count = ndimage.label(alpha > 128)
    sizes = ndimage.sum(alpha > 128, labels, range(1, count + 1))
    kept = np.isin(labels, [i + 1 for i, size in enumerate(sizes) if size > SPECK])
    return np.where(ndimage.binary_dilation(kept, iterations=2), alpha, 0)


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
        save(clean_prop(rgba(path)), path.stem)
    for given, used in KEPT_SHEEP.items():
        save(rgba(source / f"sheep/{given}.webp"), f"sheep-{used}")
    for pose in TRIMMED_SHEEP:
        pixels = rgba(source / f"sheep/{pose}.webp")
        trimmed = trim_edge(pixels)
        save(trimmed, f"sheep-{pose}")
        print(pose, "테두리", round(white_edge(pixels), 1), "→", round(white_edge(trimmed), 1), trimmed.shape[1], "x", trimmed.shape[0])
    left, top, right, bottom = TAIL
    save(rgba(source / "sheep/back-plain.webp")[top:bottom, left:right], "tail")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
