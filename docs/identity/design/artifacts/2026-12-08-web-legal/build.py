"""법적 문서와 지원 페이지 시안을 만듭니다 (#1518, 결정 V145).

server와 같은 HTML을 얻으려고 원문을 server 변환기(`server/legal/cmd/convert`)로 바꾼 JSON을 받습니다.
그 위에 명세(`web/legal/README.md`)의 페이지 틀(머리 띠, 아래쪽), 표 칸의 `data-label`,
"웹 사이트 방문자" 제목 id를 server 대신 얹습니다. 스타일은 `web/legal/legal.css`를 그대로 넣습니다.

    cd server && go run ./legal/cmd/convert -legal <원문 폴더> -out <docs.json>
    python3 docs/identity/design/artifacts/2026-12-08-web-legal/build.py <docs.json>

원문 폴더는 #1520 판 처리방침에 바로 가기 문단(README "바로 가기")을 더한 것입니다.
"""
from __future__ import annotations

import html
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
DESIGN = HERE.parents[1]
REPO = DESIGN.parents[2]
CSS = (DESIGN / "web" / "legal" / "legal.css").read_text(encoding="utf-8")
LANGS = ("ko", "en", "ja")
LANG_NAMES = {"ko": "한국어", "en": "English", "ja": "日本語"}

# 새 슬롯 제안 글(README "새 글 자리"). 이미 승인된 문구와 같게 둡니다.
BRAND_NAME = {"en": "Myungli Diary", "ja": "命理日記"}
NAV_SUPPORT = {"ko": "문의와 지원", "en": "Help and Support", "ja": "お問い合わせとサポート"}
WEB_VISITORS_HEADING = {"ko": "웹 사이트 방문자", "en": "Website visitors", "ja": "ウェブサイトの訪問者"}
# 시안에만 쓰는 사업자 정보 견본. server는 LEGAL_BUSINESS_INFO 값으로 채웁니다.
BUSINESS = {
    "{{business.name}}": "(사업자명)",
    "{{business.representative}}": "(대표자)",
    "{{business.address}}": "(사업장 주소)",
    "{{business.registrationNumber}}": "(사업자등록번호)",
    "{{business.mailOrderNumber}}": "(통신판매업 신고번호)",
}


def wordmark_svg() -> str:
    svg = (DESIGN / "logo" / "wordmark.svg").read_text(encoding="utf-8")
    svg = re.sub(r'\s(width|height)="[^"]*"', "", svg, count=2)
    svg = svg.replace('fill="#2b2b2a"', 'fill="currentColor"')
    return svg.replace("<svg ", '<svg role="img" aria-label="명리일기" ', 1).strip()


def support_texts(lang: str) -> dict[str, str]:
    source = (REPO / "docs" / "identity" / "writing" / "content" / lang / "system.yaml").read_text(encoding="utf-8")
    texts = {}
    for key, text in re.findall(r'slot: system\.support, key: ([\w.]+), text: "((?:[^"\\]|\\.)*)"', source):
        texts[key] = text.replace('\\"', '"')
    return texts


def label_tables(body: str) -> str:
    """표마다 머리 칸 글자를 같은 열의 본문 칸 `data-label`로 붙입니다(좁은 폭 카드 쌓기)."""
    def one(match: re.Match[str]) -> str:
        table = match.group(0)
        heads = [html.escape(re.sub(r"<[^>]+>", "", h), quote=True) for h in re.findall(r"<th[^>]*>(.*?)</th>", table, re.S)]

        def row(r: re.Match[str]) -> str:
            cells = iter(heads)
            return re.sub(r"<td(?=[ >])", lambda _: f'<td data-label="{next(cells, "")}"', r.group(0))

        return re.sub(r"<tr>.*?</tr>", row, table, flags=re.S)

    return re.sub(r"<table>.*?</table>", one, body, flags=re.S)


def shell(lang: str, title: str, body: str, current: str) -> str:
    support = support_texts(lang)
    brand = wordmark_svg() if lang == "ko" else f"<span>{html.escape(BRAND_NAME[lang])}</span>"
    nav = [
        ("terms", f"/legal/terms?lang={lang}", support["support.legal.terms"]),
        ("privacy", f"/legal/privacy?lang={lang}", support["support.legal.privacy"]),
        ("support", f"/support?lang={lang}", NAV_SUPPORT[lang]),
    ]
    path = {"terms": "/legal/terms", "privacy": "/legal/privacy", "support": "/support"}[current]
    nav_html = "".join(
        f'<a href="{href}"{" aria-current=\"page\"" if name == current else ""}>{html.escape(text)}</a>'
        for name, href, text in nav
    )
    lang_html = "".join(
        f'<a href="{path}?lang={code}" lang="{code}" hreflang="{code}"{" aria-current=\"true\"" if code == lang else ""}>{LANG_NAMES[code]}</a>'
        for code in LANGS
    )
    return f"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>{html.escape(title)}</title>
<style>
{CSS}</style>
</head>
<body>
<header class="band"><div class="col"><a class="brand" href="https://myungli-diary.app/{lang}/">{brand}</a></div></header>
<main class="col doc">
{body}</main>
<footer class="foot"><div class="col"><nav>{nav_html}</nav><p>{lang_html}</p></div></footer>
</body>
</html>
"""


def legal_page(doc: dict) -> str:
    body = doc["HTML"] if "HTML" in doc else doc["html"]
    for placeholder, value in BUSINESS.items():
        body = body.replace(placeholder, value)
    heading = WEB_VISITORS_HEADING[doc_lang(doc)]
    body = body.replace(f"<h3>{heading}</h3>", f'<h3 id="web-visitors">{heading}</h3>')
    return shell(doc_lang(doc), doc_field(doc, "Title"), label_tables(body), doc_field(doc, "Name"))


def doc_lang(doc: dict) -> str:
    return doc_field(doc, "Lang")


def doc_field(doc: dict, name: str) -> str:
    return doc.get(name, doc.get(name.lower(), ""))


def support_page(lang: str) -> str:
    t = support_texts(lang)
    email = "support@myungli-diary.app"
    email_line = html.escape(t["support.email.body"]).replace("{email}", f'<a href="mailto:{email}">{email}</a>')
    privacy = f"/legal/privacy?lang={lang}"
    body = f"""<h1>{html.escape(t['support.title'])}</h1>
<h2>{html.escape(t['support.contact.head'])}</h2>
<p>{html.escape(t['support.contact.body'])}</p>
<p>{email_line}</p>
<h2>{html.escape(t['support.delete.head'])}</h2>
<p>{html.escape(t['support.delete.body'])}</p>
<p><a href="{privacy}">{html.escape(t['support.delete.link'])}</a></p>
<h2>{html.escape(t['support.legal.head'])}</h2>
<ul>
<li><a href="{privacy}">{html.escape(t['support.legal.privacy'])}</a></li>
<li><a href="/legal/terms?lang={lang}">{html.escape(t['support.legal.terms'])}</a></li>
</ul>
"""
    return shell(lang, t["support.title"], body, "support")


def main(docs_path: str) -> None:
    documents = json.loads(pathlib.Path(docs_path).read_text(encoding="utf-8"))["documents"]
    written = []
    for doc in documents:
        name, lang = doc_field(doc, "Name"), doc_lang(doc)
        out = HERE / f"{name}-{lang}.html"
        out.write_text(legal_page(doc), encoding="utf-8")
        written.append(out.name)
    for lang in LANGS:
        out = HERE / f"support-{lang}.html"
        out.write_text(support_page(lang), encoding="utf-8")
        written.append(out.name)
    print("\n".join(sorted(written)))


if __name__ == "__main__":
    main(sys.argv[1])
