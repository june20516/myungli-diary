"""legal_css.py 검사: 생성 파일이 최신인지, 토큰 값이 풀렸는지, server CSP에서 쓸 수 없는 것이 없는지."""
from __future__ import annotations

import re

import legal_css


def test_committed_css_matches_generator():
    assert legal_css.CSS_PATH.read_text(encoding="utf-8") == legal_css.build_css()


def test_every_variable_used_is_defined():
    css = legal_css.build_css()
    defined = set(re.findall(r"(--[a-z0-9-]+):", css))
    used = set(re.findall(r"var\((--[a-z0-9-]+)\)", css))
    assert used <= defined, sorted(used - defined)


def test_no_token_references_left():
    assert "{" not in "".join(re.findall(r":\s*([^;]*);", legal_css.build_css().split("@media")[0].split(":root {")[1]))


def test_dark_block_overrides_every_color():
    css = legal_css.build_css()
    dark = css.split("@media (prefers-color-scheme: dark)")[1].split("\n}\n")[0]
    for name in legal_css.COLOR_TOKENS + ("gradient.today",):
        assert f"--{name.replace('.', '-')}:" in dark


def test_light_and_dark_values_differ():
    css = legal_css.build_css()
    light = dict(re.findall(r"  (--color-[a-z-]+): ([^;]+);", css.split("@media")[0]))
    dark = dict(re.findall(r"    (--color-[a-z-]+): ([^;]+);", css.split("@media (prefers-color-scheme: dark)")[1]))
    assert light and all(light[name] != dark[name] for name in light)


def test_nothing_the_server_csp_blocks():
    """CSP는 `default-src 'none'; style-src 'unsafe-inline'`이라 글꼴, 그림, 외부 파일을 못 부릅니다."""
    css = legal_css.build_css()
    for blocked in ("url(", "@import", "@font-face"):
        assert blocked not in css


def test_no_dash_or_middle_dot_in_generated_comments():
    css = legal_css.build_css()
    for char in ("—", "–", "·"):
        assert char not in css


def test_table_cards_cover_wide_tables_first():
    columns = [c for c, _ in legal_css.TABLE_CARD_BREAKS]
    widths = [w for _, w in legal_css.TABLE_CARD_BREAKS]
    assert columns == sorted(columns) and widths == sorted(widths)
    assert widths[0] == 600  # 랜딩과 같은 좁은 폭 경계(V137)
