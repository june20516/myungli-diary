"""여러 화면과 상태를 한 장에 모아 찍고, 가로 넘침과 잘린 글을 찾는다. 정적 서버는 shots.py와 같다.

브라우저 하나로 모든 폭과 글자 배율을 찍는다. 찍을 것을 모아 한 번에 돌린다.
사용: uv run --with playwright==1.63.0 --with pillow==11.0.0 python .../sheet.py <저장할 이름> <폭,폭> <배율,배율> <페이지?screen=..&state=..>...
그림은 <저장할 이름>-<폭>-<배율>.png로 저장한다.
"""
import io
import sys

from local_browser import BASE, launch
from PIL import Image
from playwright.sync_api import sync_playwright

OVERFLOW = """() => [...document.querySelectorAll('body *')].filter(e => {
  const r = e.getBoundingClientRect();
  return r.width && !e.closest('svg') && !e.closest('[data-scroll]') && (r.right > innerWidth + 1 || r.left < -1 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline');
}).map(e => e.tagName + '.' + e.className + ' ' + e.textContent.trim().slice(0, 24))"""
GAP = 20


def shoot(page, target, width, zoom):
    page.goto(BASE + target, wait_until="networkidle")
    page.add_style_tag(content=f"html{{font-size:{float(zoom) * 100}%}} .nav,.dock{{position:static!important}}")
    page.wait_for_timeout(150)
    for problem in page.evaluate(OVERFLOW):
        print(f"넘침 {width} x{zoom} {target}: {problem}")
    return Image.open(io.BytesIO(page.screenshot(full_page=True)))


def join(shots):
    sheet = Image.new("RGB", (sum(shot.width + GAP for shot in shots), max(shot.height for shot in shots)), "#b9bcb8")
    x = 0
    for shot in shots:
        sheet.paste(shot, (x, 0))
        x += shot.width + GAP
    return sheet


out, widths, zooms, *targets = sys.argv[1:]
with sync_playwright() as p:
    browser = launch(p)
    page = browser.new_page(reduced_motion="reduce")
    page.on("pageerror", lambda error: print("오류:", error))
    for width in widths.split(","):
        page.set_viewport_size({"width": int(width), "height": 726})
        for zoom in zooms.split(","):
            sheet = join([shoot(page, target, width, zoom) for target in targets])
            sheet.save(f"{out}-{width}-{zoom}.png")
            print("찍음", len(targets), width, zoom, sheet.size)
    browser.close()
