"""여러 화면과 상태를 한 장에 모아 찍고, 가로 넘침과 잘린 글을 찾는다. 정적 서버는 shots.py와 같다.

사용: uv run --with playwright==1.63.0 --with pillow==11.0.0 python .../sheet.py <저장할 png> <폭> <글자 배율> <페이지?screen=..&state=..>...
"""
import io
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:47391/docs/identity/design/artifacts/2026-12-29-toss-report/"
OVERFLOW = """() => [...document.querySelectorAll('body *')].filter(e => {
  const r = e.getBoundingClientRect();
  return r.width && !e.closest('svg') && !e.closest('[data-scroll]') && (r.right > innerWidth + 1 || r.left < -1 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline');
}).map(e => e.tagName + '.' + e.className + ' ' + e.textContent.trim().slice(0, 24))"""
out, width, zoom, *targets = sys.argv[1:]
shots = []
with sync_playwright() as p:
    browser = p.chromium.launch(channel="chromium")
    page = browser.new_page(viewport={"width": int(width), "height": 780}, reduced_motion="reduce")
    page.on("pageerror", lambda error: print("오류:", error))
    for target in targets:
        page.goto(BASE + target, wait_until="networkidle")
        page.add_style_tag(content=f"html{{font-size:{float(zoom) * 100}%}} .nav,.dock{{position:static!important}}")
        page.wait_for_timeout(150)
        for problem in page.evaluate(OVERFLOW):
            print(f"넘침 {width} x{zoom} {target}: {problem}")
        shots.append(Image.open(io.BytesIO(page.screenshot(full_page=True))))
    browser.close()
sheet = Image.new("RGB", (sum(s.width + 20 for s in shots), max(s.height for s in shots)), "#b9bcb8")
x = 0
for shot in shots:
    sheet.paste(shot, (x, 0))
    x += shot.width + 20
sheet.save(out)
print("찍음", len(shots), sheet.size)
