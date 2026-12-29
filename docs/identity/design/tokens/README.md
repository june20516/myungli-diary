# 명리일기 디자인 토큰

계약 버전: 1.12.0

* 제공: design / 사용: app (계약 목록 `docs/contracts/README.md`)
* 근거: [V1 spec](../specs/2026-10-11-design-tokens-design.md), [V2 spec](../specs/2026-10-11-components-design.md) §5, 결정 V8~V13·V42·V57·V58·V67·V74·V84·V86·V93·V102([`../decisions.md`](../decisions.md)), [같은 날 여러 편 spec](../specs/2026-10-22-diary-row-multi-design.md) §5(1.2.0), [DS1 규칙 spec](../specs/2026-11-05-ds1-rules-design.md) §8(1.3.0), [DS1 화면 spec](../specs/2026-11-05-ds1-screens-design.md) §3(1.4.0), 결정 V98(1.5.0, 오행 금과 수), 사람이 읽는 기준은 [`../visual-identity.md`](../visual-identity.md)
* 컴포넌트 명세(`../components/`)가 이 토큰을 `{이름}`으로 가리킵니다.
* 형식: [DTCG Format Module 2025.10](https://www.designtokens.org/tr/2025.10/format/)
* 이 파일들은 생성기가 만듭니다. **손으로 고치지 않습니다.** 고칠 일은 GitHub Issue(`to:design`)로 보냅니다.

## 파일

| 파일 | 담는 것 |
| --- | --- |
| `primitive.tokens.json` | 모드와 무관한 값. 원시 팔레트 `color.sage.*`·`color.coral.*`·`color.gold.*`(1.11.0)·`color.neutral.*`, `color.white`, 오행 견본 `color.ohaeng.<오행>.swatch`, 간격 `space.*`, 반경 `radius.*`, 움직임 시간 `motion.duration.*`·곡선 `motion.easing.*`, 그림자 `shadow.*` |
| `color.light.tokens.json` | 의미 역할 `color.*`(라이트: 바탕·글자·버튼·배지·달력·토스트·비활성·도장·태그·상태 꼬리표·덮개·탭 바·skeleton 등), 오행 바탕·글자 `color.ohaeng.<오행>.bg/.fg`, 간지 태그 한자색 `color.ohaeng.<오행>.glyph`, 금과 수 칸 테두리 `color.ohaeng.metal.border`·`water.border`, 그라데이션 `gradient.today` |
| `color.dark.tokens.json` | 위와 같은 이름, 다크 값 |
| `typography.tokens.json` | 글꼴 묶음 `font.family.*`, 글자 스타일 `type.*` (한국어·영어) |
| `typography.ja.tokens.json` | 위와 같은 이름, 일본어 값 |

## 조합

테마 하나 = `primitive` + 색 모드 파일 하나 + 글자 언어 파일 하나.

* 영어는 한국어 파일(`typography.tokens.json`)을 씁니다.
* 짝 파일(라이트·다크, 한국어·일본어)은 토큰 이름 목록이 같습니다. 서로 다른 파일이 같은 이름을 정의하지 않습니다.
* 화면과 컴포넌트는 원시 팔레트가 아니라 의미 역할(`color.bg.base` 등)을 씁니다. 다크 모드는 역할 값만 바뀝니다.
* 오행 색은 데이터(행운 색 견본, 오행 분포, 원국표)에만 쓰고, 브랜드 색은 UI에만 씁니다.

## 형식

* **색:** `{"colorSpace": "srgb", "components": [r, g, b], "hex": "#rrggbb"}`
  * 기준값은 `hex`입니다. `components`는 hex 채널을 255로 나눠 소수 넷째 자리에서 반올림한 값입니다.
  * 투명도가 있으면 `alpha`(0~1)가 붙습니다. 알파는 hex에 넣지 않습니다. 해당 토큰(라이트 / 다크):
    * `color.chip.bg` 0.70 / 0.08, `color.swatch.border` 0.18 / 0.28
    * `color.scrim` 0.32 / 0.50, `color.bar.bg` 0.62 / 0.62, `color.seal.soft` 0.22 / 0.28, `color.skeleton.bone` 0.07 / 0.08
* **참조:** `"{color.sage.700}"`처럼 다른 토큰의 `$value` 전체를 가리킵니다. 참조는 같은 테마 조합 안에서 모두 풀립니다.
  * 의미 역할은 원시 팔레트를 참조합니다.
  * 다음 두 경우만 값을 직접 적습니다.
    * 원시 팔레트에 없는 색: 그라데이션, 오행 바탕·글자
    * 알파가 있는 색(위 목록). 참조에는 알파를 덧붙일 수 없기 때문입니다.
  * 다른 역할을 그대로 가리키는 역할도 있습니다: `color.seal.fill` → `action.primary`, `color.status.*` → `term.*`, `color.calendar.weekday.sun`·`.sat` → `ohaeng.fire.fg`·`ohaeng.earth.fg`, `color.timeline.line` → `line`. 같은 날 일기 사이 점선 `color.timeline.entry`는 흐름 줄보다 한 단계 뚜렷한 값(라이트 `neutral.300`, 다크 `neutral.700`. 라이트는 더 진하고 다크는 더 밝음)입니다.
* **치수:** `{"value": 16, "unit": "px"}`. 단위는 px만 씁니다. 앱에서는 기기 배율과 무관한 논리 픽셀(Flutter 논리 픽셀, RN의 단위 없는 숫자)로 그대로 씁니다.
* **움직임 시간 (`duration`):** `{"value": 320, "unit": "ms"}`.
* **움직임 곡선 (`cubicBezier`):** `[x1, y1, x2, y2]`. CSS `cubic-bezier`와 같은 순서라 3차 베지에 곡선 함수에 그대로 넣습니다(Flutter `Cubic`, RN `Easing.bezier`).
* **그림자 (`shadow`):** `color`(알파 포함)·`offsetX`·`offsetY`·`blur`·`spread`.
* **글자:** `typography` 복합 토큰의 `fontFamily`(참조)·`fontSize`·`fontWeight`·`letterSpacing`·`lineHeight`. `lineHeight`는 글자 크기에 곱하는 배수입니다.
* **확장 (`$extensions`의 `io.github.june20516.myungli-diary` 키, DTCG 권장 역도메인 표기):**
  * `gradient.today`의 `angle`: 160(도). DTCG 규격에 각도가 없어 확장으로 적습니다.
  * `type.numeric.*`의 `fontFeatures`: `["tnum"]`(고정폭 숫자).
* **설명:** 토큰마다 쓰임새가 `$description`에 있습니다.

## 쓰는 규칙 (app)

* **앱 코드 생성과 테마 구성은 app이 합니다.** design은 이 파일까지 제공합니다.
* **시스템 글자 크기:** 기기의 글자 크기 설정을 따릅니다. 원국표처럼 칸이 고정된 곳만 상한(1.3배)을 둡니다. 상한을 두는 컴포넌트는 [컴포넌트 명세](../components/README.md)의 `a11y.textScaleMax`에 있습니다.
* **그라데이션:** `gradient.today`는 데일리 카드·온보딩·공유 이미지에만 씁니다. 공유 이미지는 라이트로 고정합니다. 단색으로 바뀌어도 깨지지 않게 씁니다.
* **캘린더 길흉 (엔진 `LuckLevel`):** 날짜 칸을 채웁니다. 점은 쓰지 않습니다.
  * 네 단계(1.4.0, 컴포넌트 명세 V84): 아주 잘 풀리는 날 `color.calendar.level.great`, 잘 풀리는 날 `color.calendar.level.good`, 조심할 날 `color.calendar.level.caution`입니다. 무난한 날은 토큰이 없고 칸을 채우지 않습니다. 옛 `color.calendar.good.bg`·`caution.bg`는 값 그대로 남아 있지만 달력 칸은 쓰지 않습니다.
  * 채운 칸은 바탕과 대비가 낮아 색만으로는 전달되지 않습니다. 스크린리더 라벨에 길흉 낱말을 넣습니다(컴포넌트 명세 `calendar.json`의 day-cell).
* **날의 성격 배지 (엔진 `DayKind`):** 아래 토큰을 씁니다. `badge.ordinary`는 바탕 없이 테두리만 씁니다.

  | 엔진 값 | 토큰 |
  | --- | --- |
  | `YONGSIN_DAY` | `color.badge.good.*` |
  | `GWIIN_DAY` | `color.badge.gwiin.*` |
  | `GISIN_DAY` | `color.badge.gisin.*` |
  | `ORDINARY_DAY` | `color.badge.ordinary.*` |

* **오행 견본:** `color.ohaeng.*.swatch`에는 항상 `color.swatch.border` 테두리를 둡니다. 금 견본은 흰색, 수 견본은 먹색입니다(1.5.0).
* **오행 칸 (1.5.0, V98):** 금은 모드와 관계없이 가장 밝은 칸, 수는 가장 어두운 칸입니다. 수는 진한 바탕에 밝은 글자(반전)입니다. 금과 수 칸에는 늘 `color.ohaeng.metal.border`·`water.border` 1px 안쪽 테두리를 그립니다. 칸이 화면 바탕과 가까운 모드(라이트 금, 다크 수)에서만 보이고, 그 밖에는 칸 바탕을 가리키는 별칭이라 보이지 않습니다.
* **간지 태그 한자색 (1.5.0, V98):** `color.ohaeng.*.glyph`는 `hanja-tag` `ganji`의 흰 원(`bg.sheet`) 안 한자색입니다. 오행 글자가 `bg.sheet`에서 읽히면 글자색(`fg`), 아니면 알약 바탕색(`bg`)을 가리키는 별칭입니다(라이트 수, 다크 금이 `bg`).

## 버전

| 바뀌는 것 | 올리는 버전 |
| --- | --- |
| 토큰 이름이 바뀌거나 빠짐 | 주 버전 |
| 토큰 추가 | 부 버전 |
| 값만 바뀜 | 수 버전 |

| 버전 | 날짜 | 내용 |
| --- | --- | --- |
| 1.0.0 | 2026-10-11 | 마일스톤 V1 freeze |
| 1.1.0 | 2026-10-11 | 추가: `motion.duration.*`(short·fade·medium·select·long·stamp·breathe·toast-hold)·`motion.easing.*`·`shadow.raised`, V2 역할 색(토스트·비활성·덮개·탭 바·도장·도장 위 글자·상태 꼬리표·태그·요일·skeleton·흐름 줄), 글자 스타일 `type.body.ui`·`type.caption.lg` (마일스톤 V2) |
| 1.2.0 | 2026-10-22 | 추가: `color.timeline.entry`(같은 날 일기 사이 점선, 결정 V42, #410) |
| 1.3.0 | 2026-11-05 | 추가: `border.width.hairline`(목록 구분선 0.5px, V58), `size.icon.16`·`20`·`24`·`28`(아이콘 크기 단계, V57), `motion.duration.page`·`motion.easing.page`·`motion.offset.page`(화면 이동 `page.push`, V67) (DS1, #801) |
| 1.4.0 | 2026-11-05 | 추가(색 두 파일만): `color.calendar.level.great`·`good`·`caution`(달력 4단계, 라이트는 아주 잘 풀리는 날과 잘 풀리는 날 모두 맑은 coral이고 아주 잘 풀리는 날이 더 진함(관문 답 2026-11-07, #801), 다크는 명도 같고 채도로 구분, 조심할 날은 회색으로 명도를 낮춤), `color.fill.soft`(흰 표면 위 옅은 채움, 확인 창 취소 등. V65 버그), `color.verdict.track`(길흉판정 위치 막대 그라데이션, 조심할 날에서 아주 잘 풀리는 날로). `color.highlight.bg`(현재 강조 바탕, 라이트 `neutral.50` 다크 `neutral.950`, 회색이라 sage 꼬리표와 용어 칩이 묻히지 않음. 카드 위에서만, 관문 Q4 ③ 2026-11-07, V93). 기존 `color.calendar.good.bg`·`caution.bg`는 그대로 (DS1, #801) |
| 1.5.0 | 2026-11-09 | 값 바뀜: 금 `color.ohaeng.metal.swatch`·`bg`·`fg`(흰색, 회색 글자), 수 `color.ohaeng.water.swatch`·`bg`·`fg`(먹색, 반전 칸: 진한 바탕에 밝은 글자). 다크도 금은 가장 밝은 칸, 수는 가장 어두운 칸(관문 Q1 ① 먹남, Q2 A). 추가(색 두 파일만): `color.ohaeng.metal.border`·`water.border`(칸 1px 안쪽 테두리), `color.ohaeng.<오행>.glyph` 다섯(간지 태그 흰 원 안 한자색, V78 규칙). 목, 화, 토와 요일 머리(일, 토)는 그대로 (D114, #892, V98) |
| 1.6.0 | 2026-11-10 | 추가(색 두 파일만): `color.invite.fg`(권유 글자, 라이트 `{color.sage.600}`, 다크 `{color.sage.400}`). 일기 쓰기에서 질문을 뗀 자리의 "무엇을 쓸지 고민인가요?"와 말풍선 아이콘(#929, D116, 결정 V102). 종이(`bg.sheet`) 위 글자 대비 4.5 이상인 가장 옅은 sage(라이트 4.53:1, 다크 6.28:1). 추가만이라 부 버전 |
| 1.7.0 | 2026-11-10 | 추가(색 두 파일만): `gradient.unlocked`(열린 근거 표시, 90°, 라이트 `sage.700` #47634c → 금빛 #8b640f → `coral.600` #a75c53, 다크 `sage.400` #96b49b → 금빛 #e1b66c → `coral.400` #d79990, #950, D118, 결정 V111). 반짝임 띠, 동작 줄이기 때 구역 제목 글자와 왼쪽 선, 열린 날 근거 아이콘, 열림 꼬리표 테두리에 씁니다. 구역 제목 글자로도 쓰여 멈춤 색마다 `bg.base`, `bg.sheet` 위 글자 대비 4.5:1 이상(시안 가안 금빛과 산호는 3.0~3.4:1이라 명도를 낮춤). 기존 토큰은 그대로 |
| 1.9.0 | 2026-11-12 | 값 변경(글자 두 파일만): Pretendard JP가 든 글꼴 묶음(ko `font.family.hanja`, ja `sentence`, `ui`, `hanja`)마다 Pretendard JP 바로 뒤에 `Myungli Hanja Supplement`를 더함. Pretendard JP에 없는 한자(지금 괴강 魁罡의 罡 하나)만 Noto Sans JP에서 떼어 낸 부분 글꼴이고, 파일은 `fonts/hanja-supplement/`(굵기 넷, OFL), 만드는 도구와 덮임 검사는 `tools/hanja_supplement.py`입니다(#1029, 결정 V121). 기존 토큰은 그대로 |
| 1.8.0 | 2026-11-11 | 추가(색 두 파일만): `color.time.day`(라이트 #b8811a, 다크 #dea645 토 견본 노랑), `color.time.night`(라이트 #355a8f, 다크 #8fa9d1). 집중 시간 낮, 밤 칩 앞 채운 해와 달 아이콘(#1003, D122, 결정 V115). 토 견본 노랑은 흰 칩 위 2.2:1, 수 견본 먹남은 다크 칩 위 1.2:1이라 모드별 값을 둡니다. 칩 바탕(`bg.sheet`) 위 비텍스트 대비 3:1 이상(라이트 3.39, 6.98, 다크 6.51, 5.91), `palette.py --check`의 아이콘 기준. 기존 토큰은 그대로 |
| 1.10.0 | 2026-11-13 | 추가(primitive만): `motion.duration.glint` 2600ms. 열린 근거 반짝임 `unlock.glint`의 지나감 시간을 `breathe`(1800, 뼈 숨쉬기)에서 떼어 전용으로 둠(#1141, 결정 V131). 추가만이라 부 버전 |
| 1.11.0 | 2026-11-23 | 길(좋은 기운)에서 붉은 계열을 빼고 금빛으로, 유료 열림은 자색으로(#1294, D142, 결정 V136). **추가**(primitive): 원시 팔레트 `color.gold.50`~`900`(hue 75, 최대 채도 0.11). **값 바뀜**(색 두 파일): `color.badge.good.bg`, `color.badge.gwiin.bg`·`fg`, `color.tag.good.bg`·`fg`, `color.calendar.good.bg`가 같은 단계의 `color.coral.*`에서 `color.gold.*`로, `color.calendar.level.great`·`good`이 금빛(라이트 #ffe6c5, #fff0dc, 다크 #4d3201, #413626, 맑은 두 단계 규칙 그대로), 그 끝 색을 쓰는 `color.verdict.track`, `gradient.unlocked` 가운데 색이 금빛에서 자색(라이트 #7a5b9c, 다크 #cdadf4, 명도와 채도 그대로)과 설명. sage와 짝인 `gradient.today`, 열림 그라데이션 양 끝, `color.coral.*`는 그대로. 이름은 그대로이고 추가가 있어 부 버전 |
| 1.12.0 | 2026-12-10 | 추가(primitive만): `motion.duration.open` 700ms. 스플래시 열림 애니메이션의 표지 넘김 전용(`visual-identity.md` "열림 애니메이션", AQ4 #1690, D157 ⑦ 개정, 결정 V151). 추가만이라 부 버전 |

주 버전 변경은 `docs/workflow.md` §5.1을 따릅니다. 순서는 `kind:notice` Issue로 공지 → 버전 올림 → app 대응 보고 뒤 이전 이름 제거입니다.

## 다시 만들기 (design)

```
python3 docs/identity/design/tools/tokens.py     # 저장소 루트에서
```

* 색은 `tools/palette.py`, 타이포·간격·반경은 `tools/tokens.py`의 상수를 고칩니다.
* `tools/test_tokens.py`가 확인하는 것:
  * 커밋된 파일이 생성기 출력과 바이트 단위로 같은지, 두 번 만들어도 같은지
  * 테마 조합 4가지(라이트·다크 × ko·ja) 각각이 DTCG 형식에 맞는지(`tools/dtcg.py`)
    * 타입, 값 형식, 깨진 참조, 참조 대상 타입
    * 파일 간 이름 중복, 토큰이면서 그룹인 이름
  * 짝 파일의 토큰 이름이 같은지
  * 참조를 푼 색 역할 값이 `palette.py`와 같은지
  * 알파 색, 오행, 그라데이션, 간격·반경, 글자 스타일 값이 spec과 같은지
* 글자 조합 대비는 `python3 docs/identity/design/tools/palette.py --check`로 확인합니다.
