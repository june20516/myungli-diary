"""셀프 테스트 v2 첫 주소 링크 미리보기 그림(og:image 1200x630)을 만든다(AQ2, F11, V149).

문장은 writing 생성 원고(`docs/identity/writing/generated/social/<v2 id>/ko.json`)에서 읽고,
소품과 결과 그림은 design 계약 폴더(`web/quiz/<테스트>/`)에서 읽어 브라우저로 그린 뒤 JPEG로 찍는다.
원고의 시작 문구(신년 목표 startYear, startTitle, startMeta / 신년 취미 title, startDesc)가 바뀌면 다시 돌린다.

사용(저장소 루트, 글꼴을 Google Fonts와 jsDelivr에서 받으므로 인터넷 필요):
  uv run --with playwright python docs/identity/design/artifacts/2026-12-09-aq2-og-start/build.py
결과: docs/identity/design/web/quiz/<테스트>/og-start.jpg, 같은 폴더 시안 index.html(두 그림을 나란히)
"""
from __future__ import annotations

import functools
import html
import http.server
import json
import threading
from pathlib import Path

REPO = Path(__file__).resolve().parents[5]
HERE = Path(__file__).resolve().parent
QUIZ = "docs/identity/design/web/quiz"
COPY = "docs/identity/writing/generated/social"
PORT = 47393  # 흔한 포트를 피함(quiz_fit.py 47391과도 다름)
WIDTH, HEIGHT = 1200, 630
QUALITY = 88

# 신년 목표: 대상과 색이 서로 다른 세 장(결승선, 여행 셀카, 밤 모닥불). 신년 취미: 시작 화면과 같은 세 장
RESOLUTION_PHOTOS = ("body-godsaeng", "travel-proof", "people-routine")
HOBBY_PHOTOS = ("hiking", "knitting", "wine")

FONTS = (
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gaegu:wght@700&family=Gowun+Dodum&display=block">'
    '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/static/pretendard.css">'
)

STYLE = """
* { box-sizing: border-box; margin: 0; }
body { background: #ddd; display: flex; flex-direction: column; gap: 24px; padding: 24px; }
.frame { position: relative; width: 1200px; height: 630px; overflow: hidden; word-break: keep-all; text-wrap: balance; }
.abs { position: absolute; }

/* 신년 목표: B1 쪽지 톤(크림 종이, 폴라로이드, 포스트잇, 마스킹 테이프) */
#resolution { background: #f8f4ea url(/QUIZ/new-year-resolution/props/paper.webp) 0 0 / 512px; color: #2b2523; font-family: "Gowun Dodum"; }
#resolution .pol { background: #fffef9; padding: 12px 12px 36px; width: 252px;
  box-shadow: 0 2px 3px rgb(60 40 20 / .12), 0 16px 28px -10px rgb(60 40 20 / .3); }
#resolution .pol img { display: block; width: 100%; aspect-ratio: 3 / 4; object-fit: cover; }
#resolution .tape { width: 96px; height: 28px; background-size: 100% 100%; opacity: .92; }
#resolution .note { left: 610px; top: 64px; width: 540px; height: 430px; transform: rotate(1.4deg);
  border: 64px solid transparent; border-image: url(/QUIZ/new-year-resolution/props/note-yellow.webp) 118 fill / 64px stretch; }
#resolution .in { margin: -12px -18px 0 -22px; }
#resolution .year { font: 700 40px/1.1 Gaegu; color: #e5484d; }
#resolution .title { position: relative; font: 700 92px/1.04 Gaegu; margin-top: 10px; }
#resolution .title span { display: block; }
#resolution .title span:last-child { position: relative; display: inline-block; }
#resolution .title svg { position: absolute; left: -6px; bottom: -14px; width: calc(100% + 12px); height: 26px; overflow: visible; }
#resolution .title path { fill: none; stroke: #e5484d; stroke-width: 5; stroke-linecap: round; }
#resolution .meta { left: 690px; top: 500px; transform: rotate(-3deg); font: 700 32px/1 Gaegu; padding: 14px 46px 12px;
  border: 0 solid transparent; border-width: 0 34px; border-image: url(/QUIZ/new-year-resolution/props/tape-yellow.webp) 0 60 fill / 0 34px stretch; }
#resolution .by { left: 64px; bottom: 28px; display: flex; align-items: center; gap: 12px; font-size: 23px; color: #6b5f5a; }
#resolution .by img { width: 40px; height: 40px; border-radius: 22%; }

/* 신년 취미: 새해 다이어리 한 장(줄 친 종이, 테이프로 붙인 사진) */
#hobby { background: #ffffff repeating-linear-gradient(transparent 0 55px, #dededc 55px 56px); color: #2b2b2a; font-family: "Gowun Dodum"; }
#hobby::before { content: ""; position: absolute; left: 470px; top: 0; bottom: 0; width: 2px; background: #e8bbb4; }
#hobby .photo { background: #fff; padding: 10px 10px 12px; width: 236px; box-shadow: 0 2px 4px rgb(43 43 42 / .12), 0 14px 28px -10px rgb(43 43 42 / .28); }
#hobby .photo img { display: block; width: 100%; aspect-ratio: 4 / 5; object-fit: cover; object-position: 50% 30%; }
#hobby .tape { width: 92px; height: 27px; }
#hobby .sage { background: rgb(184 206 188 / .72); }
#hobby .coral { background: rgb(232 187 180 / .72); }
#hobby .text { left: 520px; right: 72px; top: 112px; }
#hobby .head { font-size: 28px; line-height: 56px; color: #6e6e6c; }
#hobby .title { font-size: 76px; line-height: 112px; margin-top: 0; }
#hobby .desc { font-size: 32px; line-height: 56px; margin-top: 56px; }
#hobby .by { left: 520px; bottom: 44px; display: flex; align-items: center; gap: 12px; font: 600 24px Pretendard; color: #47634c; }
#hobby .by img { width: 40px; height: 40px; border-radius: 22%; }
"""

UNDERLINE = '<svg viewBox="0 0 100 10" preserveAspectRatio="none"><path d="M2 6 C 30 2, 60 9, 98 4" vector-effect="non-scaling-stroke"/></svg>'


def esc(text: str) -> str:
    return html.escape(text, quote=True)


def resolution_frame(ui: dict) -> str:
    first, second = ui["startTitle"].split("/")
    photo = lambda rid: f"/{QUIZ}/new-year-resolution/results/{rid}.webp"  # noqa: E731
    tape = lambda color, x, y, r: (  # noqa: E731
        f'<span class="abs tape" style="left:{x}px;top:{y}px;transform:rotate({r}deg);'
        f'background-image:url(/{QUIZ}/new-year-resolution/props/tape-{color}.webp)"></span>')
    a, b, c = RESOLUTION_PHOTOS
    return f"""
<div class="frame" id="resolution">
  <figure class="abs pol" style="left:52px;top:150px;transform:rotate(-9deg)"><img src="{photo(a)}" alt=""></figure>
  <figure class="abs pol" style="left:338px;top:128px;transform:rotate(8deg)"><img src="{photo(c)}" alt=""></figure>
  <figure class="abs pol" style="left:196px;top:70px;transform:rotate(-2deg)"><img src="{photo(b)}" alt=""></figure>
  {tape("yellow", 126, 140, -10)}{tape("mint", 418, 120, 9)}{tape("coral", 276, 58, -3)}
  <div class="abs note"><div class="in">
    <p class="year">{esc(ui["startYear"])}</p>
    <h1 class="title"><span>{esc(first)}</span><span>{esc(second)}{UNDERLINE}</span></h1>
  </div></div>
  <img class="abs" src="/{QUIZ}/new-year-resolution/props/star.webp" alt="" style="left:1090px;top:40px;width:76px;transform:rotate(12deg)">
  <img class="abs" src="/{QUIZ}/new-year-resolution/props/heart.webp" alt="" style="left:40px;top:118px;width:52px;transform:rotate(-14deg)">
  <span class="abs meta">{esc(ui["startMeta"])}</span>
  <img class="abs" src="/{QUIZ}/new-year-resolution/props/pencil.webp" alt="" style="left:350px;top:520px;width:200px;transform:rotate(-8deg)">
  <p class="abs by"><img src="/docs/identity/design/logo/icon-small.png" alt="">명리일기</p>
</div>"""


def hobby_frame(ui: dict) -> str:
    photo = lambda rid: f"/{QUIZ}/new-year-hobby/results/{rid}.webp"  # noqa: E731
    a, b, c = HOBBY_PHOTOS
    return f"""
<div class="frame" id="hobby">
  <figure class="abs photo" style="left:40px;top:120px;transform:rotate(-7deg)"><img src="{photo(a)}" alt=""></figure>
  <figure class="abs photo" style="left:226px;top:150px;transform:rotate(8deg)"><img src="{photo(c)}" alt=""></figure>
  <figure class="abs photo" style="left:128px;top:70px;transform:rotate(2deg)"><img src="{photo(b)}" alt=""></figure>
  <span class="abs tape sage" style="left:192px;top:58px;transform:rotate(-24deg)"></span>
  <span class="abs tape coral" style="left:300px;top:62px;transform:rotate(22deg)"></span>
  <div class="abs text">
    <p class="head">{esc(ui["resultHeader"])}</p>
    <h1 class="title">{esc(ui["title"])}</h1>
    <p class="desc">{esc(ui["startDesc"])}</p>
  </div>
  <p class="abs by"><img src="/docs/identity/design/logo/icon-small.png" alt="">명리일기</p>
</div>"""


def page() -> str:
    res = json.loads((REPO / COPY / "new-year-resolution-v2/ko.json").read_text(encoding="utf-8"))["ui"]
    hob = json.loads((REPO / COPY / "new-year-hobby-v2/ko.json").read_text(encoding="utf-8"))["ui"]
    style = STYLE.replace("/QUIZ/", f"/{QUIZ}/")
    return (f'<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>v2 첫 주소 og 그림</title>{FONTS}'
            f"<style>{style}</style></head><body>{resolution_frame(res)}{hobby_frame(hob)}</body></html>")


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args: object) -> None:
        pass


def main() -> None:
    from playwright.sync_api import sync_playwright

    (HERE / "index.html").write_text(page(), encoding="utf-8")
    server = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), functools.partial(QuietHandler, directory=str(REPO)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            tab = browser.new_page(viewport={"width": 1300, "height": 1400}, device_scale_factor=1)
            tab.goto(f"http://127.0.0.1:{PORT}/{HERE.relative_to(REPO)}/index.html", wait_until="networkidle")
            tab.evaluate("document.fonts.ready")
            tab.wait_for_function("[...document.images].every(i => i.complete && i.naturalWidth > 0)")
            for frame, test in (("resolution", "new-year-resolution"), ("hobby", "new-year-hobby")):
                out = REPO / QUIZ / test / "og-start.jpg"
                tab.locator(f"#{frame}").screenshot(path=str(out), type="jpeg", quality=QUALITY)
                print(out.relative_to(REPO), out.stat().st_size // 1024, "KB")
            browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
