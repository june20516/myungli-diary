"""appstore_header.py 규격 상수와 결과 그림 검사 (#1495)."""
from __future__ import annotations

import appstore_header as header


def test_size_and_safe_area_are_apple_universal_asset():
    assert header.SIZE == (5244, 2950)
    assert header.SAFE_AREA == (1921, 660, 3323, 1622)
    assert header.VIEWPORT[0] * header.SCALE == header.SIZE[0]
    assert header.VIEWPORT[1] * header.SCALE == header.SIZE[1]


def test_committed_png_meets_spec():
    assert header.OUTPUT.exists()
    assert header.problems() == []


def test_logo_outside_safe_area_is_reported():
    found = header.problems(logo=(1900, 700, 3000, 1000))
    assert any("안전 영역" in line for line in found)


def test_compose_page_uses_source_and_logo():
    html = header.COMPOSE.read_text(encoding="utf-8")
    assert "source.jpg" in html
    assert "../../logo/wordmark.svg" in html
    assert (header.HEADER_DIR / "source.jpg").exists()
