"""양과 스티커를 얹은 나머지 화면을 한 장에 모아 찍고 가로 넘침을 잰다. 인자: 결과 폴더, 폭(기본 390), 글자 배율(기본 1)"""
import io
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "2026-12-29-toss-report"))
from local_browser import launch  # noqa: E402
from PIL import Image  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

BASE = "http://127.0.0.1:47391/docs/identity/design/artifacts/2026-12-30-toss-story/"
VIEWS = ["buy.html?screen=home", "buy.html?screen=home&state=resume", "buy.html?screen=confirm&state=ready", "after.html?screen=making", "after.html?screen=making&state=failed", "after.html?screen=making&state=offline", "after.html?screen=list", "after.html?screen=same", "save.html?screen=save", "save.html?screen=image", "save.html?screen=image&who=mom&tags=0", "save.html?screen=image&tags=1"]


def main(out, width=390, scale=1.0):
    with sync_playwright() as playwright:
        browser = launch(playwright)
        page = browser.new_page(viewport={"width": width, "height": 780})
        page.on("pageerror", lambda error: print("오류", error))
        page.on("response", lambda response: response.status >= 400 and print(response.status, response.url))
        sheet = Image.new("RGB", (6 * (width + 10), 2 * 790), "#888")
        for i, view in enumerate(VIEWS):
            page.goto(BASE + view, wait_until="networkidle")
            page.wait_for_function("document.body.dataset.ready")
            page.evaluate("s => { document.documentElement.style.fontSize = `${16 * s}px` }", scale)
            page.wait_for_timeout(900)
            if (over := page.evaluate("document.documentElement.scrollWidth - innerWidth")) > 0 and "image" not in view:
                print(view, "가로로 넘침", over)
            sheet.paste(Image.open(io.BytesIO(page.screenshot())).convert("RGB"), (i % 6 * (width + 10), i // 6 * 790))
        sheet.save(Path(out) / f"screens-{width}-{scale:g}.png")
        browser.close()


main(sys.argv[1], *(int(sys.argv[2]), float(sys.argv[3])) if len(sys.argv) > 3 else ())
