"""특별한 날의 안과 모아 보는 판을 한 브라우저에서 모두 찍고 넘침을 잰다(AQ12, #2118).

사용(저장소 루트, 47391 정적 서버를 띄운 뒤): uv run --with playwright==1.63.0 python docs/identity/design/artifacts/2027-01-02-toss-days/shots.py <저장할 폴더> <이름:질의:폭:글자%>...
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "2026-12-29-toss-report"))
from local_browser import launch
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:47391/docs/identity/design/artifacts/2027-01-02-toss-days/index.html"
WIDE = "() => [...document.querySelectorAll('main *')].filter(e => !e.closest('.stickers') && (e.getBoundingClientRect().right > innerWidth + 1 || (e.closest('.board') && e.scrollWidth > e.clientWidth + 1 && !e.querySelector('.from,.through,.to')))).map(e => e.className || e.tagName).slice(0, 6)"
out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    browser = launch(p)
    page = browser.new_page(device_scale_factor=2)
    page.on("pageerror", lambda error: print("오류", error))
    for shot in sys.argv[2:]:
        name, query, width, scale = shot.split(":")
        page.set_viewport_size({"width": int(width), "height": 780})
        page.goto(f"{BASE}?{query}", wait_until="networkidle")
        page.evaluate(f"document.documentElement.style.fontSize = '{scale}%'")
        page.evaluate("document.fonts.ready")
        print(name, page.evaluate("document.documentElement.scrollHeight"), page.evaluate(WIDE))
        page.screenshot(path=out / f"{name}.png", full_page=True)
    browser.close()
