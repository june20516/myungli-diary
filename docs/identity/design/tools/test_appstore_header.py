"""appstore_header.py 배치 상수와 바탕 계산 검사 (#1495)."""
from __future__ import annotations

import pytest

import appstore_header as header

SEARCH_LEFT = (header.SIZE[0] - round(header.SIZE[1] * 1.5)) // 2  # 3:2 자르기 왼쪽 끝


def test_safe_area_is_apple_universal_asset():
    assert header.SIZE == (5244, 2950)
    assert header.SAFE_AREA == (1921, 660, 3323, 1622)


def test_lockup_fits_safe_area():
    left, _, right, _ = header.SAFE_AREA
    assert header.LOCKUP_WIDTH <= right - left


@pytest.mark.parametrize("scene_id, center_x, angle", header.PANELS)
def test_panels_stay_inside_search_crop(scene_id, center_x, angle):
    half = header.PANEL_WIDTH / 2 + 120  # 기울기로 늘어나는 폭 여유
    assert center_x - half >= SEARCH_LEFT
    assert center_x + half <= header.SIZE[0] - SEARCH_LEFT


def test_hex_rgb():
    assert header.hex_rgb("#eef4ef") == (0xEE, 0xF4, 0xEF)


def test_gradient_runs_from_start_to_end():
    pytest.importorskip("PIL")
    image = header.gradient((400, 200), "#000000", "#ffffff", 160)
    top_left, bottom_right = image.getpixel((0, 0)), image.getpixel((399, 199))
    assert sum(top_left) < 60 and sum(bottom_right) > 700
