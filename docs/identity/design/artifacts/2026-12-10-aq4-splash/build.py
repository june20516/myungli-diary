"""스플래시와 설정 알림 시트 상황별 안내 시안을 만든다(AQ4, D157 ⑥⑦, 결정 V150).

스플래시: 바탕 bg.base(라이트, 다크) 가운데에 Android 적응형 아이콘 전경(logo/icon-android-foreground.png)을
288 캔버스로 둔다. 알림 시트: 기존 시트(알림 켬 스위치, 시각 휠, 저장 버튼)에 notice-banner(fill.soft 바탕)를
얹고 저장 버튼 글자를 바꾼다. 문구는 writing 원고(ko ui.yaml)에서 읽는다.

사용(저장소 루트):
  python3 docs/identity/design/artifacts/2026-12-10-aq4-splash/build.py [--copy <ko ui.yaml 경로>]
결과: 같은 폴더 index.html(브라우저로 열기, Phosphor 아이콘을 unpkg에서 받으므로 인터넷 필요)
"""
from __future__ import annotations

import argparse
import html
import re
from pathlib import Path

REPO = Path(__file__).resolve().parents[5]
HERE = Path(__file__).resolve().parent
DEFAULT_COPY = REPO / "docs/identity/writing/content/ko/ui.yaml"
PHOSPHOR = "https://unpkg.com/@phosphor-icons/web@2.1.1"
SPLASH_MARK = 288  # 표지 캔버스(dp, pt, 논리 px)

KEYS = (
    "settingsNotifyLabel",
    "notifyAskBarTitle",
    "onboardingSave",
    "settingsNotifyDeniedBody",
    "settingsNotifyDeniedCta",
    "settingsNotifyRegisterFailed",
    "settingsNotifyRegisterFailedCta",
)


def read_copy(path: Path) -> dict[str, str]:
    """원고 yaml 한 줄 항목(`- {slot: …, key: …, text: "…"}`)에서 필요한 키의 글자를 읽는다."""
    found: dict[str, str] = {}
    pattern = re.compile(r'key: (\w+), text: "((?:[^"\\]|\\.)*)"')
    for line in path.read_text(encoding="utf-8").splitlines():
        match = pattern.search(line)
        if match and match.group(1) in KEYS:
            found[match.group(1)] = match.group(2).replace('\\"', '"')
    missing = [key for key in KEYS if key not in found]
    if missing:
        raise SystemExit(f"원고에 없는 키: {', '.join(missing)} ({path})")
    return found


def splash(theme: str) -> str:
    return f"""
<figure>
  <div class="phone splash" data-theme="{theme}">
    <img class="mark" src="../../logo/icon-android-foreground.png" alt="">
  </div>
  <figcaption>스플래시와 launch ({'라이트' if theme == 'light' else '다크'})</figcaption>
</figure>"""


def sheet(copy: dict[str, str], *, theme: str, on: bool, banner: tuple[str, str] | None, button: str, caption: str) -> str:
    banner_html = ""
    if banner:
        icon, text = banner
        banner_html = f"""
      <div class="banner" role="status"><i class="ph-light ph-{icon}"></i><span>{html.escape(text)}</span></div>"""
    wheel_class = "wheel" if on else "wheel off"
    return f"""
<figure>
  <div class="phone settings" data-theme="{theme}">
    <div class="scrim"></div>
    <div class="sheet">
      <div class="handle"></div>
      <h2>{html.escape(copy['settingsNotifyLabel'])}</h2>{banner_html}
      <div class="group"><span>{html.escape(copy['notifyAskBarTitle'])}</span><span class="switch {'on' if on else ''}"></span></div>
      <div class="{wheel_class}"><span>오전</span><span>8</span><span>00</span></div>
      <button>{html.escape(button)}</button>
    </div>
  </div>
  <figcaption>{html.escape(caption)}</figcaption>
</figure>"""


def build(copy: dict[str, str]) -> str:
    figures = [
        splash("light"),
        splash("dark"),
        sheet(copy, theme="light", on=True, banner=("bell-slash", copy["settingsNotifyDeniedBody"]),
              button=copy["settingsNotifyDeniedCta"], caption="켬, OS 거절: 안내와 설정 열기"),
        sheet(copy, theme="light", on=True, banner=("warning-circle", copy["settingsNotifyRegisterFailed"]),
              button=copy["settingsNotifyRegisterFailedCta"], caption="등록 실패: 안내와 다시 시도"),
        sheet(copy, theme="light", on=False, banner=None, button=copy["onboardingSave"],
              caption="끔(OS 거절이어도): 안내 없음, 저장"),
        sheet(copy, theme="dark", on=True, banner=("bell-slash", copy["settingsNotifyDeniedBody"]),
              button=copy["settingsNotifyDeniedCta"], caption="켬, OS 거절 (다크)"),
    ]
    return f"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<title>AQ4 스플래시와 설정 알림 안내 시안</title>
<link rel="stylesheet" href="../ds1/tokens.css">
<script src="{PHOSPHOR}"></script>
<style>
  body {{ margin: 0; padding: 32px; background: #888; font-family: var(--font-family-ui); display: flex; flex-wrap: wrap; gap: 32px; }}
  figure {{ margin: 0; }}
  figcaption {{ margin-top: 8px; color: #fff; font-size: 13px; }}
  .phone {{ position: relative; width: 360px; height: 780px; overflow: hidden; border-radius: 24px; background: var(--color-bg-base); }}
  .splash .mark {{ position: absolute; width: {SPLASH_MARK}px; height: {SPLASH_MARK}px; left: calc(50% - {SPLASH_MARK / 2}px); top: calc(50% - {SPLASH_MARK / 2}px); }}
  .scrim {{ position: absolute; inset: 0; background: var(--color-scrim); }}
  .sheet {{ position: absolute; left: 0; right: 0; bottom: 0; background: var(--color-bg-sheet); border-radius: var(--radius-xl) var(--radius-xl) 0 0; padding: 8px 24px 24px; color: var(--color-text-primary); }}
  .handle {{ width: 36px; height: 4px; border-radius: 2px; background: var(--color-fill-soft); margin: 0 auto 16px; }}
  h2 {{ margin: 0 0 12px; font: var(--type-title-weight) var(--type-title-size)/var(--type-title-line-height) var(--type-title-family); letter-spacing: var(--type-title-letter-spacing); }}
  .banner {{ display: flex; gap: 8px; align-items: flex-start; background: var(--color-fill-soft); border-radius: var(--radius-md); padding: 12px; margin-bottom: 16px; color: var(--color-text-secondary);
            font: var(--type-caption-lg-weight) var(--type-caption-lg-size)/var(--type-caption-lg-line-height) var(--type-caption-lg-family); letter-spacing: var(--type-caption-lg-letter-spacing); }}
  .banner i {{ font-size: 16px; line-height: inherit; }}
  .group {{ display: flex; justify-content: space-between; align-items: center; min-height: 52px; padding: 0 16px; border-radius: var(--radius-md); background: var(--color-bg-base);
           font: var(--type-body-ui-weight) var(--type-body-ui-size)/var(--type-body-ui-line-height) var(--type-body-ui-family); }}
  .switch {{ width: 44px; height: 26px; border-radius: 13px; background: var(--color-fill-soft); position: relative; }}
  .switch::after {{ content: ""; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; }}
  .switch.on {{ background: var(--color-action-primary); }}
  .switch.on::after {{ left: 21px; }}
  .wheel {{ display: flex; justify-content: space-around; padding: 40px 0; font-size: 20px; }}
  .wheel.off {{ opacity: 0.4; }}
  button {{ display: block; width: 100%; margin-top: 20px; height: 52px; border: 0; border-radius: var(--radius-md); background: var(--color-action-primary); color: var(--color-action-on-primary);
           font: var(--type-label-lg-weight) var(--type-label-lg-size)/1 var(--type-label-lg-family); }}
</style>
</head>
<body>{''.join(figures)}
</body>
</html>
"""


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--copy", type=Path, default=DEFAULT_COPY, help="ko ui.yaml 경로")
    args = parser.parse_args()
    (HERE / "index.html").write_text(build(read_copy(args.copy)), encoding="utf-8")


if __name__ == "__main__":
    main()
