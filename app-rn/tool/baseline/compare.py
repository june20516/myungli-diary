#!/usr/bin/env python3
"""RN 그림을 Flutter 기준 그림과 견주어 다른 정도를 냅니다(계획 3-5-5, M15).

사용: uv run --with pillow --with numpy tool/baseline/compare.py <ios|android> <기준 폴더> <RN 폴더> <결과 폴더> [이름...]

두 그림을 1dp가 한 점인 크기로 줄이고, 점마다 상대 그림의 가까운 자리에서 가장 비슷한 색과 견줍니다. 색이 다른
점이 2x2로 뭉친 것만 셉니다. 글꼴을 그리는 방식과 가장자리 반올림의 차이는 이렇게 걸러지고, 자리와 크기(2dp부터),
글의 차이는 남습니다. 바탕처럼 두 그림에서 모두 색이 고른 면은 따로 엄하게 견주어 작은 색 차이도 잡습니다.

알고 있는 차이는 `allowed-differences.json`에 이유와 함께 있습니다. 목록에 없는 차이가 있으면 종료 코드가 1입니다.
목록의 항목은 그림 전체를 넘기지만, 다음이 있으면 그것만 빼고 나머지는 그대로 견줍니다.
- `only`: `color`면 고른 면의 작은 색 차이만, `shape`면 자리와 모양의 차이만 넘깁니다.
- `skipTop`: 상태 줄 아래로 이만큼(dp). 여는 버튼이 다른 이야기에 씁니다. 열려야 할 것이 열리지 않으면 잡힙니다.
- `untilEnd`: RN 그림의 내용이 끝나는 곳에서 이만큼(dp) 위부터 아래로 모두. 원본이 아래로 늘린 카드에 씁니다.
- `above`: 상태 줄 아래로 이만큼(dp)까지만 견줍니다. 아래를 OS의 자판이 덮은 화면에 씁니다.
결과 폴더에 `report.tsv`(다른 점이 많은 순서)와, 다른 점을 붉게 칠한 `<이름>.png`(기준, RN, 차이)를 둡니다.
"""

import json
import sys
from collections import Counter
from fnmatch import fnmatch
from pathlib import Path

import numpy as np
from PIL import Image

SCALE = {"ios": 3, "android": 2.625}
# 견주지 않는 가장자리(dp): 상태 줄, 홈 표시줄, 에뮬레이터가 가끔 긋는 가장자리 선(README).
TOP = {"ios": 62, "android": 52}
BOTTOM = {"ios": 34, "android": 24}
SIDE = 3
# 글이 가로로 밀려도 되는 거리(dp). iOS는 글자마다 자리가 1/3dp씩 맞춰지고, Android는 RN이 글자 크기를 정수 px로만
# 받아 한 줄이 1.3%까지 넓거나 좁습니다(A183 ⑤). 세로는 두 플랫폼 모두 1dp입니다.
TEXT_SHIFT = {"ios": 2, "android": 5}
# 색의 차이(0~255)가 이보다 크면 다른 점입니다.
COLOR_TOLERANCE = 48
# 고른 면: 둘레 5x5의 색 차이가 1 이하인 점. 여기서는 색이 이보다 크게 다르면 다른 점입니다.
FLAT_REACH = 2
FLAT_COLOR_TOLERANCE = 2
# 고른 면의 다른 점이 이만큼까지는 흐린 글의 얼룩 모양 차이로 봅니다.
FLAT_DOT_LIMIT = 20
# 다른 점이 이만큼까지는 글꼴을 그리는 방식의 차이로 봅니다.
DOT_LIMIT = 60

ALLOWED = Path(__file__).parent / "allowed-differences.json"
CAPTURE_LIST = Path(__file__).parents[2] / ".local/widgetbook-capture/capture-list.tsv"


def load(path: Path, platform: str) -> np.ndarray:
    image = Image.open(path).convert("RGB")
    scale = SCALE[platform]
    size = (round(image.width / scale), round(image.height / scale))
    pixels = np.asarray(image.resize(size, Image.Resampling.BOX), dtype=np.int16)
    return pixels[TOP[platform] : -BOTTOM[platform], SIDE:-SIDE]


def missing(source: np.ndarray, other: np.ndarray, shift: int) -> np.ndarray:
    """`source`의 점 가운데 `other`의 둘레(세로 1dp, 가로 `shift`dp) 안에 비슷한 색이 없는 것."""
    padded = np.pad(other, ((1, 1), (shift, shift), (0, 0)), mode="edge")
    height, width, _ = source.shape
    distances = [
        np.abs(source - padded[dy : dy + height, dx : dx + width]).max(axis=2)
        for dy in range(3)
        for dx in range(2 * shift + 1)
    ]
    return np.min(distances, axis=0) > COLOR_TOLERANCE


def thicker_than_1dp(mask: np.ndarray) -> np.ndarray:
    """다른 점 가운데 2x2로 뭉친 것만. 도형 가장자리의 1px 반올림과 글자 획은 두께가 1dp라 걸러집니다."""
    corner = mask[:-1, :-1] & mask[1:, :-1] & mask[:-1, 1:] & mask[1:, 1:]
    result = np.zeros_like(mask)
    for dy in (0, 1):
        for dx in (0, 1):
            result[dy : dy + corner.shape[0], dx : dx + corner.shape[1]] |= corner
    return result


def is_flat(pixels: np.ndarray) -> np.ndarray:
    reach = FLAT_REACH
    padded = np.pad(pixels, ((reach, reach), (reach, reach), (0, 0)), mode="edge")
    height, width, _ = pixels.shape
    span = range(2 * reach + 1)
    around = np.stack([padded[dy : dy + height, dx : dx + width] for dy in span for dx in span])
    return (around.max(axis=0) - around.min(axis=0)).max(axis=2) <= 1


def recolored(before: np.ndarray, after: np.ndarray) -> np.ndarray:
    """두 그림에서 모두 고른 면인데 색이 다른 점."""
    differs = np.abs(before - after).max(axis=2) > FLAT_COLOR_TOLERANCE
    return thicker_than_1dp(is_flat(before) & is_flat(after) & differs)


def without_allowed(
    moved: np.ndarray, flat: np.ndarray, after: np.ndarray, allowed: dict
) -> tuple[np.ndarray, np.ndarray]:
    """예외가 넘기는 것을 뺀 나머지 다른 점."""
    if not any(key in allowed for key in ("only", "skipTop", "untilEnd", "above")):
        return np.zeros_like(moved), np.zeros_like(flat)
    top, bottom = allowed.get("skipTop", 0), allowed.get("above", len(after))
    if "untilEnd" in allowed:
        differs = np.abs(after - after[-1, 0]).max(axis=2) > FLAT_COLOR_TOLERANCE
        bottom = int(np.flatnonzero(differs.any(axis=1))[-1]) + 1 - allowed["untilEnd"]
    inside = np.zeros_like(moved)
    inside[top:bottom] = True
    covers = allowed.get("only")
    return moved & inside & (covers != "shape"), flat & inside & (covers != "color")


def is_different(moved: np.ndarray, flat: np.ndarray) -> bool:
    return bool(moved.sum() > DOT_LIMIT or flat.sum() > FLAT_DOT_LIMIT)


def marked(pixels: np.ndarray, mask: np.ndarray) -> np.ndarray:
    faded = (pixels // 2 + 127).astype(np.uint8)
    faded[mask] = (230, 0, 0)
    return faded


def load_cases() -> dict[str, str]:
    """카탈로그 그림의 이름(`042`)마다 이야기의 경로. 화면 그림(`today__default`)은 이름이 곧 경로입니다."""
    rows = [line.split("\t") for line in CAPTURE_LIST.read_text().splitlines()]
    return {f"{int(number):03}": path for number, _, path in rows}


def allowance(path: str, platform: str) -> dict | None:
    """알고 있는 차이면 그 항목."""
    for entry in json.loads(ALLOWED.read_text()):
        if platform in entry.get("platforms", [platform]) and any(
            fnmatch(path, f"{case}*") for case in entry["cases"]
        ):
            return entry
    return None


def main() -> None:
    platform, baseline, shots, out = sys.argv[1], *map(Path, sys.argv[2:5])
    names = sys.argv[5:] or sorted(path.stem for path in shots.glob("*.png"))
    out.mkdir(parents=True, exist_ok=True)
    cases = load_cases() if any(name.isdigit() for name in names) else {}
    shift = TEXT_SHIFT[platform]
    rows = []
    for name in names:
        before, after = (load(folder / f"{name}.png", platform) for folder in (baseline, shots))
        allowed = allowance(cases.get(name, name), platform) or {}
        moved = thicker_than_1dp(missing(before, after, shift)) | thicker_than_1dp(missing(after, before, shift))
        flat = recolored(before, after)
        left = without_allowed(moved, flat, after, allowed) if allowed else (moved, flat)
        result = "같음" if not is_different(moved, flat) else "볼 것" if is_different(*left) else "알고 있음"
        rows.append((int(moved.sum()), int(flat.sum()), name, cases.get(name, name), result, allowed.get("reason", "")))
        joined = np.concatenate([before, after, marked(after, moved | flat)], axis=1).astype(np.uint8)
        Image.fromarray(joined).save(out / f"{name}.png")
    rows.sort(reverse=True)
    header = "다른 점\t고른 면의 다른 점\t그림\t이야기\t결과\t예외의 이유\n"
    (out / "report.tsv").write_text(header + "".join("\t".join(map(str, row)) + "\n" for row in rows))
    counts = Counter(result for *_, result, _ in rows)
    unexpected = [row for row in rows if row[4] == "볼 것"]
    print(f"{len(rows)}장: 같음 {counts['같음']}, 알고 있는 차이 {counts['알고 있음']}, 볼 것 {len(unexpected)}")
    for moved, flat, name, case, *_ in unexpected:
        print(f"  {moved}\t{flat}\t{name}\t{case}")
    sys.exit(1 if unexpected else 0)


main()
