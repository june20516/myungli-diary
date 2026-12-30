"""막이 멈춘 그림(web/toss/story/img/film.webp)을 뜬다. 동작 줄이기, 움직임 끄기, WebGL 없음, 첫 화면과 공유 그림이 쓴다.
사용: 저장소 루트에서 47391 서버를 띄운 뒤 uv run --with playwright==1.63.0 --with pillow==11.0.0 python <이 파일>"""
import io
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "2026-12-29-toss-report"))
from local_browser import launch  # noqa: E402
from PIL import Image  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

OUT = Path(__file__).resolve().parents[2] / "web/toss/story/img/film.webp"
with sync_playwright() as playwright:
    browser = launch(playwright)
    page = browser.new_page(viewport={"width": 430, "height": 860})
    page.goto("http://127.0.0.1:47391/docs/identity/design/artifacts/2026-12-30-toss-story/index.html", wait_until="networkidle")
    page.add_style_tag(content=".story>*:not(.film){visibility:hidden}.film{z-index:0!important}")
    page.wait_for_timeout(1500)
    Image.open(io.BytesIO(page.screenshot())).convert("RGB").save(OUT, quality=82, method=6)
    browser.close()
