# 법적 문서와 지원 페이지 명세 (#1518, 결정 V145)

server가 `api.myungli-diary.app`에서 내는 `/legal/terms`, `/legal/privacy`, `/support`(각 `?lang=ko|en|ja`)를 랜딩([`../README.md`](../README.md), V137)과 같은 톤으로 그립니다. 받는 쪽은 server(#1519)이고, 원문(`docs/legal/`)의 표기 두 가지는 지휘에(#1523), 새 글 두 개는 writing에(#1524) 요청했습니다.

## 재료

| 파일 | 내용 |
| --- | --- |
| [`legal.css`](legal.css) | 페이지 스타일 전체. `tools/legal_css.py`가 `tokens/`에서 만들고 손으로 고치지 않습니다. server는 이 파일을 그대로 `<style>`에 넣습니다 |
| [`../../artifacts/2026-12-08-web-legal/`](../../artifacts/2026-12-08-web-legal/) | 시안. 세 언어 처리방침, 이용약관, 지원 페이지 9장. `build.py`가 server 변환기 출력에 아래 틀을 얹어 만듭니다 |

* 토큰이 바뀌면 저장소 루트에서 `python3 docs/identity/design/tools/legal_css.py`로 다시 만듭니다. `test_legal_css.py`가 파일과 도구 출력이 같은지 봅니다.
* `legal.css`는 토큰을 실제 값으로 풀어 둡니다. server 페이지는 다른 출처이고 CSP가 `default-src 'none'; style-src 'unsafe-inline'`이라 web의 `tokens.css`를 불러올 수 없습니다. 글꼴, 그림, 외부 파일도 쓰지 않으므로 CSP는 지금 그대로 둡니다.

## 페이지 틀

세 페이지 모두 같은 틀입니다. 법적 문서의 본문은 변환기 HTML(첫 `h1` 포함) 그대로이고, 지원 페이지 본문은 지금 `support.go` 순서(제목, 문의, 계정 삭제, 약관과 정책) 그대로입니다. 원문이 아직 없어 나오는 404 안내 페이지도 같은 틀에 넣습니다.

```html
<!doctype html>
<html lang="{lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <title>{제목}</title>
  <style>{legal.css 전체}</style>
</head>
<body>
  <header class="band"><div class="col"><a class="brand" href="https://myungli-diary.app/{lang}/">{이름}</a></div></header>
  <main class="col doc">{본문}</main>
  <footer class="foot"><div class="col">
    <nav>{이용약관} {개인정보 처리방침} {문의와 지원}</nav>
    <p>{한국어} {English} {日本語}</p>
  </div></footer>
</body>
</html>
```

| 자리 | 값 |
| --- | --- |
| 머리 띠 | `gradient.today` 띠(랜딩 바탕 띠와 같은 160도). 위아래 20px, 좁은 폭 12px |
| 이름 | 랜딩 첫 화면으로 가는 링크(`https://myungli-diary.app/{lang}/`, 누르는 높이 44). ko는 워드마크 SVG(`logo/wordmark.svg`를 인라인으로, `width`/`height` 지우고 `fill="currentColor"`, `role="img" aria-label="명리일기"`, 높이 24). en과 ja는 앱 이름 글자(`type.title` 20px 600). 랜딩과 같이 워드마크가 한글뿐이라 나눕니다 |
| 아래쪽 링크 | 이용약관, 개인정보 처리방침, 문의와 지원 순서. 지금 페이지는 `aria-current="page"`. 링크는 모두 지금 `lang`을 이어 붙입니다 |
| 언어 바꾸기 | 같은 페이지의 다른 언어(`?lang=`). 각 링크에 `lang`, `hreflang`, 지금 언어는 `aria-current="true"` |
| 본문 폭 | `width: min(100% - 2 × 여백, 42rem)`, 여백 `max(20px, 5vw)`(랜딩 `--gutter`와 같음) |

### 글 자리

| 자리 | ko | en | ja | 출처 |
| --- | --- | --- | --- | --- |
| 이름(en, ja) | (워드마크) | Myungli Diary | 命理日記 | 새 키 필요(writing) |
| 아래쪽 이용약관 | 이용약관 | Terms of Service | 利用規約 | `support.legal.terms` |
| 아래쪽 개인정보 처리방침 | 개인정보 처리방침 | Privacy Policy | プライバシーポリシー | `support.legal.privacy` |
| 아래쪽 문의와 지원 | 문의와 지원 | Help and Support | お問い合わせとサポート | 새 키 필요(writing). 랜딩 `footerSupport`와 같은 글 |
| 언어 이름 | 한국어 | English | 日本語 | 언어마다 자기 이름(랜딩과 같음). 번역하지 않습니다 |

새 키 두 개는 writing `system.support` 슬롯에 더해 달라고 요청했습니다(#1524). 모두 짧은 한 줄이고 아래쪽 줄이 넘치면 줄바꿈되므로 길이 상한은 따로 두지 않습니다.

## 긴 글 요소

본문 글자는 16px. 줄 간격은 ko, ja 1.75, en 1.6. 한 줄 글자 수는 넓은 폭에서 ko 약 51자, ja 약 42자, en 약 86자, 390폭에서 ko 29자, ja 21자, en 43자입니다(시안 실측).

| 요소 | 넓은 폭 | 좁은 폭(≤600) |
| --- | --- | --- |
| `h1` 문서 제목 | 30px 600, 줄 간격 1.3, `text-wrap: balance` | 26px |
| 시행일 줄(`h1` 바로 뒤 문단) | 14px, `color.text.secondary`, 위 8px | 같음 |
| `h2` 조항 | 20px 600, 위 48px, 위에 머리선(`color.line` 0.5px)과 안쪽 24px | 19px, 위 40px, 안쪽 20px |
| `h3` 칸 | 17px 600, 위 28px | 같음 |
| 문단 | 위아래 12px | 같음 |
| 번호와 점 목록 | 왼쪽 1.5em, 항목 사이 6px, 번호와 점은 `color.text.secondary` | 같음 |
| 굵게 | 600(합성 굵기 끔, `font-synthesis: none`) | 같음 |
| 링크 | `color.action.primary`, 밑줄 1px 간격 3px, 올리면 2px | 같음 |
| 인라인 코드(약관 앞 문단의 주소) | 본문 글꼴 0.94em, `color.bg.sheet` 바탕, 머리선 테두리, `radius.xs` | 같음 |
| 바로 가기 상자(`blockquote`) | `color.bg.sheet` 바탕, 머리선 테두리, `radius.md`, 안쪽 14px 16px, 링크 600 | 같음 |
| 포커스 | `color.action.primary` 2px, 간격 3px(랜딩과 같음) | 같음 |

* 줄바꿈: ko `word-break: keep-all`, ja `word-break: auto-phrase`, 둘 다 `overflow-wrap: break-word`(랜딩과 같음).
* 제목으로 이동하면(`#id`) 그 제목에 `gradient.today` 바탕을 얹어 어디로 왔는지 보이게 하고, 위에 16px 여유를 둡니다.

### 표

처리방침에는 2열(2항 칸마다), 3열(3항 보유 기간), 5열(7항 국외 이전) 표가 있습니다.

| 폭 | 모양 |
| --- | --- |
| 넓은 폭 | 본문 폭 가득. 머리 줄은 `color.bg.sheet` 바탕, 14px 600 `color.text.secondary`. 칸은 15px, 줄 간격 1.6(en 1.5), 안쪽 10px 12px, 줄 사이 머리선. 첫 열은 최소 7.5em |
| 3열 이상, 600px 이하 | 줄마다 카드로 쌓습니다. 첫 칸이 카드 제목(16px 600), 나머지 칸은 왼쪽 6.5em에 머리 글자(13px 600 `color.text.secondary`), 오른쪽에 값 |
| 5열 이상, 760px 이하 | 위와 같은 카드. 이 폭에서 5열을 펼치면 칸이 글자 서너 자 폭이 됩니다 |
| 2열 | 늘 표 그대로 |

* 카드에 쓰는 머리 글자는 server가 본문 칸마다 같은 열의 머리 칸 글자를 `data-label`로 붙입니다(`<td data-label="이전 국가">`). 글자만, 꾸밈 없이, 속성 값으로 이스케이프합니다.
* 칸 안 줄바꿈은 `overflow-wrap: break-word`입니다. 칸이 좁아 ja는 표 안에서만 `word-break: normal`(글자 사이), en은 `hyphens: auto`로 끊습니다. `anywhere`는 넓은 폭에서도 "Firebas e"처럼 단어 중간을 끊어 쓰지 않습니다.
* 시안 실측: 1280, 900, 760, 700, 650, 601, 600, 390, 320폭에서 세 언어 모두 표와 페이지가 가로로 넘치지 않습니다.
* `:has()`가 없는 옛 브라우저(Chrome 105, Safari 15.4, Firefox 121 전)는 좁은 폭에서도 표 그대로 보입니다. 글은 모두 읽을 수 있고 칸만 좁아집니다.

## 웹 사이트 방문자 바로 가기 (D149)

처리방침은 앱과 웹을 함께 다루므로, 웹만 방문한 분이 2항 "웹 사이트 방문자" 칸을 바로 찾게 합니다.

* **바로 가기 상자 하나:** 범위 문단 바로 뒤(1항 앞)에 "웹 사이트만 방문했다면 2항 웹 사이트 방문자 칸을 보면 된다"는 한 줄과 그 칸으로 가는 링크를 둡니다. 원문의 `>` 인용으로 쓰고, 처리방침에서 `>`는 이 용도로만 씁니다.
* **목차는 두지 않습니다.** 15개 조항 목차는 첫 화면을 조항 이름으로 채워, 정작 찾으려는 한 칸이 묻힙니다. 앱 이용자는 순서대로 읽거나 브라우저 찾기를 씁니다.
* **웹에서 열 때도 맨 위에서 엽니다.** 랜딩과 셀프 테스트의 처리방침 링크에 `#web-visitors`를 붙이지 않습니다. 맨 위의 제목, 시행일, 범위 문단(누가 처리하는지)을 먼저 보고, 바로 가기 상자를 한 번 누르면 됩니다. 칸 중간에서 열리면 어떤 문서의 어디인지 알기 어렵습니다.
* 칸 id는 세 언어 모두 `web-visitors`입니다. 언어를 바꿔도 같은 자리로 갈 수 있게 언어와 상관없는 이름을 씁니다.

### 원문에 더할 것 (지휘 요청 #1523)

```markdown
> 웹 사이트(앱 소개 페이지와 셀프 테스트)만 방문하셨다면 [2항의 "웹 사이트 방문자" 칸](#web-visitors)을 보시면 됩니다.

...

### 웹 사이트 방문자 {#web-visitors}
```

| 언어 | 상자 글(시안에 얹은 가안, 문구는 지휘와 writing이 정함) | 제목 |
| --- | --- | --- |
| ko | 웹 사이트(앱 소개 페이지와 셀프 테스트)만 방문하셨다면 [2항의 "웹 사이트 방문자" 칸](#web-visitors)을 보시면 됩니다. | `### 웹 사이트 방문자 {#web-visitors}` |
| en | If you have only visited our websites (the app introduction page or the self-tests), see ["Website visitors" in Section 2](#web-visitors). | `### Website visitors {#web-visitors}` |
| ja | ウェブサイト（アプリ紹介ページとセルフテスト）だけを訪問された方は、[2項の「ウェブサイトの訪問者」](#web-visitors)をご覧ください。 | `### ウェブサイトの訪問者 {#web-visitors}` |

server 변환기는 `{#id}` 표기를 읽도록 goldmark `parser.WithAttribute()`를 켭니다. 그 밖의 제목에는 id를 만들지 않습니다(자동 id 없음 그대로).

## 글꼴

웹 글꼴을 내지 않고 기기 글꼴을 씁니다.

| 언어 | 글꼴 목록 |
| --- | --- |
| ko | Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif |
| en | Pretendard, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans", system-ui, sans-serif |
| ja | "Pretendard JP", "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic UI", Meiryo, system-ui, sans-serif |

* 랜딩은 시안 글자만 남긴 부분 집합 글꼴을 쓰지만, 법적 문서는 글이 길고 원문이 바뀌므로 부분 집합이 맞지 않습니다. 전체 글꼴(한글 Pretendard 한 굵기 수백 KB)을 세 굵기 내는 비용에 비해 얻는 것이 적습니다.
* Pretendard의 한글은 Source Han Sans에서 왔고, Android 기본 한글 글꼴(Noto Sans CJK)과 같은 뿌리라 앱과 랜딩에서 넘어와도 결이 크게 다르지 않습니다. iOS와 macOS는 Apple SD Gothic Neo, 히라기노입니다.
* 외부 글꼴 CDN을 쓰지 않으므로 처리방침에 새 국외 이전이나 제3자 요청이 생기지 않고, CSP에 `font-src`를 더하지 않습니다.
* 굵기는 400과 600만 씁니다. 기기 글꼴에 600이 없으면 가까운 굵기로 보이고, 합성 굵기는 끕니다.

## 테마

기기 설정을 따릅니다(`prefers-color-scheme`, 랜딩 V141 ⑤와 같음). 버튼으로 바꾸지 않습니다(스크립트 없음). `legal.css`는 라이트 값을 기본으로, 다크 값을 `@media (prefers-color-scheme: dark)`에 둡니다. 색 토큰은 `color.bg.base`, `color.bg.sheet`, `color.text.primary`, `color.text.secondary`, `color.line`, `color.action.primary`, `gradient.today` 일곱 개입니다.

## 앱에서 열 때

앱은 약관과 처리방침, 지원 페이지를 앱 밖 브라우저로 엽니다(`ExternalBrowser`, `LaunchMode.externalApplication`). 그래서 이 페이지는 기기 브라우저 그대로 보이고, 테마도 기기 설정을 따라 앱과 맞습니다. 앱 안 웹 보기로 바꾸게 되더라도 따로 할 일은 없습니다. 페이지에 스크립트, 쿠키, 외부 요청이 없고, 머리 띠의 이름 링크는 랜딩으로 가는 보통 링크입니다.

## server에 넘기는 것 (#1519)

1. `legal.go`, `support.go`의 인라인 스타일을 `legal.css` 하나로 바꾸고 두 페이지(404 안내 포함)가 위 틀을 함께 씁니다. 파일은 design 경로에서 읽어 넣거나 생성 단계에서 복사하되, 내용은 바꾸지 않습니다.
2. 본문 표 칸마다 `data-label`을 붙입니다(위 "표").
3. 변환기에 `parser.WithAttribute()`를 켭니다(원문에 `{#web-visitors}`가 들어온 뒤 drift로 맞춰도 됩니다).
4. 아래쪽 글자 중 새 키 두 개(이름, 문의와 지원)는 writing 원고가 나오면 씁니다.
5. CSP와 다른 보안 헤더는 그대로입니다.

## 확인한 값 (시안, 2026-12-08)

* 크롬 1280폭과 390폭, 라이트와 다크로 세 언어 처리방침, 이용약관, 지원 페이지를 그려 가로 넘침 0을 확인했습니다. 표는 위 9개 폭에서 확인했습니다.
* 시안의 사업자 정보 칸은 `(사업자명)`처럼 괄호 견본입니다. server는 지금처럼 `LEGAL_BUSINESS_INFO` 값으로 채웁니다.

## 이 문서 밖

* 법적 문서 원문과 문구: 지휘(`docs/legal/`), 화면 글자는 writing.
* 구현과 배포: server.
* 랜딩과 셀프 테스트의 처리방침 링크 주소: web(맨 위로 여는 기본 주소 그대로).
