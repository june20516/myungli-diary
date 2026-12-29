# 명리일기 시각 정체성 기준 (V0·V1·V2)

## 이 문서의 위상
* 명리일기의 색, 그라데이션, 타이포, 간격, 로고 가운데 **지금 유효한 기준**입니다. 시각에 관해서는 이 문서가 제품 배경 원문 06(비공개 기록 `background/06-design-system.md`, D74)을 대체합니다.
* 고치는 쪽은 design입니다. 바꿀 일이 있으면 GitHub Issue(`to:design`)로 보냅니다.
* 왜 이렇게 정했는지는 [V0 spec](specs/2026-10-10-visual-identity-design.md), [V1 spec](specs/2026-10-11-design-tokens-design.md), [V2 spec](specs/2026-10-11-components-design.md)에 있습니다. 결정은 [`decisions.md`](decisions.md)의 결정 V1~V24입니다.
* 눈으로 보려면 [견본 페이지](specimen/index.html)를 엽니다(라이트·다크).
* app이 읽는 데이터는 **디자인 토큰** [`tokens/`](tokens/README.md)과 **컴포넌트 명세** [`components/`](components/README.md)입니다. 계약 버전과 상태는 [`docs/contracts/README.md`](../../contracts/README.md)를 봅니다. 이 문서와 토큰·명세 값이 다르면 토큰·명세가 맞고, 이 문서를 고칩니다.
* 색 값의 출처는 [`tools/palette.py`](tools/palette.py), 토큰 파일은 [`tools/tokens.py`](tools/tokens.py)가 만듭니다.

## 원칙
* 글자가 들어가는 모든 색 조합은 대비 **4.5:1 이상**입니다(비활성 글자만 3:1 이상). `python3 tools/palette.py --check`로 확인합니다.
* **브랜드 색은 UI에, 오행 색은 데이터에만** 씁니다. 서로의 자리에 쓰지 않습니다.
* 화면과 컴포넌트는 원시 팔레트가 아니라 **의미 역할**을 씁니다. 다크 모드는 역할 값만 바뀝니다.
* 다크 모드는 MVP에 포함됩니다.
* **색의 의미 (결정 V8, V136 개정):** 새 역할을 만들 때 이 표로 색 계열을 정합니다. 좋은 쪽 신호에 sage를, 조작에 gold나 coral을 쓰지 않습니다. 길(좋은 기운)에는 붉은 계열을 쓰지 않습니다(D142). 좋지 않은 날은 경고색 없이 neutral로 담담하게 보여줍니다.

  | 색 | 뜻 | 쓰는 곳 |
  | --- | --- | --- |
  | sage | 나와 내 기록, 조작 | 주 버튼, 선택, 용어 토큰, 일기 쓴 날 표시, 로고의 공책 |
  | gold | 오늘의 좋은 기운(길) | 좋은 날·귀인의 날 배지, 좋은 태그, 캘린더 길일 칸, 길흉판정 막대 좋은 쪽 |
  | coral | sage와 짝을 이루는 브랜드 색 | 오늘 바탕 그라데이션(`gradient.today`) 끝, 열린 근거 그라데이션 끝, 로고의 낙관(日) |
  | 자색 | 유료로 열림 | 열린 근거 그라데이션(`gradient.unlocked`) 가운데 색. 원시 팔레트 없이 이 그라데이션에만 있음 |
  | neutral | 그 밖의 날과 정보 | 기신의 날·평범한 날 배지, 캘린더 주의 칸, 바탕·글자·선 |

## 색

### 원시 팔레트
OKLCH 고정 명도 단계로 만듭니다(sage hue 150, coral hue 28, gold hue 75, neutral hue 110).

| 단계 | sage | coral | gold | neutral |
| --- | --- | --- | --- | --- |
| 50 | `#f2f9f3` | `#fef4f2` | `#fef5ea` | `#f7f7f6` |
| 100 | `#e8f2e9` | `#ffe9e5` | `#f8eddd` | `#eeeeed` |
| 200 | `#d4e3d6` | `#f6d5d1` | `#eddbc4` | `#dededc` |
| 300 | `#b8cebc` | `#e8bbb4` | `#dcc3a1` | `#c7c7c5` |
| 400 | `#96b49b` | `#d79990` | `#c7a475` | `#ababa7` |
| 500 | `#749a7b` | `#c4776d` | `#b28646` | `#8f908b` |
| 600 | `#597f61` | `#a75c53` | `#976b26` | `#747570` |
| 700 | `#47634c` | `#814942` | `#745423` | `#5b5b57` |
| 800 | `#354838` | `#5d3631` | `#543e1e` | `#424340` |
| 900 | `#242f26` | `#3b2522` | `#352917` | `#2b2b2a` |
| 950 | - | - | - | `#1b1b1a` |

### 의미 역할

| 역할 | 라이트 | 다크 |
| --- | --- | --- |
| `bg.base` 기본 바탕 | neutral-50 | neutral-950 |
| `bg.sheet` 시트·패널 | `#ffffff` | neutral-900 |
| `text.primary` 본문 글자 | neutral-900 | neutral-100 |
| `text.secondary` 보조 글자 | neutral-700 | neutral-400 |
| `line` 선 | neutral-200 | neutral-800 |
| `action.primary` / `action.on-primary` 주 버튼 바탕 / 글자 | sage-700 / `#ffffff` | sage-300 / neutral-950 |
| `term.bg` / `term.fg` 용어 토큰 | sage-100 / sage-700 | sage-800 / sage-200 |
| `badge.good.bg` / `badge.good.fg` 좋은 날 배지 | gold-600 / `#ffffff` | gold-300 / neutral-900 |
| `badge.gwiin.bg` / `badge.gwiin.fg` 귀인의 날 배지 | gold-100 / gold-700 | gold-800 / gold-200 |
| `badge.gisin.bg` / `badge.gisin.fg` 기신의 날 배지 | neutral-100 / neutral-700 | neutral-800 / neutral-200 |
| `badge.ordinary.border` / `badge.ordinary.fg` 평범한 날 배지 (바탕 없음) | neutral-300 / neutral-700 | neutral-700 / neutral-400 |
| `calendar.good.bg` 캘린더 좋음 칸 | gold-100 | gold-900 |
| `calendar.caution.bg` 캘린더 주의 칸 | neutral-100 | neutral-900 |
| `chip.bg` 칩 바탕 | `#ffffff` 알파 0.70 | `#ffffff` 알파 0.08 |
| `swatch.border` 오행 견본 테두리 | neutral-900 알파 0.18 | neutral-100 알파 0.28 |

**V2 역할** (컴포넌트 명세에서 씀)

| 역할 | 라이트 | 다크 |
| --- | --- | --- |
| `scrim` 시트·확인 창 바깥 덮개 | neutral-950 알파 0.32 | `#000000` 알파 0.50 |
| `inverse.bg` / `inverse.fg` 토스트 | neutral-900 / neutral-100 | neutral-100 / neutral-900 |
| `disabled.bg` / `disabled.fg` 비활성 (글자 대비 3:1 이상) | neutral-100 / neutral-600 | neutral-800 / neutral-500 |
| `bar.bg` 반투명 탭 바 | `#ffffff` 알파 0.62 | neutral-900 알파 0.62 |
| `seal.fill` 진한 낙관 도장 | → `action.primary` | → `action.primary` |
| `seal.soft` 옅은 낙관 도장 | sage-700 알파 0.22 | sage-200 알파 0.28 |
| `seal.knock` 도장에 새긴 날짜 | sage-50 | neutral-900 |
| `seal.on-soft` 옅은 도장 위 sage 글자 | sage-800 | sage-200 |
| `status.bg` / `status.fg` 상태 꼬리표 | → `term.bg` / `term.fg` | → `term.bg` / `term.fg` |
| `tag.good.bg` / `.fg` 좋은 태그 | gold-100 / gold-700 | gold-800 / gold-200 |
| `tag.bad.bg` / `.fg` 나쁜 태그 | neutral-100 / neutral-700 | neutral-800 / neutral-200 |
| `tag.neutral.border` / `.fg` 중립 태그 (바탕 없음) | neutral-300 / neutral-700 | neutral-700 / neutral-400 |
| `calendar.weekday.sun` / `.sat` 달력 요일 머리 일·토 | → `ohaeng.fire.fg` / `ohaeng.earth.fg` | 같음(모드별 값) |
| `skeleton.bone` 불러오는 중 자리 | neutral-900 알파 0.07 | neutral-100 알파 0.08 |
| `timeline.line` 일기 목록 흐름 줄 | → `line` | → `line` |

* 비활성 글자는 WCAG 1.4.3의 예외지만 3:1 이상을 지킵니다.
* 날의 성격 한자 태그(`hanja-tag`)는 배지와 같은 길흉 톤(V8)을 씁니다. 그 밖의 사주 용어 태그는 `term` 초록입니다(D108 ②, V96).
* 요일 머리의 일·토만 오행 글자색(화·토)을 씁니다. 오행 색을 데이터 밖에 쓰는 유일한 예외로, 날짜 숫자에는 넣지 않습니다(결정 V19).

* 용어 토큰은 굵게 하지 않고 색과 바탕으로만 표시합니다.
* 날의 성격 배지(엔진 `DayKind`)의 강도는 좋은 날 `YONGSIN_DAY`(채움) > 귀인의 날 `GWIIN_DAY`(옅은 gold) > 기신의 날 `GISIN_DAY`(옅은 회색) > 평범한 날 `ORDINARY_DAY`(테두리만) 순입니다.

### 캘린더 길흉
* 엔진 `LuckLevel`을 **날짜 칸을 옅게 채워** 보여줍니다. `GOOD`은 `calendar.good.bg`, `CAUTION`은 `calendar.caution.bg`이고, `NEUTRAL`은 채우지 않습니다.
* 길흉에는 점을 쓰지 않습니다. 달력 칸의 다른 표시는 V2에서 정했습니다(결정 V19): 일기 쓴 날은 옅은 낙관 도장, 오늘은 낙관 윤곽선, 선택은 sage 굵은 숫자 + 펼침 밑줄, 일정은 sage 점.
* 채운 칸은 바탕과 대비가 1.1~1.2:1이라 색만으로는 뜻이 전해지지 않습니다. 날짜를 누르면 그날 정보에 글로 나오고, 스크린리더 라벨에 길흉 낱말을 넣습니다(`components/calendar.json` day-cell).

### 오행 팔레트 (데이터 전용)

| 오행 | 견본 | 라이트 바탕 / 글자 | 다크 바탕 / 글자 |
| --- | --- | --- | --- |
| 목 | `#418e47` | `#dff1df` / `#2f5831` | `#213321` / `#c4e1c4` |
| 화 | `#d24d45` | `#ffe4e0` / `#733a35` | `#402623` / `#f7ccc6` |
| 토 | `#dea645` | `#f7e9d5` / `#65470f` | `#392b16` / `#ead4b3` |
| 금 | `#f8fafd` 흰색 | `#f5f7f9` / `#474e55`, 테두리 `#b9bec4` | `#d5d8db` / `#2d343a` |
| 수 | `#18202b` 먹색 | `#242e3d` / `#eef2f9` | `#0a1018` / `#dadee5`, 테두리 `#3c434d` |

* **견본**은 행운 색 견본, 오행 분포처럼 색 자체를 보여주는 자리에 씁니다. 실제 옷 색을 가리키므로 모드와 관계없이 같은 값입니다.
* 견본에는 항상 얇은 테두리 `swatch.border`를 둡니다(라이트 neutral-900 알파 0.18, 다크 neutral-100 알파 0.28).
* **바탕 / 글자**는 원국표 칸처럼 글자가 얹히는 자리에 씁니다.
* **금은 흰색, 수는 먹색**입니다(D114, 결정 V98). 국내 사주 앱 관습과 원전(窮通寶鑑 五行總論 "水黑", 淮南子 天文訓 白虎, 玄武)을 따릅니다. 모드와 관계없이 금은 가장 밝은 칸, 수는 가장 어두운 칸이고, 수 칸은 진한 바탕에 밝은 글자(반전)입니다.
* 금과 수 칸에는 1px 안쪽 테두리 `ohaeng.metal.border`, `ohaeng.water.border`를 늘 그립니다. 칸이 화면 바탕과 가까운 모드(라이트 금, 다크 수)에서만 보입니다.
* 간지 태그의 흰 원 안 한자는 `ohaeng.*.glyph`입니다. 오행 글자가 흰 원에서 읽히면 글자색, 아니면 알약 바탕색(라이트 수, 다크 금)으로 V78과 같은 규칙입니다.

## 그라데이션 `gradient.today`

| 모드 | 시작 | 끝 | 각도 |
| --- | --- | --- | --- |
| 라이트 | `#eef4ef` | `#fbefee` | 160° |
| 다크 | `#162017` | `#271818` | 160° |

* 데일리 카드, 온보딩, 공유 이미지에만 씁니다. 나머지 화면은 `bg.base`입니다.
* 공유 이미지는 라이트로 고정합니다.
* 위에는 `text.primary`, `text.secondary`만 올립니다.
* 컴포넌트는 이 토큰이 두 색이라고 가정하지 않습니다. 단색으로 바뀌어도 깨지지 않아야 합니다.

## 그라데이션 `gradient.unlocked` (결정 V111, D118)

| 모드 | 시작 | 가운데 | 끝 | 각도 |
| --- | --- | --- | --- | --- |
| 라이트 | `sage.700` `#47634c` | 자색 `#7a5b9c` | `coral.600` `#a75c53` | 90° |
| 다크 | `sage.400` `#96b49b` | 자색 `#cdadf4` | `coral.400` `#d79990` | 90° |

* 가운데 자색이 유료로 열림의 색입니다(결정 V136, 1.11.0). 1.10.0까지는 금빛(라이트 `#8b640f`, 다크 `#e1b66c`)이었고, 길이 금빛이 되면서 무료 좋은 기운과 갈리도록 바꿨습니다.
* 근거와 해석이 열려 있다는 표시에만 씁니다: 반짝임 띠(`unlock.glint`), 동작 줄이기 때 구역 제목 글자와 왼쪽 선(`unlock.mark`), 열린 날 근거 아이콘, 열림 꼬리표 테두리.
* 글자로도 쓰여 멈춤 색마다 `bg.base`, `bg.sheet` 위 대비 4.5:1을 넘깁니다(`palette.py --check`).
* 화면 바탕으로는 쓰지 않습니다. 바탕 그라데이션은 `gradient.today` 하나입니다.

## 타이포그래피

**글꼴 묶음** (대체 순서까지 적습니다. 영어는 한국어 묶음을 씁니다)

| 토큰 | 한국어·영어 | 일본어 |
| --- | --- | --- |
| `font.family.sentence` 문장 | Gowun Dodum, Pretendard, sans-serif | Zen Maru Gothic, Pretendard JP, sans-serif |
| `font.family.ui` UI·데이터 | Pretendard, sans-serif | Pretendard JP, sans-serif |
| `font.family.hanja` 원국표 한자 | Pretendard JP, sans-serif | Pretendard JP, sans-serif |

**글자 스타일**

| 토큰 | 글꼴 | 크기 | 굵기 | 줄 간격 (ko·en / ja) | 자간 (ko·en / ja) |
| --- | --- | --- | --- | --- | --- |
| `type.sentence.card` 카드 문장 | sentence | 17 | 400 | 1.65 / 1.75 | 0 / 0 |
| `type.sentence.body` 일반 본문 (일기, 풀이) | sentence | 15 | 400 | 1.6 / 1.7 | 0 / 0 |
| `type.display` 큰 제목 | ui | 24 | 600 | 1.25 | -0.48 / 0 |
| `type.title` 화면 제목 | ui | 20 | 600 | 1.3 | -0.40 / 0 |
| `type.subtitle` 소제목 | ui | 16 | 600 | 1.4 | -0.32 / 0 |
| `type.label.lg` 버튼·탭 | ui | 14 | 600 | 1.3 | -0.28 / 0 |
| `type.label.md` 칩·배지 | ui | 13 | 500 | 1.3 | -0.26 / 0 |
| `type.caption.md` 캡션·날짜 | ui | 12 | 500 | 1.3 | -0.24 / 0 |
| `type.caption.sm` 원국표 칸 아래 표기 | ui | 11 | 500 | 1.3 | -0.22 / 0 |
| `type.numeric.calendar` 캘린더 날짜 | ui | 14 | 500 | 1.2 | 0 / 0 |
| `type.numeric.table` 대운·세운 표의 나이·연도 | ui | 13 | 500 | 1.3 | 0 / 0 |
| `type.hanja.pillar` 원국표 한자 | hanja | 17 | 700 | 1.0 | 0 / 0 |
| `type.body.ui` 확인 창 본문, 설정·일정 줄 (V2) | ui | 14 | 400 | 1.5 | -0.28 / 0 |
| `type.caption.lg` 배너, 이유 한 줄, 도움말, 칩 설명 (V2) | ui | 13 | 400 | 1.45 | -0.26 / 0 |

* 크기와 자간 단위는 px입니다.
* 한국어 UI 자간은 글자 크기의 -2%입니다. 문장 글꼴, 일본어, 숫자, 한자는 0입니다.
* `numeric.*`은 고정폭 숫자(`tnum`)를 켭니다.
* 일본어는 한자·가나가 섞여 빽빽하므로 문장 줄 간격을 한국어보다 넓힙니다(카드 1.75, 본문 1.7). 예문으로 정한 값이라 W1 원어민 검수 문장이 나오면 다시 확인합니다.
* 문장 글꼴은 400만 씁니다. 가짜 볼드를 만들지 않습니다.
* 원국표 한자는 언어와 관계없이 Pretendard JP입니다.
* 네 글꼴 모두 SIL OFL 1.1입니다.
* 앱은 기기의 글자 크기 설정을 따릅니다. 원국표·만세력·대운 표와 달력 칸처럼 칸이 고정된 곳만 1.3배 상한을 둡니다.

## 간격과 반경

| 간격 토큰 | `space.2` | `space.4` | `space.8` | `space.12` | `space.16` | `space.20` | `space.24` | `space.32` | `space.48` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 값 (px) | 2 | 4 | 8 | 12 | 16 | 20 | 24 | 32 | 48 |

| 반경 토큰 | 값 (px) | 예시 쓰임 |
| --- | --- | --- |
| `radius.xs` | 4 | 문장 안 용어 토큰, skeleton 글자 줄 |
| `radius.sm` | 8 | 캘린더 칸, 원국표 칸, 체크 상자 |
| `radius.md` | 12 | 버튼, 입력창, 안내 배너, 설정·동의 카드, 휠 선택 띠 |
| `radius.lg` | 20 | 카드, 확인 창, 일기 종이 |
| `radius.xl` | 28 | 아래에서 올라오는 시트의 위쪽 모서리 |
| `radius.full` | 9999 | 배지, 칩, 태그, 토스트, segmented, 꼬리표 |

* 컴포넌트별 값은 [컴포넌트 명세](components/README.md)에 있습니다.

## 움직임과 그림자 (V2, 토큰 1.1.0)

| 토큰 | 값 | 쓰임 |
| --- | --- | --- |
| `motion.duration.short` / `fade` / `medium` / `select` / `long` / `stamp` | 200 / 280 / 320 / 340 / 420 / 520ms | 사라짐 / 덮개·이전 선택 표시 / 나타남 / 선택 이동 / 시트·밑줄 / 도장 |
| `motion.duration.breathe` / `toast-hold` | 1800 / 2500ms | 숨쉬기 한 주기 / 토스트 머무름 |
| `motion.easing.seep` / `enter` / `exit` / `stamp-press` / `standard` | (0.2,0.7,0.2,1) / (0.2,0.8,0.2,1) / (0.4,0,1,1) / (0.5,0,0.9,0.6) / (0.4,0,0.2,1) | 스밈 / 들어옴 / 나감 / 도장 누름 / 일반 |
| `shadow.raised` | 0 4px 16px neutral-900 알파 0.14 | 공유 미리보기 이미지에만 |

그림자는 공유 미리보기 한 곳에만 씁니다. 나머지 층은 바탕색과 선으로 나눕니다.

## 상호작용 언어 (결정 V14)

먹이 종이에 스미는 느낌을 모든 움직임의 공통 말로 씁니다. 상세는 [`components/interaction.md`](components/interaction.md).

| 순간 | 패턴 |
| --- | --- |
| 누름 | 먹 번짐 `press.ink`: 누른 자리에서 부드러운 원형 얼룩 |
| 나타남·사라짐 | 스밈 `appear.seep` / `disappear.seep`: 제자리에서 흐림 + 투명도 |
| 선택 바뀜 | 스밈 이동 `select.seep-slide`: 거리의 15%만 미끄러짐 |
| 불러오는 중 | 먹 숨쉬기 `loading.breathe`(skeleton). 스피너 없음 |
| 기록됨 | 낙관 도장 찍힘 `seal.stamp` |
| 시트 깊어짐 | 겹쳐 쌓기 `sheet.stack`. 뒤로, 끌어내리기, 바깥 누르기 모두 한 단계(V100) |
| 화면 이동 | 안쪽 화면은 `page.push`(오른쪽 24px, 320ms, V67), 탭 사이는 `tab.switch`(겹쳐 투명도만, 200ms, V104) |
| 입력 포커스 | 테두리 2px sage `focus.ring` |

* 햅틱은 의미 있는 순간(선택 바뀜, 저장·완료, 반응, 되돌릴 수 없는 동작)에만.
* 동작 줄이기가 켜지면 투명도 변화만 남깁니다.

## 낙관 도장 (결정 V16)

로고의 낙관 모양(경로 `M1.2 1.5 q8.8 -1.3 17.6 0 q1.2 8.5 0 17 q-8.8 1.3 -17.6 0 q-1.2 -8.5 0 -17 z`, -8°)을 "내가 했다"는 기록의 표시로 씁니다. 변형은 진한 `fill`, 옅은 `soft`, 윤곽 `outline` 셋입니다.

| 쓰는 곳 | 변형 · 크기 |
| --- | --- |
| 선택된 탭, 반응 하트 | fill 34 (안의 아이콘 `action.on-primary`) |
| 일기 종이 오른쪽 아래 | fill 64 (날짜를 새김) |
| 달력 일기 쓴 날 / 오늘 | soft 26 / outline 26 |
| 일기 목록 날짜 | soft 34 |
| 질문 카드 "쓴 일기 보기" 버튼 뒤 | soft 52 |

## 아이콘 (결정 V15·V18)

* [Phosphor](https://phosphoricons.com) 2.1.2(MIT). 앱 패키지 이름과 버전은 [`components/elements.json`](components/elements.json) `icon.set`에 있습니다. 평소·미선택 **Light**, 선택 **Regular**. Bold는 쓰지 않고, Fill은 경고 표시에만 씁니다.
* 세트에 없는 것(오행·절기·시간 모름 등)만 Phosphor 24 격자와 획 규칙으로 직접 그립니다.
* **빨간색을 쓰지 않습니다.** 되돌릴 수 없는 동작은 문장 앞 경고 표시(Phosphor `warning-circle` Fill, 글자색)와 굵은 본문색으로 구분합니다. Fill은 이 표시에만 씁니다.

## 로고

| 파일 | 쓰임 |
| --- | --- |
| [`logo/icon-large.png`](logo/icon-large.png) | 앱 아이콘, 60px 이상 (스토어, 홈 화면). 1024 PNG, 알파 없음 |
| [`logo/icon-small.png`](logo/icon-small.png) | 앱 아이콘, 48px 이하 (설정, 알림, 스포트라이트). 책을 키우고 낙관을 1.45배로 키운 평면판, 1024 PNG, 알파 없음 |
| [`logo/icon-android-background.png`](logo/icon-android-background.png), [`logo/icon-android-foreground.png`](logo/icon-android-foreground.png) | Android 적응형 아이콘 레이어 (108dp 캔버스 1024 PNG, 전경은 투명 배경이고 가운데 66dp 안전 원 안) |
| [`logo/wordmark.svg`](logo/wordmark.svg), [`logo/wordmark-dark.svg`](logo/wordmark-dark.svg) | 워드마크 (고운돋움 아웃라인) |
| [`logo/lockup.png`](logo/lockup.png), [`logo/lockup-dark.png`](logo/lockup-dark.png) | 아이콘 + 워드마크 가로 조합, 높이 288 PNG. 라이트는 공유 이미지 로고, 다크는 다크 바탕 문서와 견본용(공유 이미지는 라이트 고정, V5) |
| [`logo/source/`](logo/source/) | 떼어 낸 책 그림 2048(알파): 질감판 `book-detailed.png`, 평면판 `book-flat.png`. 위 PNG의 원본 |
| [`logo/app-icon.json`](logo/app-icon.json) | 위 PNG의 sha256, 원본 sha256, resvg 버전, Android 전경 안전 영역 측정값 (`tools/app_icon.py`가 씀. 수치의 기준은 이 파일) |

* **앱 아이콘은 래스터 그림입니다(결정 V99, V7 개정).** 세이지 공책 + 반시계 낙관 日 방향은 V7 그대로이고, 표지 결, 책등, 책갈피 리본, 그림자가 있습니다. 사용자가 이미지 생성 도구로 만든 그림에서 배경과 워터마크 없이 책과 그림자만 떼어 낸 것이 `logo/source/`입니다.
* 앱 아이콘 원본은 모서리 없는 풀블리드 정사각입니다. 모서리는 플랫폼이 깎습니다. 배경은 V7 SVG와 같은 대각선 그라데이션(`#e8f2e9` → `#ffe9e5`)에 옅은 종이 결입니다.
* 배치는 V7 SVG 비율입니다: 책 몸통(리본 뺀) 높이가 큰 원형 72%, 작은 원형 76%. Android 전경은 100 단위 큰 원형 배치를 0.66배로 줄여 108 캔버스 가운데에 둡니다(옛 SVG `translate(21 21) scale(0.66)`과 같음). 책과 그림자 끝은 가운데 66dp 안전 원 안이고, 측정값은 `app-icon.json`에 있고 `test_logo.py`가 PNG 픽셀로 다시 잽니다.
* 원본 PNG를 다시 만들 때(저장소 루트에서, resvg 필요): `uv run --with pillow==11.0.0 --with numpy==2.1.3 --with scipy==1.14.1 python docs/identity/design/tools/app_icon.py`. 같은 원본과 같은 도구 버전이면 같은 파일이고, `test_logo.py`가 `app-icon.json`과 대조합니다. 원본 PNG는 바이너리라 저장소 이력이 커지므로, 그림을 바꾸는 의도가 있는 PR에서만 다시 만들어 커밋합니다.
* 크기별 PNG 내보내기는 app이 앱 빌드 설정에서 합니다.
* **정본은 위 PNG입니다.** 옛 도형판 SVG(`icon-*.svg`, `lockup*.svg`)는 app이 래스터 원본으로 옮긴 뒤(#909) 지웠습니다(#1103, git 이력과 옛 시안에 남음). 새 아이콘 낙관은 그림이라 경로가 없고, UI의 낙관 도장 모양(V16)은 지금처럼 컴포넌트 명세의 경로 값이 기준입니다(그 값은 옛 SVG 낙관에서 왔음).
* 워드마크는 글꼴로 다시 쓰지 않고 SVG 파일을 그대로 씁니다. 다크 바탕에는 `-dark` 파일을 씁니다.
* 워드마크를 다시 만들 때: `uv run --with fonttools==4.54.1 python docs/identity/design/tools/wordmark.py --font <GowunDodum-Regular.ttf> --out-dir docs/identity/design/logo`. 가로 조합 PNG는 그 뒤 `tools/app_icon.py`로 다시 만듭니다.

## 스플래시와 launch (결정 V150, V151, D157 ⑦)

앱을 열면 네이티브 스플래시, 앱이 그리는 launch 화면이 차례로 나오지만 사용자에게는 한 화면으로 보이게 합니다. 새로 그리지 않고 앱 아이콘의 책 그림과 기본 바탕색만 씁니다. 정적 네이티브 스플래시가 끝나면 launch에서 책이 커진 뒤 펼쳐지는 열림 애니메이션을 한 번 보입니다(아래 "열림 애니메이션", 결정 V151).

| 항목 | 값 |
| --- | --- |
| 바탕 | `bg.base`: 라이트 `#f7f7f6`(neutral-50), 다크 `#1b1b1a`(neutral-950). 기기의 다크 모드를 따릅니다 |
| 표지 | [`logo/icon-android-foreground.png`](logo/icon-android-foreground.png) 그대로(108 캔버스 1024 PNG, 투명 바탕, 책과 그림자가 가운데 66 안전 원 안). 라이트와 다크가 같은 그림입니다 |
| 크기 | 표지 캔버스 288 × 288(dp, pt, 논리 px). 책은 약 112 × 141로 보입니다 |
| 자리 | 화면 전체(상태 바, 내비게이션 바, 안전 영역 포함)의 가운데. 안전 영역 안 가운데가 아닙니다 |
| 아이콘 배경 | 없음(Android `windowSplashScreenIconBackgroundColor`를 두지 않음) |
| 글자, 워드마크 | 없음 |
| 움직임 | 정적 네이티브 스플래시는 움직이지 않습니다. launch의 첫 프레임은 같은 자리, 같은 크기의 닫힌 책이고, 그 뒤 열림 애니메이션(커짐, 표지와 속지 두 장 넘김, 다음 화면으로 스밈)을 한 번 보입니다. 동작 줄이기면 움직이지 않습니다 |

* **Android 12 이상(SplashScreen API):** `windowSplashScreenBackground`는 위 바탕색(`values`와 `values-night`), `windowSplashScreenAnimatedIcon`은 표지입니다. 아이콘 배경이 없는 표지 규격은 288 × 288dp 캔버스에서 지름 192dp 원 안입니다([Android 문서](https://developer.android.com/develop/ui/views/launch/splash-screen) "App icon without an icon background: this must be 288×288 dp and fit within a circle 192 dp in diameter"). 표지의 안전 원은 108 캔버스의 66(비율 0.611)이라 192 / 288(0.667) 안이고, 그림자 끝(32.7, `app-icon.json` `anyMaxRadiusDp`)도 288 캔버스에서 반지름 87.1dp로 96 안이라 잘리지 않습니다. 브랜드 이미지(`windowSplashScreenBrandingImage`)는 두지 않습니다.
* **Android 12 아래:** androidx `core-splashscreen`(`Theme.SplashScreen`, `postSplashScreenTheme`, `installSplashScreen()`)으로 API 23부터 같은 모습입니다(같은 문서 migrate 절 "the system displays the same splash screen on all versions of Android"). 스플래시가 끝난 뒤의 테마(`postSplashScreenTheme`) 창 바탕도 같은 `bg.base`라 앱의 첫 프레임 전에 흰 바탕이 번쩍이지 않습니다.
* **iOS(LaunchScreen.storyboard):** 바탕은 라이트와 다크 두 모습을 가진 색 애셋, 표지는 288 × 288pt 이미지(@1x 288, @2x 576, @3x 864 px)를 화면 가운데(안전 영역이 아니라 상위 뷰 가운데)에 둡니다. 지금의 흰 바탕과 `LaunchImage`는 이것으로 바꿉니다.
* **launch 화면(앱이 그림):** 같은 바탕에 같은 표지를 같은 크기, 같은 자리(화면 전체 가운데)에서 시작해 열림 애니메이션을 보입니다. skeleton은 지금처럼 뼈 없이 "불러오는 중"만 스크린리더에 알리고(V66, 컴포넌트 `skeleton`), 표지는 스크린리더가 읽지 않습니다. 300ms 규칙(skeleton이 늦게 보임)과 상관없이 표지는 처음부터 보입니다. `offline`과 오류는 표지 없이 지금의 `error-state`입니다.
* **기기 준비의 창**(알림, IDFA 안내, ATT)은 launch(애니메이션 포함)가 끝난 뒤 today 전에 뜹니다(D157 ⑦). 책 위에 뜨지 않습니다. 광고 동의 창(IDFA 안내와 ATT)을 띄울 실행에서만 launch가 펼친 책을 `disappear.seep`으로 거두고 `bg.base` 바탕만 남긴 뒤 그 위에 창을 띄우며, 닫히면 다음 화면입니다. 창이 없는 실행은 펼친 책 위로 다음 화면이 스며 스플래시, launch, 다음 화면이 끊김 없이 이어집니다. 알림 권한 창은 `notify-ask` 화면에서만 뜹니다(app AQ4-A3).
* 상태 바와 내비게이션 바는 바탕과 같은 색(또는 투명)이고 아이콘은 라이트에서 어둡게, 다크에서 밝게입니다.
* 크기별 PNG와 플랫폼 자원 내보내기는 앱 아이콘과 같이 app이 합니다. 확인 그림: [`artifacts/2026-12-10-aq4-splash/`](artifacts/2026-12-10-aq4-splash/).

### 열림 애니메이션 (결정 V151, D157 ⑦ 개정)

표지가 조금 커진 뒤 책등을 축으로 넘어가고, 바로 뒤따라 속지 두 장이 촤르르 넘어가 노트 줄이 그어진 펼친 면이 됩니다. 그 위로 다음 화면이 스밉니다. 정적 스플래시 뒤 약 1.54초입니다. 움직이는 견본: [`artifacts/2026-12-10-aq4-splash-open/`](artifacts/2026-12-10-aq4-splash-open/)(`build.py`, 사용자 채택 2026-12-10, Stitch 비교안 `stitch.html`은 쓰지 않음).

**층 그림.** [`logo/splash/`](logo/splash/)의 투명 PNG 6장(1536 × 1024)입니다. `tools/splash_open.py`가 `logo/source/book-detailed.png`에서 다시 만들고 손으로 고치지 않습니다. 6장은 모두 같은 사각형에 겹쳐 그리면 맞습니다. 자리 값의 출처는 [`logo/splash/splash-open.json`](logo/splash/splash-open.json)이고, 아래 좌표는 스플래시 288 캔버스(화면 전체 가운데, 왼쪽 위가 0, 0) 단위입니다. 라이트와 다크가 같은 그림입니다.

| 파일 | 내용 | 그리는 순서(아래부터) |
| --- | --- | --- |
| `shadow-left.png` | 펼친 왼쪽 면 그림자 | 1 |
| `book-base.png` | 뒤표지, 책등, 노트 줄 속지 윗면(책등 쪽 골 그늘), 속지 단면, 책갈피 끈, 원래 그림자 | 2 |
| `leaf-front.png`, `leaf-back.png` | 넘어가는 속지 한 장의 앞면(오른쪽)과 뒷면(넘어간 왼쪽). 노트 줄과 책등 쪽 골 그늘. 두 장이 같은 그림을 씁니다 | 3, 4(속지 둘째, 첫째) |
| `cover-front.png`, `cover-inside.png` | 앞표지 바깥(낙관 포함)과 안쪽(같은 초록 천, 조금 어둡게) | 5 |

| 값 | 288 캔버스 단위 |
| --- | --- |
| 층 사각형 | 왼쪽 -33.04, 위 55.85, 폭 265.44, 높이 176.96(왼쪽이 캔버스 밖으로 나감) |
| 넘김 축 | 세로선 x = 99.07(층 사각형 안에서 132.11), 앞표지와 속지 두 장이 같은 축 |
| 원근 거리 | 368.76(표지 판 폭 92.19 × 4) |
| 가운데로 옮김 | 오른쪽으로 41.56(펼친 책 가운데가 캔버스 가운데로) |
| 넘어가는 면의 앞뒤 | 각도 90°를 넘으면 앞면(`cover-front`, `leaf-front`) 대신 뒷면(`cover-inside`, `leaf-back`)을 그립니다 |

**단계.** 시각은 launch 첫 프레임부터입니다. 곡선은 `motion.easing.*`입니다.

| 단계 | 시작 | 시간 | 곡선 | 값 |
| --- | --- | --- | --- | --- |
| 커짐 | 0 | 420ms `motion.duration.long` | `enter` | 책 전체 배율 1 → 1.5, 기준점은 288 캔버스 가운데(144, 144) |
| 표지 넘김 | 420 | 700ms `motion.duration.open` | `standard` | 앞표지 회전 0° → 180°(오른쪽 끝이 화면 앞쪽으로 들리며 왼쪽으로 넘어감). 가운데로 옮김은 표지 각도에 비례(각도 / 180 × 41.56) |
| 속지 첫째 넘김 | 680(표지 시작 뒤 260) | 420ms `long` | `standard` | 0° → 180° |
| 속지 둘째 넘김 | 800(표지 시작 뒤 380) | 420ms `long` | `standard` | 0° → 180° |
| 다음 화면 | 1220 또는 진입 계산이 끝날 때 중 늦은 쪽 | 320ms `medium` | `seep` | `appear.seep`(흐림 8 → 0, 투명도 0 → 1)으로 펼친 책 위에 스밈. 진입 계산이 늦으면 펼친 끝 모습으로 기다립니다 |

* **넘어가는 동안:** 넘어가는 면은 밝기를 1 - 0.12 × sin(각도)로 낮춥니다. 오른쪽 속지 면(층 `book-base`의 속지 자리, 왼쪽 99.59, 위 81.43, 폭 93.40, 높이 123.21)에는 왼쪽부터 오른쪽 70%까지 옅어지는 그늘(색 `rgba(40, 32, 24, a)`, a = 0.22 × 지금 넘어가는 면들의 sin(각도) 중 가장 큰 값)이 스칩니다. `shadow-left`의 투명도는 표지 각도 150°에서 0, 180°에서 1입니다.
* **겹침 순서:** 오른쪽에 놓인 동안(90° 이하)은 앞표지가 맨 위, 그 아래 속지 첫째, 둘째입니다. 90°를 넘은 면은 나중에 넘어간 것이 위입니다(끝 모습에서 속지 둘째가 맨 위, 그 둘레로 표지 안쪽 초록이 조금 보임).
* **동작 줄이기(OS 설정):** 커짐과 넘김 없이 닫힌 책(네이티브와 같은 모습)으로 있다가 다음 화면이 투명도만으로 나타납니다(`appear.seep`의 `reduceMotion: opacity-only`).
* **첫 프레임:** 층 그림을 배율 1로 겹친 닫힌 책은 네이티브 스플래시 표지(`icon-android-foreground.png`, 288 캔버스)와 1 단위 안쪽으로 겹칩니다(견본에서 잼). 넘어갈 때 표지가 바뀌어 보이지 않습니다.
