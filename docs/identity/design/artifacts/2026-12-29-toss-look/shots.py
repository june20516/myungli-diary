"""선과 색을 입힌 나머지 화면을 한 장에 모아 찍는다(AQ9, #1989). 사용: 47391 서버를 띄운 뒤 ... shots.py <저장할 폴더>"""
import io
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "2026-12-29-toss-report"))
from local_browser import launch
from PIL import Image
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:47391/docs/identity/design/artifacts/2026-12-29-toss-look/"
VIEWS = ["buy.html?screen=home", "buy.html?screen=home&state=resume", "buy.html?screen=birth&state=filled", "buy.html?screen=confirm&state=ready", "after.html?screen=making", "after.html?screen=making&state=done", "after.html?screen=making&state=failed", "after.html?screen=list", "after.html?screen=same", "after.html?screen=delete", "save.html?screen=save", "save.html?screen=image"]
out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    browser = launch(p)
    page = browser.new_page(viewport={"width": 390, "height": 780})
    page.on("pageerror", lambda error: print("오류", error))
    sheet = Image.new("RGB", (6 * 400, 2 * 790), "#888")
    for i, view in enumerate(VIEWS):
        page.goto(BASE + view, wait_until="networkidle")
        page.wait_for_timeout(300)
        print(view, "가로 넘침", page.evaluate("document.documentElement.scrollWidth - innerWidth"))
        sheet.paste(Image.open(io.BytesIO(page.screenshot())).convert("RGB"), (i % 6 * 400, i // 6 * 790))
        if i == 0:
            page.add_style_tag(content=".nav,.dock{position:static!important}")
            page.screenshot(path=out / "home-full.png", full_page=True)
    sheet.save(out / "look.png")
    browser.close()
