#!/usr/bin/env python3
"""RN 그림을 Flutter 기준 그림과 견주어 다른 정도를 냅니다(계획 3-5-5, M15).

사용: uv run --with pillow --with numpy tool/baseline/compare.py <ios|android> <기준 폴더> <RN 폴더> <결과 폴더> [이름...]

두 그림을 1dp가 한 점인 크기로 줄이고, 점마다 상대 그림의 둘레 1dp 안에서 가장 비슷한 색과 견줍니다. 글꼴을
그리는 방식의 차이(획의 가장자리, 1dp 안의 자리)는 이렇게 걸러지고, 자리, 크기, 색, 글의 차이는 남습니다.
결과 폴더에 `report.tsv`(다른 점이 많은 순서)와, 다른 점을 붉게 칠한 `<이름>.png`(기준, RN, 차이)를 둡니다.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image

SCALE = {"ios": 3, "android": 2.625}
# 견주지 않는 가장자리(dp): 상태 줄, 홈 표시줄, 에뮬레이터가 가끔 긋는 가장자리 선(README).
TOP = {"ios": 62, "android": 52}
BOTTOM = {"ios": 34, "android": 24}
SIDE = 3
# 색의 차이(0~255)가 이보다 크면 다른 점입니다.
COLOR_TOLERANCE = 48


def load(path: Path, platform: str) -> np.ndarray:
    image = Image.open(path).convert("RGB")
    scale = SCALE[platform]
    size = (round(image.width / scale), round(image.height / scale))
    pixels = np.asarray(image.resize(size, Image.Resampling.BOX), dtype=np.int16)
    return pixels[TOP[platform] : -BOTTOM[platform], SIDE:-SIDE]


def missing(source: np.ndarray, other: np.ndarray) -> np.ndarray:
    """`source`의 점 가운데 `other`의 둘레 1dp 안에 비슷한 색이 없는 것."""
    padded = np.pad(other, ((1, 1), (1, 1), (0, 0)), mode="edge")
    height, width, _ = source.shape
    distances = [
        np.abs(source - padded[dy : dy + height, dx : dx + width]).max(axis=2)
        for dy in range(3)
        for dx in range(3)
    ]
    return np.min(distances, axis=0) > COLOR_TOLERANCE


def marked(pixels: np.ndarray, mask: np.ndarray) -> np.ndarray:
    faded = (pixels // 2 + 127).astype(np.uint8)
    faded[mask] = (230, 0, 0)
    return faded


def main() -> None:
    platform, baseline, shots, out = sys.argv[1], *map(Path, sys.argv[2:5])
    names = sys.argv[5:] or sorted(path.stem for path in shots.glob("[0-9]*.png"))
    out.mkdir(parents=True, exist_ok=True)
    rows = []
    for name in names:
        before, after = (load(folder / f"{name}.png", platform) for folder in (baseline, shots))
        mask = missing(before, after) | missing(after, before)
        rows.append((int(mask.sum()), name))
        joined = np.concatenate([before, after, marked(after, mask)], axis=1).astype(np.uint8)
        Image.fromarray(joined).save(out / f"{name}.png")
    rows.sort(reverse=True)
    (out / "report.tsv").write_text("".join(f"{count}\t{name}\n" for count, name in rows))
    print(f"{len(rows)}장, 다른 점이 없는 그림 {sum(count == 0 for count, _ in rows)}장")


main()
