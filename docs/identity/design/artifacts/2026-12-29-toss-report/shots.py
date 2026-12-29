"""시안 페이지를 찍는다. 저장소 루트에서 `python3 -m http.server 47391` 같은 정적 서버를 띄운 뒤 쓴다.

사용: uv run --with playwright==1.63.0 python docs/identity/design/artifacts/2026-12-29-toss-report/shots.py <페이지> <저장할 png> [폭] [선택자]
"""
import sys

from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:47391/docs/identity/design/artifacts/2026-12-29-toss-report/"
page_name, out = sys.argv[1:3]
width = int(sys.argv[3]) if len(sys.argv) > 3 else 1280
selector = sys.argv[4] if len(sys.argv) > 4 else None

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chromium")
    page = browser.new_page(viewport={"width": width, "height": 844}, device_scale_factor=1)
    page.on("console", lambda message: print("console:", message.text))
    page.goto(BASE + page_name, wait_until="networkidle")
    page.wait_for_timeout(2000)
    if selector:
        page.locator(selector).first.screenshot(path=out)
    else:
        page.screenshot(path=out, full_page=True)
    browser.close()
