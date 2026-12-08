"""법적 문서와 지원 페이지 스타일을 토큰에서 만듭니다 (#1518, 결정 V145).

server가 `api.myungli-diary.app`에서 내는 `/legal/*`, `/support` 페이지는 web의 `tokens.css`를 불러올 수 없어
(다른 출처, CSP `default-src 'none'`), 쓰는 토큰만 실제 값으로 풀어 한 파일에 담습니다.
server는 `web/legal/legal.css`를 손대지 않고 `<style>`에 그대로 넣습니다. 토큰이 바뀌면 이 도구로 다시 만듭니다.

    python3 docs/identity/design/tools/legal_css.py           # 저장소 루트에서. 손으로 고치지 않습니다
    python3 docs/identity/design/tools/legal_css.py --check   # 파일이 도구 출력과 같은지(CI)
"""
from __future__ import annotations

import argparse
import json
import pathlib
import re
import sys

from token_css import _color, _dimension, _number, leaf_tokens
from tokens import TOKENS_DIR

TOOLS_DIR = pathlib.Path(__file__).resolve().parent
CSS_PATH = TOOLS_DIR.parent / "web" / "legal" / "legal.css"
REFERENCE = re.compile(r"^\{([a-z0-9.\-]+)\}$")

# 페이지가 쓰는 색 토큰. 라이트와 다크 값을 모두 풀어 같은 변수 이름으로 둡니다.
COLOR_TOKENS = (
    "color.bg.base",
    "color.bg.sheet",
    "color.text.primary",
    "color.text.secondary",
    "color.line",
    "color.action.primary",
)
# 모드가 없는 값(간격, 모서리, 선 굵기)과 글자 스타일.
PLAIN_TOKENS = (
    "space.4", "space.8", "space.12", "space.16", "space.20", "space.24", "space.32", "space.48",
    "radius.xs", "radius.sm", "radius.md",
    "border.width.hairline",
)
TYPE_TOKENS = ("type.title", "type.label.md", "type.label.lg")

# 글꼴은 웹 글꼴을 내지 않고 기기 글꼴을 씁니다(V145 ③). Pretendard가 설치된 기기에서는 그것이 먼저 쓰입니다.
FONT_STACKS = {
    "ko": 'Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif',
    "en": 'Pretendard, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans", system-ui, sans-serif',
    "ja": '"Pretendard JP", "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic UI", Meiryo, system-ui, sans-serif',
}

# 페이지 규칙. 변수는 위에서 푼 토큰 이름 그대로이고, 숫자로 적힌 값은 토큰에 없는 긴 글 값입니다(README 표).
RULES = """
* { box-sizing: border-box; min-width: 0; }
html { -webkit-text-size-adjust: 100%; }
body {
  margin: 0; background: var(--color-bg-base); color: var(--color-text-primary); overflow-x: clip;
  font-family: var(--font-legal); font-size: 16px; line-height: 1.75; font-synthesis: none;
}
:root:lang(en) body { line-height: 1.6; }
:root:lang(ko) body { word-break: keep-all; overflow-wrap: break-word; }
:root:lang(ja) body { word-break: auto-phrase; overflow-wrap: break-word; }
:focus-visible { outline: 2px solid var(--color-action-primary); outline-offset: 3px; border-radius: var(--radius-xs); }
.col { width: min(100% - 2 * var(--gutter), var(--column)); margin-inline: auto; }

/* 머리 띠: 랜딩 바탕 띠와 같은 그라데이션, 이름은 랜딩으로 가는 링크 */
.band { background: linear-gradient(160deg, var(--gradient-today)); padding-block: var(--space-20); }
.brand { display: inline-flex; align-items: center; min-height: 44px; color: var(--color-text-primary); text-decoration: none; }
.brand svg { display: block; height: 24px; width: auto; fill: currentColor; }
.brand span {
  font-size: var(--type-title-size); font-weight: var(--type-title-weight);
  letter-spacing: var(--type-title-letter-spacing); line-height: 1;
}

/* 본문 */
.doc { padding-block: var(--space-32) var(--space-24); }
.doc h1 {
  margin: 0; font-size: 30px; line-height: 1.3; font-weight: 600; letter-spacing: -0.02em; text-wrap: balance;
}
.doc > h1:first-child + p { margin-top: var(--space-8); font-size: 14px; color: var(--color-text-secondary); }
.doc h2 {
  margin: var(--space-48) 0 var(--space-12); padding-top: var(--space-24); border-top: var(--border-width-hairline) solid var(--color-line);
  font-size: 20px; line-height: 1.4; font-weight: 600; letter-spacing: -0.01em; text-wrap: balance;
}
.doc h3 { margin: 28px 0 var(--space-8); font-size: 17px; line-height: 1.45; font-weight: 600; }
.doc h2, .doc h3 { scroll-margin-top: var(--space-16); }
.doc :is(h2, h3):target {
  background: linear-gradient(160deg, var(--gradient-today)); border-radius: var(--radius-sm);
  margin-inline: calc(-1 * var(--space-8)); padding-inline: var(--space-8);
}
.doc p { margin: var(--space-12) 0; }
.doc :is(ul, ol) { margin: var(--space-12) 0; padding-left: 1.5em; }
.doc li { margin: 6px 0; }
.doc li::marker { color: var(--color-text-secondary); }
.doc strong { font-weight: 600; }
.doc a { color: var(--color-action-primary); text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1px; }
.doc a:hover { text-decoration-thickness: 2px; }
.doc code {
  font: inherit; font-size: 0.94em; padding: 1px 5px; border-radius: var(--radius-xs);
  background: var(--color-bg-sheet); border: var(--border-width-hairline) solid var(--color-line);
}

/* 바로 가기 상자: 원문의 > 인용은 이 용도로만 씁니다 */
.doc blockquote {
  margin: var(--space-24) 0; padding: 14px var(--space-16); border-radius: var(--radius-md);
  background: var(--color-bg-sheet); border: var(--border-width-hairline) solid var(--color-line);
}
.doc blockquote p { margin: 0; }
.doc blockquote a { font-weight: 600; }

/* 표 */
.doc table { width: 100%; border-collapse: collapse; margin: var(--space-16) 0 var(--space-20); font-size: 15px; line-height: 1.6; }
:root:lang(en) .doc table { line-height: 1.5; }
/* 표 칸은 좁아 구절 단위로만 끊으면 넘칩니다. ja는 글자 사이, en은 하이픈으로 끊습니다 */
:root:lang(ja) .doc table { word-break: normal; }
:root:lang(en) .doc table { hyphens: auto; }
.doc :is(th, td) {
  padding: 10px var(--space-12); text-align: left; vertical-align: top; overflow-wrap: break-word;
  border-bottom: var(--border-width-hairline) solid var(--color-line);
}
.doc :is(th, td):first-child { min-width: 7.5em; }
.doc th {
  background: var(--color-bg-sheet); border-top: var(--border-width-hairline) solid var(--color-line);
  font-size: 14px; font-weight: 600; color: var(--color-text-secondary);
}

/* 아래쪽: 랜딩 아래쪽과 같은 링크 줄과 언어 바꾸기 */
.foot { margin-top: var(--space-48); border-top: var(--border-width-hairline) solid var(--color-line); }
.foot .col { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: var(--space-16) var(--space-32); padding-block: var(--space-16) var(--space-32); }
.foot :is(nav, p) { display: flex; flex-wrap: wrap; margin: 0; margin-inline: calc(-1 * var(--space-8)); }
.foot a {
  display: inline-flex; align-items: center; min-height: 44px; padding-inline: var(--space-8);
  font-size: var(--type-label-md-size); font-weight: var(--type-label-md-weight); letter-spacing: var(--type-label-md-letter-spacing);
  color: var(--color-text-secondary); text-decoration: none;
}
.foot a:hover { color: var(--color-text-primary); text-decoration: underline; text-underline-offset: 3px; }
.foot a[aria-current] { color: var(--color-action-primary); font-weight: var(--type-label-lg-weight); }

/* 좁음(≤600) */
@media (max-width: 600px) {
  .band { padding-block: var(--space-12); }
  .doc { padding-block: var(--space-24) var(--space-16); }
  .doc h1 { font-size: 26px; }
  .doc h2 { margin-top: 40px; padding-top: var(--space-20); font-size: 19px; }
  .foot .col { flex-direction: column; align-items: flex-start; gap: 0; }
}
""".strip()

# 좁은 폭의 표는 줄마다 카드로 쌓습니다. 첫 칸이 카드 제목, 나머지 칸 앞에 머리 글자(data-label).
# 열이 셋 이상이면 600px 이하에서, 다섯 이상이면 칸이 너무 좁아지는 760px 이하에서 쌓습니다.
TABLE_CARD_BREAKS = ((3, 600), (5, 760))
TABLE_CARD_RULES = """
  {t} thead {{ display: none; }}
  {t} :is(tbody, tr) {{ display: block; }}
  {t} tr {{ padding: var(--space-12) 0; border-bottom: var(--border-width-hairline) solid var(--color-line); }}
  {t} tr:first-child {{ border-top: var(--border-width-hairline) solid var(--color-line); }}
  {t} td {{ display: grid; grid-template-columns: 6.5em 1fr; gap: var(--space-12); padding: var(--space-4) 0; border: 0; min-width: 0; }}
  {t} td::before {{ content: attr(data-label); font-size: 13px; font-weight: 600; color: var(--color-text-secondary); }}
  {t} td:first-child {{ display: block; padding-bottom: 6px; font-size: 16px; font-weight: 600; }}
  {t} td:first-child::before {{ content: none; }}
""".strip("\n")


def _table_cards() -> list[str]:
    return [
        f"@media (max-width: {width}px) {{\n" + TABLE_CARD_RULES.format(t=f".doc table:has(th:nth-child({columns}))") + "\n}"
        for columns, width in TABLE_CARD_BREAKS
    ]


def _load(*files: str, tokens_dir: pathlib.Path) -> dict[str, dict]:
    table: dict[str, dict] = {}
    for file in files:
        document = json.loads((tokens_dir / file).read_text(encoding="utf-8"))
        table.update(leaf_tokens(document))
    return table


def _resolve(name: str, table: dict[str, dict]) -> dict:
    """참조(`{color.neutral.50}`)를 따라가 실제 값이 든 토큰을 돌려줍니다."""
    token = table[name]
    value = token["$value"]
    if isinstance(value, str) and (match := REFERENCE.match(value)):
        return _resolve(match.group(1), table)
    return token


def _value(name: str, table: dict[str, dict]) -> str:
    token = _resolve(name, table)
    kind, value = token["$type"], token["$value"]
    if kind == "color":
        return _color(value)
    if kind == "dimension":
        return _dimension(value)
    if kind == "gradient":
        return ", ".join(f"{_color(_resolve_color(stop['color'], table))} {_number(stop['position'] * 100)}%" for stop in value)
    raise ValueError(f"{name}: 이 도구가 옮기지 않는 토큰 종류 {kind}")


def _resolve_color(value: object, table: dict[str, dict]) -> dict:
    if isinstance(value, str) and (match := REFERENCE.match(value)):
        return _resolve(match.group(1), table)["$value"]
    return value  # type: ignore[return-value]


def _variables(names: tuple[str, ...], table: dict[str, dict]) -> list[str]:
    return [f"  --{name.replace('.', '-')}: {_value(name, table)};" for name in names]


def _type_variables(table: dict[str, dict]) -> list[str]:
    lines = []
    for name in TYPE_TOKENS:
        value = table[name]["$value"]
        variable = "--" + name.replace(".", "-")
        lines += [
            f"  {variable}-size: {_dimension(value['fontSize'])};",
            f"  {variable}-weight: {value['fontWeight']};",
            f"  {variable}-letter-spacing: {_dimension(value['letterSpacing'])};",
        ]
    return lines


def build_css(tokens_dir: pathlib.Path = TOKENS_DIR) -> str:
    light = _load("primitive.tokens.json", "color.light.tokens.json", "typography.tokens.json", tokens_dir=tokens_dir)
    dark = _load("primitive.tokens.json", "color.dark.tokens.json", tokens_dir=tokens_dir)
    root = [
        "  color-scheme: light dark;",
        "  --column: 42rem;",
        "  --gutter: max(20px, 5vw);",
        f"  --font-legal: {FONT_STACKS['ko']};",
        *_variables(COLOR_TOKENS + ("gradient.today",), light),
        *_variables(PLAIN_TOKENS, light),
        *_type_variables(light),
    ]
    parts = [
        "/* tools/legal_css.py가 tokens/에서 만든 파일입니다. 손으로 고치지 않습니다(#1518, V145). */",
        ":root {\n" + "\n".join(root) + "\n}",
        "@media (prefers-color-scheme: dark) {\n  :root {\n"
        + "\n".join("  " + line for line in _variables(COLOR_TOKENS + ("gradient.today",), dark))
        + "\n  }\n}",
        f":root:lang(en) {{ --font-legal: {FONT_STACKS['en']}; }}",
        f":root:lang(ja) {{ --font-legal: {FONT_STACKS['ja']}; }}",
        RULES,
        *_table_cards(),
    ]
    return "\n\n".join(parts) + "\n"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--check", action="store_true", help="파일이 도구 출력과 같은지만 봅니다")
    args = parser.parse_args(argv)
    css = build_css()
    if args.check:
        if not CSS_PATH.exists() or CSS_PATH.read_text(encoding="utf-8") != css:
            print(f"{CSS_PATH}가 도구 출력과 다릅니다. legal_css.py로 다시 만드세요", file=sys.stderr)
            return 1
        print(f"{CSS_PATH} 최신")
        return 0
    CSS_PATH.parent.mkdir(parents=True, exist_ok=True)
    CSS_PATH.write_text(css, encoding="utf-8")
    print(f"{CSS_PATH} 씀")
    return 0


if __name__ == "__main__":
    sys.exit(main())
