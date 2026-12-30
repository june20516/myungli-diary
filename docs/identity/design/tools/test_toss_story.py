"""토스판 첫머리의 그림(web/toss/story/picture.js): 양이 무대 안에 서는지 봅니다."""
import json
import pathlib
import re
import shutil
import subprocess

import pytest

from landing_shots import webp_size

STORY = pathlib.Path(__file__).resolve().parents[1] / "web/toss/story"
PICTURE = STORY / "picture.js"
POSES = {path.stem.removeprefix("sheep-"): path for path in STORY.glob("img/sheep-*.webp")}

SCENES = """
const { pictureOf } = await import(process.argv[1]);
const poses = JSON.parse(process.argv[2]);
const counts = [undefined, 1, 2, 5, 11, 22, 60, 140];
const props = (count) => Array(count).fill("cup");
const scenes = [
  ...poses.flatMap((sheep) => counts.map((count) => ({ kind: "tag", prop: "cup", sheep, count }))),
  ...[0, 2, 3, 6].map((count) => ({ kind: "end", props: props(count) })),
  { kind: "best", prop: "cup", weekday: "수요일" },
];
console.log(JSON.stringify(scenes.map((scene) => ({ scene, stickers: pictureOf(scene) }))));
"""


def ratios() -> dict[str, float]:
    table = re.search(r"const SHEEP_RATIO = \{(.*?)\};", PICTURE.read_text(encoding="utf-8"), re.S).group(1)
    return {pose: float(ratio) for pose, ratio in re.findall(r"(\w+): ([\d.]+)", table)}


def test_ratio_table_matches_the_pictures():
    table = ratios()
    assert set(table) == set(POSES)
    for pose, path in POSES.items():
        width, height = webp_size(path)
        assert table[pose] == pytest.approx(height / width, abs=0.002), pose


@pytest.mark.skipif(shutil.which("node") is None, reason="node가 없음")
def test_sheep_stands_inside_the_stage_and_props_keep_clear():
    command = ["node", "--input-type=module", "-e", SCENES, PICTURE.as_uri(), json.dumps(sorted(POSES))]
    scenes = json.loads(subprocess.run(command, capture_output=True, text=True, check=True).stdout)
    table = ratios()
    for item in scenes:
        scene, stickers = item["scene"], item["stickers"]
        sheep = next(sticker for sticker in stickers if "sheep" in sticker)
        assert sheep["y"] >= 0 and sheep["y"] + sheep["width"] * table[sheep["sheep"]] <= 98.01, scene
        if not scene.get("count"):
            continue
        props = [sticker for sticker in stickers if "prop" in sticker]
        assert len(props) == scene["count"]
        for prop in props:
            beside = prop["x"] + prop["width"] <= sheep["x"] + 0.01
            above = prop["y"] + prop["width"] <= sheep["y"] + 0.01
            assert beside or above, scene
