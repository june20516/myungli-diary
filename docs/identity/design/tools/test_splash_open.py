"""스플래시 열림 층 그림(`logo/splash/`)이 자리 값 파일과 맞는지 본다(AQ4 #1690, 결정 V151).

그림을 다시 만드는 일은 numpy가 필요해 `tools/splash_open.py`로 따로 하고, 여기서는 커밋된 결과만 대조한다.
"""
import hashlib
import json
from pathlib import Path

SPLASH = Path(__file__).resolve().parents[1] / "logo" / "splash"
LAYERS = {"shadow-left.png", "book-base.png", "leaf-front.png", "leaf-back.png", "cover-front.png", "cover-inside.png"}


def facts() -> dict:
    return json.loads((SPLASH / "splash-open.json").read_text(encoding="utf-8"))


def test_every_layer_is_listed_with_matching_hash():
    listed = facts()["files"]
    assert set(listed) == LAYERS
    assert {path.name for path in SPLASH.glob("*.png")} == LAYERS
    for name, entry in listed.items():
        assert hashlib.sha256((SPLASH / name).read_bytes()).hexdigest() == entry["sha256"], name
        assert entry["size"] == facts()["exportPx"], name


def test_source_is_the_app_icon_drawing():
    source = SPLASH.parents[0] / "source" / facts()["source"]
    assert hashlib.sha256(source.read_bytes()).hexdigest() == facts()["sourceSha256"]


def test_spec_values_match_visual_identity():
    splash = facts()["splash"]
    text = (SPLASH.parents[1] / "visual-identity.md").read_text(encoding="utf-8")
    left, top, width, height = splash["layerRect"]
    assert f"왼쪽 {left:.2f}, 위 {top:.2f}, 폭 {width:.2f}, 높이 {height:.2f}" in text
    assert f"x = {splash['hingeX']:.2f}" in text
    assert f"{splash['boardRect'][2] * 4:.2f}(표지 판 폭 {splash['boardRect'][2]:.2f} × 4)" in text
    assert f"오른쪽으로 {splash['slideX']:.2f}" in text
