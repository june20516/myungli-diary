"""첫머리 시안을 한 번 연 브라우저로 모아 찍고, 넘침과 잘림을 잰다. 인자: 결과 폴더"""
import io
import pathlib
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "2026-12-29-toss-report"))
from local_browser import launch  # noqa: E402

BASE = "http://127.0.0.1:47391/docs/identity/design/artifacts/2026-12-30-toss-story/index.html"
OVERFLOW = "() => document.documentElement.scrollWidth - innerWidth"


def sheet(page, query, scale=1):
    """한 사람의 모든 장면을 가로로 이어 붙인다."""
    shots = []
    count = 1
    while len(shots) < count:
        page.goto(f"{BASE}?{query}&at={len(shots)}", wait_until="networkidle")
        page.evaluate("s => { document.documentElement.style.fontSize = `${16 * s}px` }", scale)
        page.wait_for_function("document.body.dataset.scenes")
        page.wait_for_timeout(1500)
        count = int(page.evaluate("document.body.dataset.scenes"))
        if (over := page.evaluate(OVERFLOW)) > 0:
            print(query, len(shots), "가로로 넘침", over)
        shots.append(Image.open(io.BytesIO(page.screenshot(full_page=scale > 1))).convert("RGB"))
    whole = Image.new("RGB", (sum(s.width + 12 for s in shots), max(s.height for s in shots)), "white")
    left = 0
    for shot in shots:
        whole.paste(shot, (left, 0))
        left += shot.width + 12
    return whole


def main(out):
    with sync_playwright() as playwright:
        browser = launch(playwright)
        for name, size, query, scale in (
            ("me", (390, 760), "who=me", 1),
            ("mom0", (390, 760), "who=mom&tags=0", 1),
            ("small", (320, 568), "who=me", 1),
            ("large", (320, 640), "who=me&still", 2),
        ):
            page = browser.new_page(viewport={"width": size[0], "height": size[1]})
            page.on("pageerror", lambda error: print("오류", error))
            page.on("requestfailed", lambda request: print("실패", request.url))
            page.on("response", lambda response: response.status >= 400 and print(response.status, response.url))
            sheet(page, query, scale).save(out / f"{name}.png")
            page.close()
        browser.close()


main(pathlib.Path(sys.argv[1]))
