"""스플래시 열림 애니메이션 시안을 만든다(AQ4 #1690, D157 ⑦ 개정, AQ4-R3).

`tools/splash_open.py`로 책 층 그림 4장과 자리 값(`logo/splash/splash-open.json`)을 만든 뒤, 시안용으로 줄인 층과
`index.html`(CSS 3D: perspective, rotateY, backface-visibility)을 이 폴더에 쓴다. 시간과 곡선은 토큰 파일에서 읽고,
원근 값은 Flutter에서 쓸 값과 같은 식(판 폭의 PERSPECTIVE_RATIO배)이다.

사용(저장소 루트):
  uv run --with pillow==11.0.0 --with numpy==2.1.3 python docs/identity/design/artifacts/2026-12-10-aq4-splash-open/build.py
결과: 같은 폴더 index.html과 layers/*.png, 정적 표지 foreground.png
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
DESIGN = HERE.parents[1]
sys.path.insert(0, str(DESIGN / "tools"))
import splash_open  # noqa: E402

TOKENS = DESIGN / "tokens"
LAYER_WIDTH = 1024  # 시안용으로 층을 줄임(내보낸 1536 → 1024)
GROW_SCALE = 1.5  # 커짐 배율(닫힌 책 약 112 → 169dp, 펼친 책 약 293dp로 360dp 화면 안)
PERSPECTIVE_RATIO = 4  # 원근 거리 = 판 폭 × 4(그리는 크기 기준)
NATIVE_HOLD_MS = 400  # 시안에서 정적 네이티브 스플래시를 흉내 내는 시간(실제로는 OS가 정함)
LAYERS = ("shadow-left.png", "book-base.png", "cover-front.png", "cover-inside.png", "leaf-front.png", "leaf-back.png")
LEAF_STARTS_MS = (260, 380)  # 표지가 넘어가기 시작한 뒤 속지 두 장이 떠나는 때(촤르르 이어 넘어감)


def token_values() -> dict:
    primitive = json.loads((TOKENS / "primitive.tokens.json").read_text(encoding="utf-8"))
    light = json.loads((TOKENS / "color.light.tokens.json").read_text(encoding="utf-8"))
    dark = json.loads((TOKENS / "color.dark.tokens.json").read_text(encoding="utf-8"))
    motion = primitive["motion"]

    def duration(name: str) -> int:
        return motion["duration"][name]["$value"]["value"]

    def easing(name: str) -> list[float]:
        return motion["easing"][name]["$value"]

    def resolve(tree: dict, path: str) -> str:
        node = tree
        for part in path.split("."):
            node = node[part]
        value = node["$value"]
        if isinstance(value, str) and value.startswith("{"):
            return resolve(primitive, value.strip("{}"))
        return value["hex"] if isinstance(value, dict) else value

    return {
        "grow": {"ms": duration("long"), "easing": easing("enter")},
        "open": {"ms": duration("open"), "easing": easing("standard")},
        "leaf": {"ms": duration("long"), "easing": easing("standard"), "starts": list(LEAF_STARTS_MS)},
        "seep": {"ms": duration("medium"), "easing": easing("seep")},
        "bg": {"light": resolve(light, "color.bg.base"), "dark": resolve(dark, "color.bg.base")},
        "sheet": {"light": resolve(light, "color.bg.sheet"), "dark": resolve(dark, "color.bg.sheet")},
    }


def main() -> None:
    facts = splash_open.build()
    (splash_open.OUT / "splash-open.json").write_text(json.dumps(facts, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    layer_dir = HERE / "layers"
    layer_dir.mkdir(exist_ok=True)
    for name in LAYERS:
        image = Image.open(splash_open.OUT / name)
        height = round(image.height * LAYER_WIDTH / image.width)
        image.resize((LAYER_WIDTH, height), Image.LANCZOS).save(layer_dir / name, optimize=True)
    foreground = Image.open(splash_open.FOREGROUND)
    foreground.resize((576, 576), Image.LANCZOS).save(HERE / "foreground.png", optimize=True)

    config = {
        "splash": facts["splash"],
        "growScale": GROW_SCALE,
        "perspective": round(facts["splash"]["boardRect"][2] * PERSPECTIVE_RATIO, 2),
        "nativeHoldMs": NATIVE_HOLD_MS,
        **token_values(),
    }
    html = TEMPLATE.replace("__CONFIG__", json.dumps(config, ensure_ascii=False))
    (HERE / "index.html").write_text(html, encoding="utf-8")


TEMPLATE = """<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>스플래시 열림 애니메이션 시안</title>
<meta name="claude:search" content="명리일기 앱 스플래시 열림 애니메이션 시안입니다. 폰 화면 틀 안에서 초록 천 표지의 공책이 조금 커진 뒤 표지가 책등을 축으로 넘어가며 펼쳐지고 다음 화면이 스며듭니다. 다시 재생, 0.25배 느리게 보기, 라이트와 다크, 동작 줄이기 모습을 버튼으로 바꿔 봅니다.">
<style>
  :root { color-scheme: light; }
  body { margin: 0; min-height: 100vh; display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 24px;
         background: #8a8a8a; font: 14px/1.5 -apple-system, "Pretendard", sans-serif; color: #fff; box-sizing: border-box; }
  .controls { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
  .controls button { font: inherit; padding: 8px 14px; border-radius: 10px; border: 0; background: #2f2f2f; color: #fff; cursor: pointer; }
  .controls button[aria-pressed="true"] { background: #47634c; }
  .phone { position: relative; width: 360px; height: 780px; border-radius: 28px; overflow: hidden; box-shadow: 0 8px 32px rgba(0,0,0,.25); }
  .canvas { position: absolute; width: 288px; height: 288px; left: calc(50% - 144px); top: calc(50% - 144px); transform-origin: 144px 144px; }
  .slide { position: absolute; inset: 0; }
  .layer { position: absolute; pointer-events: none; }
  .cover { position: absolute; transform-style: preserve-3d; }
  .face { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
  .face img, .layer img { width: 100%; height: 100%; display: block; }
  .shade { position: absolute; }
  .native { position: absolute; width: 288px; height: 288px; left: calc(50% - 144px); top: calc(50% - 144px); }
  .next { position: absolute; inset: 0; opacity: 0; padding: 64px 20px 0; box-sizing: border-box; }
  .next .bar { height: 24px; width: 72px; border-radius: 6px; margin-bottom: 24px; }
  .next .card { height: 120px; border-radius: 16px; margin-bottom: 16px; }
  .note { max-width: 560px; color: #f4f4f4; font-size: 13px; }
  .time { font-variant-numeric: tabular-nums; }
</style>
</head>
<body>
  <div class="controls">
    <button id="play">다시 재생</button>
    <button id="slow" aria-pressed="false">느리게 0.25배</button>
    <button id="theme" aria-pressed="false">다크</button>
    <button id="reduce" aria-pressed="false">동작 줄이기</button>
  </div>
  <div class="phone" id="phone">
    <img class="native" id="native" src="foreground.png" alt="">
    <div class="canvas" id="canvas">
      <div class="slide" id="slide">
        <div class="layer" id="shadowLeft"><img src="layers/shadow-left.png" alt=""></div>
        <div class="layer" id="base"><img src="layers/book-base.png" alt=""></div>
        <div class="shade" id="shade"></div>
        <div class="cover" id="leaf2">
          <div class="face"><img src="layers/leaf-front.png" alt=""></div>
          <div class="face back"><img src="layers/leaf-back.png" alt=""></div>
        </div>
        <div class="cover" id="leaf1">
          <div class="face"><img src="layers/leaf-front.png" alt=""></div>
          <div class="face back"><img src="layers/leaf-back.png" alt=""></div>
        </div>
        <div class="cover" id="cover">
          <div class="face"><img src="layers/cover-front.png" alt=""></div>
          <div class="face back"><img src="layers/cover-inside.png" alt=""></div>
        </div>
      </div>
    </div>
    <div class="next" id="next"><div class="bar"></div><div class="card"></div><div class="card"></div></div>
  </div>
  <div class="note">
    <div class="time" id="time"></div>
    정적 네이티브 스플래시(시안은 <span id="hold"></span>ms로 흉내) → 커짐 → 표지가 넘어가고 속지 두 장이 이어 넘어감 → 다음 화면이 스밈. 진입 계산이 더 늦으면 펼친 채 기다린 뒤 스밉니다.
    동작 줄이기면 정적 표지 그대로 있다가 다음 화면이 투명도만으로 나타납니다. 다음 화면은 자리 표시용 빈 카드입니다.
  </div>
<script>
const C = __CONFIG__;
const S = C.splash;
const $ = (id) => document.getElementById(id);
document.getElementById("hold").textContent = C.nativeHoldMs;

function bezier([x1, y1, x2, y2]) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t;
  const sy = (t) => ((ay * t + by) * t + cy) * t;
  const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    let t = x;
    for (let i = 0; i < 8; i++) { const e = sx(t) - x; const d = dx(t); if (Math.abs(e) < 1e-6 || d === 0) break; t -= e / d; }
    return sy(Math.min(1, Math.max(0, t)));
  };
}
const ease = { grow: bezier(C.grow.easing), open: bezier(C.open.easing), leaf: bezier(C.leaf.easing), seep: bezier(C.seep.easing) };

function place(el, [x, y, w, h]) { Object.assign(el.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" }); }
const layerRect = S.layerRect;
const FLIPS = [
  { id: "cover", start: 0, ms: C.open.ms, ease: ease.open },
  { id: "leaf1", start: C.leaf.starts[0], ms: C.leaf.ms, ease: ease.leaf },
  { id: "leaf2", start: C.leaf.starts[1], ms: C.leaf.ms, ease: ease.leaf },
];
const OPEN_MS = Math.max(...FLIPS.map((f) => f.start + f.ms));
for (const id of ["shadowLeft", "base", ...FLIPS.map((f) => f.id)]) place($(id), layerRect);
const hingeInLayer = S.hingeX - layerRect[0];
for (const el of document.querySelectorAll(".cover, .face.back")) el.style.transformOrigin = hingeInLayer + "px 50%";
for (const el of document.querySelectorAll(".face.back")) el.style.transform = "rotateY(180deg)";
const pages = S.pagesRect;
place($("shade"), pages);

let dark = false, slow = false, reduce = false, start = 0;
function theme() {
  const key = dark ? "dark" : "light";
  $("phone").style.background = C.bg[key];
  for (const el of document.querySelectorAll(".next .bar, .next .card")) el.style.background = C.sheet[key];
  $("next").style.background = C.bg[key];
}

const T0 = C.nativeHoldMs, T1 = T0 + C.grow.ms, T2 = T1 + OPEN_MS, T3 = T2 + C.seep.ms;
function clamp01(v) { return Math.min(1, Math.max(0, v)); }

function frame(now) {
  const t = (now - start) * (slow ? 0.25 : 1);
  $("time").textContent = Math.round(t) + "ms";
  const native = t < T0;
  $("native").style.display = native ? "block" : "none";
  $("canvas").style.display = native ? "none" : "block";
  if (reduce) {
    $("native").style.display = "block";
    $("canvas").style.display = "none";
    const k = clamp01((t - T2) / C.seep.ms);
    $("next").style.opacity = k;
    $("next").style.filter = "none";
  } else {
    const g = ease.grow(clamp01((t - T0) / C.grow.ms));
    const scale = 1 + (C.growScale - 1) * g;
    $("canvas").style.transform = `scale(${scale})`;
    let shade = 0, coverAngle = 0;
    FLIPS.forEach((f, order) => {
      const angle = 180 * f.ease(clamp01((t - T1 - f.start) / f.ms));
      const el = $(f.id);
      el.style.transform = `perspective(${C.perspective}px) rotateY(${-angle}deg)`;
      // 오른쪽에 있을 때는 표지가 맨 위, 넘어간 뒤에는 나중에 넘어간 장이 맨 위
      el.style.zIndex = angle > 90 ? 10 + order : 10 - order;
      // filter를 3D 요소 자체에 걸면 면 숨김(backface)이 깨지므로 면 안 그림에만 건다
      for (const img of el.querySelectorAll("img")) img.style.filter = `brightness(${1 - 0.12 * Math.sin(angle * Math.PI / 180)})`;
      shade = Math.max(shade, 0.22 * Math.sin(angle * Math.PI / 180));
      if (order === 0) coverAngle = angle;
    });
    $("slide").style.transform = `translateX(${S.slideX * coverAngle / 180}px)`;
    $("shadowLeft").style.opacity = clamp01((coverAngle - 150) / 30);  // 표지가 거의 내려앉을 때만
    $("shade").style.background = `linear-gradient(90deg, rgba(40,32,24,${shade}) 0%, rgba(40,32,24,0) 70%)`;
    const k = ease.seep(clamp01((t - T2) / C.seep.ms));
    $("next").style.opacity = k;
    $("next").style.filter = `blur(${8 * (1 - k)}px)`;
  }
  if (t < T3 + 600) requestAnimationFrame(frame);
}
function play() { start = performance.now(); requestAnimationFrame(frame); }
function toggle(id, apply) { const b = $(id); const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", on); apply(on); play(); }
$("play").onclick = play;
$("slow").onclick = () => toggle("slow", (on) => { slow = on; });
$("theme").onclick = () => toggle("theme", (on) => { dark = on; theme(); });
$("reduce").onclick = () => toggle("reduce", (on) => { reduce = on; });
theme();
play();
</script>
</body>
</html>
"""

if __name__ == "__main__":
    main()
