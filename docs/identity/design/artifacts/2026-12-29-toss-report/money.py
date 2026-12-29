"""돈 화면의 모든 상태를 320폭 100%와 200%로 한 번에 찍고, 글을 가리는 버튼과 가로 넘침을 잰다(AQ9, #1989).

사용(저장소 루트, 정적 서버를 띄운 뒤): uv run --with playwright==1.63.0 --with pillow==11.0.0 python docs/identity/design/artifacts/2026-12-29-toss-report/money.py <저장할 폴더>
"""
import io
import sys
from pathlib import Path

from local_browser import BASE, launch
from PIL import Image
from playwright.sync_api import sync_playwright

SCREENS = {
    "buy": ["home", "home:resume", "birth:filled", "confirm:ready", "confirm:not-paid", "confirm:ticket", "confirm:price-failed", "confirm:update-app", "confirm:unsupported"],
    "after": ["order:not-granted", "order:pending", "order:store", "order:unknown", "making", "making:failed", "making:retry-failed", "same", "same:other-calendar", "list", "list:empty", "delete", "delete:failed"],
}
WIDTH, HEIGHT = 320, 568
# 맨 위와 맨 아래로 민 두 자리에서 붙은 띠가 화면의 얼마를 덮는지, 맨 아래에서 마지막 글이 띠에 가리는지
MEASURE = """() => {
  const dock = document.querySelector(".dock"), wide = document.documentElement.scrollWidth - innerWidth;
  const covered = () => dock ? Math.max(0, Math.min(innerHeight, dock.getBoundingClientRect().bottom) - Math.max(0, dock.getBoundingClientRect().top)) / innerHeight : 0;
  scrollTo(0, 0); const top = covered(); scrollTo(0, 1e6);
  const last = [...document.querySelectorAll("main p, main button, main a")].pop();
  const hidden = dock && last ? Math.max(0, last.getBoundingClientRect().bottom - dock.getBoundingClientRect().top) : 0;
  scrollTo(0, 0); return { wide, top: Math.round(top * 100), hidden: Math.round(hidden) };
}"""

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    browser = launch(p)
    page = browser.new_page(viewport={"width": WIDTH, "height": HEIGHT})
    page.on("pageerror", lambda error: print("오류", error))
    for scale in (100, 200):
        shots = []
        for name, items in SCREENS.items():
            for item in items:
                screen, _, state = item.partition(":")
                page.goto(f"{BASE}{name}.html?screen={screen}&state={state}", wait_until="networkidle")
                page.evaluate(f"document.documentElement.style.fontSize = '{scale}%'")
                page.wait_for_timeout(1700 if screen == "home" else 150)
                print(scale, item, page.evaluate(MEASURE))
                if item == "home":
                    page.locator(".inside").screenshot(path=out / f"inside-{scale}.png")
                shots.append(Image.open(io.BytesIO(page.screenshot())).convert("RGB"))
        columns = 11
        rows = -(-len(shots) // columns)
        sheet = Image.new("RGB", (columns * (WIDTH + 8), rows * (HEIGHT + 8)), "#888")
        for i, shot in enumerate(shots):
            sheet.paste(shot, (i % columns * (WIDTH + 8), i // columns * (HEIGHT + 8)))
        sheet.save(out / f"money-{scale}.png")
    browser.close()
