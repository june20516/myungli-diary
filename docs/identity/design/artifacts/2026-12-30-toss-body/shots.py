"""본문과 파일을 한 번에 찍고 넘침과 빈 쪽을 잰다(AQ10, #2036).

사용(저장소 루트, 47391 정적 서버를 띄운 뒤): uv run --with playwright==1.63.0 --with pillow==11.0.0 python docs/identity/design/artifacts/2026-12-30-toss-body/shots.py <저장할 폴더>
"""
import io
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "2026-12-29-toss-report"))
from local_browser import launch
from PIL import Image
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:47391/docs/identity/design/artifacts/2026-12-30-toss-body/report.html"
WIDE = """() => [...document.querySelectorAll('main *')].filter(e => !e.closest('.strip') && !e.closest('svg') && e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className || e.tagName).slice(0, 6)"""
out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)


def columns(png, name, height=1500):
    """긴 화면을 옆으로 잘라 늘어놓는다."""
    tall = Image.open(io.BytesIO(png)).convert("RGB")
    count = -(-tall.height // height)
    sheet = Image.new("RGB", (count * (tall.width + 12), height), "#888")
    for i in range(count):
        sheet.paste(tall.crop((0, i * height, tall.width, min(tall.height, (i + 1) * height))), (i * (tall.width + 12), 0))
    sheet.save(out / f"{name}.png")


with sync_playwright() as p:
    browser = launch(p)
    page = browser.new_page(viewport={"width": 390, "height": 844})
    page.on("pageerror", lambda error: print("오류", error))
    page.on("console", lambda message: print(message.text))
    for who, tags, width, scale, extra in [("me", 4, 390, 100, "&pick=tag-0"), ("mom", 1, 320, 100, "&today=2027-11-15"), ("me", 0, 320, 100, "&old"), ("me", 4, 320, 200, "")]:
        page.set_viewport_size({"width": width, "height": 844})
        page.goto(f"{BASE}?who={who}&tags={tags}{extra}", wait_until="networkidle")
        page.evaluate(f"document.documentElement.style.fontSize = '{scale}%'")
        page.wait_for_timeout(200)
        print(who, f"이름표 {tags}", width, scale, "가로 넘침", page.evaluate("document.documentElement.scrollWidth - innerWidth"), page.evaluate(WIDE))
        page.add_style_tag(content=".nav,.strip{position:static!important}")
        if scale == 200:  # 16384px보다 긴 화면은 뒤가 되풀이해 찍히므로 앞을 숨기고 뒤만 찍는다
            page.add_style_tag(content="main>:not(#calendar,#special,:last-child){display:none!important}#topics{display:block!important}#topics section:not(:first-child){display:none}")
        columns(page.screenshot(full_page=True), f"body-{who}-{tags}-{width}-{scale}", 1500 if scale == 100 else 3000)
    for who, tags in [("me", 4), ("me", 0), ("mom", 2)]:
        page.set_viewport_size({"width": 360 * 7 + 12 * 6, "height": 900})
        print("파일", who, f"이름표 {tags}")
        page.goto(f"{BASE}?screen=file&who={who}&tags={tags}", wait_until="networkidle")
        page.add_style_tag(content=".paper{display:grid;grid-template-columns:repeat(7,360px);gap:12px;background:#888!important}")
        page.screenshot(path=out / f"file-{who}-{tags}.png", full_page=True)
    browser.close()
