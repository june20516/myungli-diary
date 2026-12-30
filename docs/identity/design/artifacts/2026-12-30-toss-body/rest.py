"""첫머리와 나머지 화면을 한 장에 모아 찍고 가로 넘침을 잰다(AQ10, #2036).

사용(저장소 루트, 47391 정적 서버를 띄운 뒤): uv run --with playwright==1.63.0 --with pillow==11.0.0 python docs/identity/design/artifacts/2026-12-30-toss-body/rest.py <저장할 폴더>
"""
import io
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "2026-12-29-toss-report"))
from local_browser import launch
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = "http://127.0.0.1:47391/docs/identity/design/artifacts"
SCREENS = ("home", "confirm", "save", "list", "image")
out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)


def sheet(shots, name):
    canvas = Image.new("RGB", (sum(one.width + 12 for one in shots), max(one.height for one in shots)), "#888")
    x = 0
    for one in shots:
        canvas.paste(one, (x, 0))
        x += one.width + 12
    canvas.save(out / f"{name}.png")


with sync_playwright() as p:
    browser = launch(p)
    page = browser.new_page(viewport={"width": 390, "height": 760})
    page.on("pageerror", lambda error: print("오류", error))
    for width, scale in ((390, 100), (320, 100), (320, 200)):
        page.set_viewport_size({"width": width, "height": 760})
        shots = []
        for screen in SCREENS:
            page.goto(f"{ROOT}/2026-12-30-toss-body/rest.html?screen={screen}", wait_until="networkidle")
            page.evaluate(f"document.documentElement.style.fontSize = '{scale}%'")
            print(width, scale, screen, "가로 넘침", page.evaluate("document.documentElement.scrollWidth - innerWidth") if screen != "image" else "-")
            page.add_style_tag(content=".dock,.nav{position:static!important}.scrim{position:static!important}.sheet{max-height:none!important}")
            shots.append(Image.open(io.BytesIO(page.screenshot(full_page=True))).convert("RGB"))
        sheet(shots, f"rest-{width}-{scale}")
    page.set_viewport_size({"width": 390, "height": 760})
    shots = []
    page.goto(f"{ROOT}/2026-12-30-toss-story/index.html?still", wait_until="networkidle")
    for at in range(int(page.evaluate("document.body.dataset.scenes"))):
        page.goto(f"{ROOT}/2026-12-30-toss-story/index.html?still&at={at}", wait_until="networkidle")
        shots.append(Image.open(io.BytesIO(page.screenshot())).convert("RGB"))
    sheet(shots, "story")
    browser.close()
