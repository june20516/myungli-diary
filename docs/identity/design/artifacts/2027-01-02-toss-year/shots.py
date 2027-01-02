"""새 본문과 파일을 한 브라우저에서 모두 찍고 넘침을 잰다(AQ12, #2118).

사용(저장소 루트, 47391 정적 서버를 띄운 뒤): uv run --with playwright==1.63.0 python docs/identity/design/artifacts/2027-01-02-toss-year/shots.py <저장할 폴더> <이름:질의:폭:글자%>...
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "2026-12-29-toss-report"))
from local_browser import launch
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:47391/docs/identity/design/artifacts/2027-01-02-toss-year/report.html"
WIDE = "() => [...document.querySelectorAll('main *')].filter(e => !e.closest('.stickers, .strip, .pick.gone') && e.getBoundingClientRect().right > innerWidth + 1).map(e => `${e.className || e.tagName} ${e.textContent.slice(0, 20)}`).slice(0, 6)"
out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    browser = launch(p)
    page = browser.new_page(device_scale_factor=1.5)
    page.on("pageerror", lambda error: print("오류", error))
    page.on("console", lambda message: print("  ", message.text))
    for shot in sys.argv[2:]:
        name, query, width, scale = shot.split(":")
        page.set_viewport_size({"width": int(width), "height": 780})
        page.goto(f"{BASE}?{query}", wait_until="networkidle")
        page.wait_for_selector("body[data-ready]", timeout=8000)
        page.evaluate(f"document.documentElement.style.fontSize = '{scale}%'")
        page.evaluate("document.fonts.ready")
        print(name, page.evaluate("document.documentElement.scrollHeight"), page.evaluate(WIDE))
        page.screenshot(path=out / f"{name}.png", full_page=True)
    browser.close()
