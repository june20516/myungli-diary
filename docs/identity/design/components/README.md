# 명리일기 컴포넌트 명세

컴포넌트 계약 9.2.1 · 토큰 계약 1.12.0 이상을 기대합니다.

* 제공: design / 사용: app (계약 목록 `docs/contracts/README.md`)
* 근거: [V2 spec](../specs/2026-10-11-components-design.md), [근거 잠금·글자 수 spec](../specs/2026-10-11-depth-lock-lengths-design.md), [문장 조각·잠금 슬롯 spec](../specs/2026-10-13-term-segments-lock-slots-design.md), [구현 대응·글자 수 spec](../specs/2026-10-15-spec-followups-design.md), [로그인 수단·계정 합치기 spec](../specs/2026-10-22-login-methods-account-merge-design.md), [같은 날 여러 편 spec](../specs/2026-10-22-diary-row-multi-design.md), [계정 합치기·구매 내역 spec](../specs/2026-10-23-account-merge-purchase-design.md), [DS1 규칙 spec](../specs/2026-11-05-ds1-rules-design.md), [DS1 화면 spec](../specs/2026-11-05-ds1-screens-design.md), 결정 V13~V95([`../decisions.md`](../decisions.md)), 화면 목록 IA 계약 v5([`docs/ia/screens.json`](../../../ia/screens.json)), 토큰 [`../tokens/`](../tokens/README.md)
* 명세는 특정 위젯 라이브러리에 묶이지 않습니다. Material 대응은 각 `.md`에 참고 힌트로만 적습니다.
* 고칠 일은 GitHub Issue(`to:design`)로 보냅니다.

## 읽는 법

* **JSON은 사실, Markdown은 설명입니다.** JSON에는 변형·구성 요소별 토큰·크기·상태별 차이·쓰는 요소와 패턴·햅틱·접근성만 있습니다. 이유·배치·쓰는 화면·시안은 같은 이름의 `.md`에 있습니다.
* **토큰 참조:** `"{color.action.primary}"`처럼 중괄호로 토큰 이름을 가리킵니다(DTCG 참조 표기). 모든 참조는 테마 조합 4가지(라이트·다크 × ko·ja) 모두에서 풀립니다.
* **직접 값:** 그 컴포넌트에서만 쓰는 치수는 `{"value": 52, "unit": "px"}`, 시간·곡선은 깊이와 관계없이 모두 `motion.*` 토큰을 가리킵니다(검사기가 확인). 줄 사이 어긋남(`stagger`)처럼 시간 길이가 아닌 간격만 `{"value": 150, "unit": "ms"}`로 적습니다.
* **`uses`:** 쓰는 요소(`elements.json`)와 상호작용 패턴(`interaction.json`)의 id 목록입니다.
* **`pattern`:** 상태가 바뀔 때 쓰는 상호작용 패턴 id입니다.
* **`states`:** 기본 모습(`parts`)에서 달라지는 것만 적습니다. IA 화면 상태와 같은 상태는 IA id 그대로(`time-unknown`, `out-of-range`), 그 밖의 상태는 camelCase(`selectedOnDiary`)로 적습니다.
* **`component` / `element`:** 구성 요소가 다른 컴포넌트·요소를 그대로 쓴다는 뜻입니다.

컴포넌트 하나의 필드:

| 필드 | 뜻 |
| --- | --- |
| `id` | IA `components`의 id |
| `summary` | 한 줄 설명 |
| `uses` | 쓰는 요소·패턴 |
| `variants` | 변형 목록(`id`, `when`, 달라지는 `parts`). 변형의 `parts`는 최상위 `parts`의 같은 이름을 덮어쓰고, 최상위에 있지만 그 변형에서 그리지 않는 부품은 `visible: false`로 적습니다 |
| `parts` | 구성 요소별 토큰과 크기 |
| `states` | 상태별 차이(`pattern`, `parts`, `note`) |
| `motion` | 여러 단계로 이어지는 움직임(예: 일기 저장 순서) |
| `haptic` | 햅틱 순간과 세기 |
| `a11y` | 역할, 라벨 규칙, 최소 터치 크기 |
| `rules` | 짧은 규칙 문장 |

## 파일

| 파일 | 담는 것 |
| --- | --- |
| `interaction.json` | 공통 상호작용 패턴 13개, 햅틱, 동작 줄이기·투명도 줄이기·저사양 대체 규칙 |
| `elements.json` | 반복 요소 19개(낙관 도장, 오행 칸, 길흉 톤, 꼬리표, 밑줄, 경고 표시, 잠긴 구역, 목록 구분선, 두 버튼, 간지 칩, 키보드 내리기 등) |
| `frame.json` | tab-bar, app-bar, sheet, ad-banner, section-header, explain-sheet, scroll-hint |
| `feedback.json` | dialog, toast, notice-banner, skeleton, empty-state, error-state + 화면 상태 대응표 `stateMap` |
| `input.json` | input-step, text-field, date-picker, time-picker, segmented, city-search, check-row, account-choice |
| `action.json` | primary-button, social-login-button, share-button, settings-row, offer-card, purchase-row |
| `sentence.json` | sentence-block, term-token, depth-link, reaction-button, hanja-tag |
| `today.json` | date-header, day-character, lucky-card, tag-sentence-list, guide-question-card, share-image |
| `calendar.json` | calendar-month, day-cell, event-row, fortune-verdict, score-row |
| `diary.json` | diary-row, diary-editor, date-block, draft-indicator, diary-summary |
| `saju.json` | saju-pillars, ohaeng-bar, manse-table, daeun-table, luck-pillar, birth-info-row, band-table, stage-strip |

IA v5 컴포넌트 56개 가운데 명세를 쓴 56개가 묶음 파일 전체에서 정확히 한 번씩 나옵니다(광고 배너 `ad-banner`는 frame, 광고 제거권 `offer-card`는 action). 묶음마다 줄여 온 대기 목록 `IA_PENDING_COMPONENTS`는 DS1 2단계 묶음 E로 비었습니다. 쓰지 않기로 한 `score-scale`(관문 답 2026-11-07, 색 규칙 시트에 척도 그림 없음)과 `tag-chip`(일기 태그는 `hanja-tag`, V81)은 IA에서 빠졌고(D113), 명세 없는 IA 컴포넌트를 담던 `IA_REMOVAL_REQUESTED`도 비었습니다(V96).

## 공통 규칙

* **명세에 적지 않은 효과는 쓰지 않습니다.** 위젯 라이브러리의 기본 물결 효과, 그림자, 표면 색조, 상태 겹침 색을 끄고 명세 값을 입힙니다.
* 스피너는 쓰지 않습니다. 불러오는 중은 skeleton, 버튼 처리 중만 점 숨쉬기입니다.
* 문장·UI 문구는 모두 자리 채우기입니다. 문구는 writing(UI 슬롯)과 server(콘텐츠)가 정하고, 명세는 자리·글자 스타일·줄바꿈·자르기 규칙만 정합니다. `.md`에 나오는 문구는 예시입니다.
* 생김새는 두 플랫폼에서 하나입니다. 뒤로 가기 제스처, 시스템 공유, 스크롤 튕김, 키보드는 플랫폼 방식을 따릅니다.
* 기기의 글자 크기 설정을 따릅니다. 칸이 고정된 표(원국표·만세력·대운, 달력 칸)와 시간 시트 24시간 띠(`lucky-card` `timeBand`, V126)만 1.3배 상한을 둡니다(`a11y.textScaleMax`).
* **고정 높이는 최소 높이(결정 V30):** 명세의 고정 높이(`height`)는 기본 글자 크기에서의 높이입니다. 기기 글자가 커지면 글자가 잘리지 않게 늘어나는 최소 높이로 구현합니다. 대상은 `primary-button`, `text-field`, `segmented`, `social-login-button`, `lucky-card` 칩, `day-character` 배지 등 글자를 담은 칸 전부입니다. 칸이 고정된 표와 달력은 글자 크기에 상한(`a11y.textScaleMax`)을 두고, 칸은 그 상한 글자가 들어가는 데까지만 늘어납니다. 상한 위 설정에서는 더 늘지 않습니다(결정 V36).
* 길흉은 색만으로 전하지 않습니다. 스크린리더 라벨에 길흉 낱말을 넣습니다.
* **모양 규칙(결정 V26):** 누르면 무언가를 실행하는 동작(버튼: 저장·로그인·공유·광고 보고 열기 등)은 둥근 사각(`radius.md`), 값·상태를 보여 주거나 고르는 것(배지·칩·꼬리표·segmented·toast)은 알약(`radius.full`)입니다. 가르는 기준은 "누른 결과가 무언가를 실행하는가, 그 값을 더 보여 주는가"입니다. 행운 칩·한자 태그는 눌러도 그 값의 설명이나 모음을 보여 줄 뿐이라 값 표시, 곧 알약입니다. 이 기준에 예외는 없습니다.
* **화면 좌우 여백(결정 V26, V56):** 페이지 화면의 좌우 여백은 `space.20`입니다. 긴 문장을 읽는 화면이 중심이라 레퍼런스의 16보다 넉넉하게 둡니다. app-bar만 아이콘 터치 영역 때문에 `space.16`입니다. 시트 안쪽은 `space.24`입니다(V64).
* **간격 쓰임표(결정 V56):** 간격은 아래 토큰 단계만 쓰고 직접 쓴 px 간격은 0 말고 없습니다(`tools/rules_audit.py`, 테스트 `test_no_raw_spacing_values`). `space.20`은 표의 자리에서만 씁니다(테스트 `test_space_20_only_where_usage_table_allows`). 묶음 안 간격은 묶음 사이 간격보다 두 단계 이상 작게 둡니다. 위아래 여백은 같게 두고, 다르게 둘 때는 그 부품에 `note`로 이유를 적습니다.

  | 토큰 | 쓰는 곳 |
  | --- | --- |
  | `space.2` | 한 덩어리 안 두 줄 사이(표 칸 두 줄 묶음, 섹션 제목과 설명), 글자와 붙은 꺾쇠 |
  | `space.4` | 칩, 배지 안 아이콘과 글자 사이, 표 칸 안 줄 사이 |
  | `space.8` | 같은 묶음 안 요소 사이(칩 줄, 두 버튼, 제목과 본문), 이름과 값 사이, 제목 줄의 아이콘과 글자 사이 |
  | `space.12` | 섹션 제목과 내용 사이, 칩과 배지 좌우 안쪽, 목록 줄 앞 아이콘과 글자 사이, 같은 섹션 안 카드 사이 |
  | `space.16` | 카드와 목록 줄의 안쪽 |
  | `space.20` | 화면 좌우 여백, 버튼 좌우 안쪽, 큰 카드(질문 카드, 상품 카드) 안쪽 |
  | `space.24` | 시트 좌우와 아래, 확인 창 안쪽(사방), 본문과 아래 버튼 사이, 목록 묶음 카드 사이, 시트 안 구역 사이 |
  | `space.32` | 섹션 사이 |
  | `space.48` | 화면 맨 아래 스크롤 여유, 빈 화면 위아래 |
* **자세히 보기 표시(결정 V73):** 무언가를 더 보여 주는 표시는 넷뿐이고 뜻이 하나씩입니다. 용어 칩(`term-token`, `hanja-tag`) = 뜻 시트, 근거 아이콘 하나(`book-open-text`, `depth-link`) = 근거 시트, 오른쪽 꺾쇠(`caret-right`) = 화면 이동, 자물쇠 + "열기" = 잠긴 것 열기. 그 밖의 표시(밑줄 링크, ⓘ `info` 아이콘, "더 보기" 글자 버튼)는 쓰지 않습니다. 테스트 `test_detail_affordances_are_four`가 확인합니다.
* **잠김 표시(결정 V73):** 잠긴 것을 여는 입구는 어디서나 자물쇠(`lock-simple` Regular, 옆 글자 단계) + "열기" 글자이고 꺾쇠를 쓰지 않습니다(요소 `lock.veil` `open`). `sentence-block` `locked`의 열기, 근거 시트 잠금 안내, 원국 개인 해석("내 사주에서는")이 같습니다. 잠금 안내의 `pass`(광고 제거 화면으로 이동)는 화면 이동이라 꺾쇠, 광고 보고 열기는 `primary-button`입니다.
* **흰 표면 위 채움(결정 V74):** `bg.sheet` 표면(카드, 시트, 확인 창) 위의 옅은 바탕은 `fill.soft`입니다. 반투명 `chip.bg`는 흰 표면 위에서 보이지 않아 명세 어디에도 쓰지 않습니다.
* **아이콘(결정 V57):** 크기는 `size.icon.*` 네 단계이거나 옆 글자를 따르는 `adjacent-text`입니다. 규칙은 `elements.md` "아이콘"입니다.

## 버전

| 바뀌는 것 | 올리는 버전 |
| --- | --- |
| 컴포넌트·변형·상태·구성 요소 이름이 바뀌거나 빠짐 | 주 버전 |
| 컴포넌트·변형·상태·구성 요소 추가 | 부 버전 |
| 값만 바뀜 | 수 버전 |

토큰 계약과 따로 셉니다. 주 버전 변경은 `docs/workflow.md` §5.1을 따릅니다.

| 버전 | 날짜 | 내용 |
| --- | --- | --- |
| 1.0.0 | 2026-10-11 | 마일스톤 V2: IA 컴포넌트 41개, 패턴 12개, 요소 15개 |
| 2.0.0 | 2026-10-11 | 근거 깊이 잠금(D60): 풀이 시트의 '내 사주에서는' 상자와 `term-token` `locked` 빠짐, 근거 시트 구성 `depth-link.evidenceSheet`와 잠김 상태 4개, `sentence-block` `locked`, 요소 `lock.veil`. `share-button` `pill` → `soft`(둥근 사각). 모양 규칙·화면 여백 |
| 2.1.0 | 2026-10-13 | 문장 조각(`segments`)의 용어 표시: 칩은 `term-token`이 있는 화면에서만(V28). 근거 잠금 ui 슬롯: `sentence-block` 열기, 근거 시트 구역 제목·해제 실패 toast·접근성 문구 |
| 2.2.0 | 2026-10-13 | `sentence-block` 잠김 라벨의 구역 이름 슬롯 `a11y.lockedNameSlot`(`saju-chart.yongsin.title`, #81) |
| 2.3.0 | 2026-10-15 | 구현 대응(#118·#142·#154)·IA v3(#159). 글자 링크 화살표는 아이콘 `caret-right`로 컴포넌트가 그림(V29), `depth-link` `navigate`(V32), `dialog` `notice`, `segmented` `none`, `date-picker` 윤달 대체(V31), `social-login-button` `disabled`·Apple 글자, `tab-bar` 아이콘, `app-bar` 뒤로 숨김, `input-step` 아래 버튼 생략, `lucky-card` 시간 형식, 근거 시트 빈 구역 생략, 고정 높이는 최소 높이(V30), 요소 값(`icon.set.flutter`, `mark.caution.size`, `lock.veil.lines`) |
| 2.4.0 | 2026-10-16 | app 질문(#195·#211): `city-search` `saving`(고른 줄 끝 점 숨쉬기, V34)·지역 구분자 `region.join`, `input-step` `preface` 간격, `skeleton` 글줄 `type`, 안내 글 본문 레이아웃(`frame.md`) |
| 2.5.0 | 2026-10-16 | 오늘 화면 대표 태그(#239, D76): `lucky-card` 변형 `tag`(글자 굵기 600 + 앞 아이콘 `tag` 본문색, 길흉 색 없음, V35), 칩 줄 맨 앞 순서, 칩 줄 줄 수 제한 없음 |
| 2.6.0 | 2026-10-20 | app 계획 4 확인(#218): `date-picker` `solar`, `text-field` `multiline`, `event-row` 길이 없는 일정 규칙·두 줄 배치(`twoLines`·`timeColumn.overflow`)·`add`·`failed`·'외 N개' 라벨, `day-cell` 윤달 초하루 표지(V38)·윤달 라벨·높이 규칙(V36), 그날 시트 일기 입구(V37, `depth-link` `navigate` `daySheetSlot`), `dialog` `destructive`에 일정 삭제, 근거 여럿 쌓기(`repeat`)·한자 글꼴(`explainSheet.hanja`, 원전 `fontFallback`). 추가와 문구 |
| 2.6.1 | 2026-10-20 | 규칙 정합성 점검(#284, D78): `lucky-card` 칩 최대 개수는 칩 줄 전체 6개(태그 2 + 행운 4), MD "쓰는 화면"을 IA에 맞춤. 문구만 |
| 2.7.0 | 2026-10-22 | D82·D83(#389): `social-login-button` `line`·`google` 변형과 언어별 순서(`parts.stack.order`)·`connected`(V39), `account-choice` 새 컴포넌트와 `account-merge` 배치(V40), 두 버튼 `dialog` 첫 초점 삭제(V41, #354 ②), `day-cell` 윤달 표지 슬롯(#260), `diary-row` 쓰는 화면에 today·day-sheet(D83). 추가와 값 변경 |
| 2.8.0 | 2026-10-22 | D83(#410): `diary-row` 변형 `day`(같은 날 묶음 카드)·`entries`(오늘·그날 시트)와 `entry` 줄·점선(V42), `guide-question-card` 상태 `full`과 `date-picker` `calendar` 상한 규칙(V43), 토큰 1.2.0 이상 기대(`color.timeline.entry`), writing 키 이름 채움(`loginMethodsRowConnected`·`accountChoiceProviderSeparator`, #441), 그날 시트 일기 입구를 머리(`entries.head`) + 줄로 바꾸고 `depth-link` `navigate`의 `label.daySheetSlot` 삭제(V37 개정). 추가와 값 변경 |
| 3.0.0 | 2026-10-23 | D85·D88(#480·#483·#494): `account-choice` 쓰임 바뀜(프로필 고르기, 부품 `facts`·`diaryCount`·`providers` 삭제, `other` 추가), `account-merge` 두 단계와 `login-methods` 합치기 입구(V44), `offer-card` `restore` → `history`, `purchase-row` 새 컴포넌트(V45), #475 값(카카오 배지 `#191919`, LINE 글자 198px, `entry` 꺾쇠 앞 `space.8`, 시각 24시간제 `HH:mm`, V46). 부품 삭제라 major |
| 3.1.0 | 2026-10-27 | W44·#564: `purchase-row` `meta`는 구매일 줄과 사용 기간 줄 두 줄(사이 `space.2`)이고 구분자 `join`(`purchaseMetaSeparator`)을 지움(V47). #548: `offer-card` `buy`·`period`에 IA 슬롯 `ad-free.buy.cta`·`ad-free.offer.period`. 하위 필드 삭제와 슬롯 추가(app은 #569로 이미 구분자를 지움) |
| 3.2.0 | 2026-10-28 | #353: `daeun-table` 대운 기둥 천간·지지 십성과 12운성, 세운 천간 십성 `term-token` `label`, 라벨 두 줄 줄바꿈과 높이 맞춤, `manse-table` 지장간 십성 두 줄 묶음과 12운성·신살 값 칸(V49). #354: `notice-banner` `error`(`cloud-warning`, 버튼 없음), `stateMap.error`에 `notice-banner`, `settings-row` `groupNote`(V50), toast는 아래 고정 버튼 위(V51). #587: `account-choice` 사주 줄 윤달 자리(V48). 추가와 값 변경 |
| 3.3.0 | 2026-11-03 | #546: `lucky-card` `time`은 구간마다 칩 하나(`repeat`, 최대 2), 언어별 범위 표기 `format`, `join` 삭제, 칩 줄 최대 7, 공유 이미지는 첫 구간(V52). #710: `manse-table` 행 머리 두 줄 규칙과 슬롯, `daeun-table` 꼬리표 폭과 슬롯, `tag.me` 최대 폭, `saju-pillars` 열 머리 슬롯(V53), `settings-row` 값 앞 `space.8`, 근거 시트 `personalEmpty`(V54). 하위 필드 삭제와 추가 |
| 3.4.0 | 2026-11-04 | D102 문의 화면(#758·#763): `text-field`에 칸 위 이름 `label`과 칸 오류 줄 `errorLine`(선택 부품), 메일 주소 변형 `email`, `multiline`의 `minLines`와 안내 두 줄, `contact` 화면 배치(V55). 쓰는 화면에 contact. 추가만 |
| 4.0.0 | 2026-11-05 | DS1 1단계(#801, D107): 검수 F-001~F-012를 규칙으로. **지움**: 요소 `link.inline-nowrap`, `icon.custom`·`icon.sizes`, `mark.caution` 0.707배 크기, `depth-link` 근거 변형의 글자 `label`·`chevron`(바탕 부품에서 `navigate`로), `settings-row` `destructive`의 `mark.caution`, `diary-row` `entry.divider` 키 `dash`·`gap`(→ `dashLength`·`dashGap`), `lucky-card` 칩 아래 설명 상자. **더함**: 요소 `list.divider`·`section.header`·`button.pair`·`explain.sheet`, 패턴 `page.push`, `settings-row` `leading`·`select`, `sheet` `handleArea`·`title`·`dragDismiss`, `text-field` `keyboardDismiss`, 내용 컴포넌트 17개의 `loading.skeleton`. **바뀜**: 간격 토큰만(직접 쓴 px 28곳, V56), 아이콘 크기 `size.icon.*`·`adjacent-text`(V57), 구분선 0.5px(V58), `quiet` 52(V60), `press.ink` 반지름과 범위(V61), 근거 진입점 아이콘(V63), 시트 안쪽 24(V64), 확인 창 사방 24와 같은 폭 두 버튼(V65), `navigate` 전환 `page.push`(V67). 토큰 1.3.0 이상 기대 |
| 5.0.0 | 2026-11-07 | DS1 2단계 화면 결정 시안(#801, D105, D107, D108, IA v5, 결정 V69~V95). **지움**: 요소 `section.header`, `explain.sheet`(같은 이름의 컴포넌트 `section-header`, `explain-sheet`로 옮김, V69, V71), `ohaeng.cell` 크기 `mini`(쓰는 곳 없음, V89), `lock.veil.lines.default`(구역별 줄 수로, V80, V92), `lucky-card` 변형 `tag`(대표 태그는 `hanja-tag`, V78)와 `explain.element`(→ `component: explain-sheet`), `term-token` `explainSheet.element`·`explainSheet.container`(→ `component: explain-sheet`, half는 explain-sheet가 줌), `lucky-card`·`term-token` `uses`의 `explain.sheet`, `sentence-block` `segments.term.screens`의 `day-sheet`(IA v5에서 그날 시트 이유 줄이 빠짐, #815), `sentence-block` `locked` `open.chevron`(꺾쇠 대신 자물쇠 `lock.veil` `open`, V73), `diary-row` `badge`(→ 날의 성격 `dayKind` `hanja-tag`, V81), 그 뼈 `badge`와 `day` `group.order`의 `badge`, `entries.head`의 슬롯과 글자 값(그날 시트 일기 머리는 `section-header`, V85), `event-row` `list`의 `add.when`·`empty.action`·`failed.add`(일정 추가는 섹션 머리 +, V85), `calendar-month` `legend.optional`(범례 늘 보임, V84), `manse-table` `rowHeader`·`row`·`grid`·`top`·`hiddenStems`·`twelveStages`·`shinsal`·`value`, `states.time-unknown.parts.grid`, `manse-table` `a11y.cellLabel`·`a11y.rowHeaderAnnounced`, `uses`의 `ohaeng.cell`·`term`(→ `band-table`, V89), `daeun-table` `daeun.*`·`seun.grid`·`seun.cells`·`seun.stemTenGod`·`seun.year`·`currentLabel`의 값·`states.current`·`thisYear`, `daeun-table` `a11y.cellLabel`, `uses`의 `ohaeng.cell`(→ `luck-pillar` `column`과 `scroll-hint`, V90), IA 컴포넌트 `score-scale`은 명세를 쓰지 않고 IA에 제거 요청(`IA_REMOVAL_REQUESTED`, V87). **이름 바뀜**: `lucky-card` `states.open.parts.chip`의 `innerBorder` → `border`(V75), `currentLabel`은 `luck-pillar` `currentTag` 참조로(V90). **더함**: 컴포넌트 14개(`section-header`, `explain-sheet`, `scroll-hint`, `hanja-tag`, `date-header`, `tag-sentence-list`, `fortune-verdict`, `score-row`, `date-block`, `diary-summary`, `luck-pillar`, `birth-info-row`, `band-table`, `stage-strip`), 요소 `stem.chip`(V72), `keyboard.dismiss`(text-field와 diary-editor에 겹친 값을 뺌, V68, V83), `ohaeng.cell` `small`(V77), `app-bar` `edit`·`textAction`(최대 폭 88, V82, V94), `draft-indicator` 가운데 자리, `primary-button` `leadingIcon`·`floating`, `diary-editor` 인용 질문과 바꾸기, `calendar-month` `legend`·`ruleEntry`, `day-cell` 네 단계, `diary-row` `dayKind`, `explain-sheet` `diaryLink`. **바뀜**: `manse-table` `states.loading.skeleton`은 옛 표 칸 뼈(`cells`) 대신 기준 줄 한 줄 뼈(`basis`) + `band-table` 뼈(`table`), `daeun-table` `states.loading.skeleton`의 `pillars`는 옛 기둥 칸 대신 `luck-pillar` 뼈(V66, V89, V90), `lock.veil.placeholder` 문자열 → 객체(`source: app`, `text`, `matchesRealLength: false`, `flow`, `style`. server 길이 힌트 대신 app 자리값, G1, V80), 스크린리더 구조 `manse-table` `a11y.role` `table` → `group`(기준 줄 + `band-table` 표), `daeun-table` `a11y.role` `table` → `list`(대운, 세운 가로 줄), `tag-chip` `a11y.role` `link` → `button`(뜻 시트, V73), 강조 바탕 `highlight.current`를 옅은 회색 `color.highlight.bg`로, `band-table` 일주 열과 `luck-pillar` 지금, 올해 칸이 이 바탕(V93), `lock.veil` G1 앞부분과 자리값(V80), 태그는 어디서나 뜻 시트(V73), `tag-sheet.diary.cta` 편수 없음(V79), 대표 태그가 없는 날 today 사주 기운 한 줄 `today.featured.empty`와 총운 헤드라인만(D112, V95), 초안 상태는 상단 바 가운데 정렬(V94), `sheet` `day-sheet`는 처음부터 `full`(V85), `text-field`·`diary-editor` `keyboardDismiss`는 요소 참조. 지운 부품과 요소를 쓰는 곳은 app이 고쳐야 해 주 버전(app 요청 Issue). 토큰 1.4.0 이상 기대 |
| 6.0.0 | 2026-11-09 | #859 drift(IA PR #856 D113, #860, #867, 결정 V96, V97). **지움**: 컴포넌트 `tag-chip`(IA에서 빠짐. 일기 쓰기와 보기의 태그는 `diary-editor` `tags`가 `hanja-tag` `default`로 그림), 검사기 제거 요청 `score-scale`(IA에서 빠져 `IA_REMOVAL_REQUESTED`가 빔). **바뀜**: `diary-editor` `tags.component` `tag-chip` → `hanja-tag`(`opens`, `appear` 더함), `explain-sheet` `diaryLink.slot` `explain-sheet.tag.diary-link`, `diary-summary` 세는 기준 `getDiaryStats`(S146, 날짜 수), 오늘과 그날 시트 일정 섹션 제목(`today.event.title`, `day-sheet.event.title`), `notice-banner` `time-unknown` 문구 키 `saju-chart.time-unknown.notice`(오늘, 나 탭, 사주 표 공통). 토큰 `color.tag.*`는 설명만 고침(토큰 1.4.0 그대로). 상한 `today.event.title`, `explain-sheet.tag.diary-link`, `tag-sheet.diary.cta`(`lengths.md`). 지운 컴포넌트가 있어 주 버전 |
| 6.1.0 | 2026-11-09 | 오행 금 흰색, 수 먹색(D114, #892, 결정 V98, 토큰 1.5.0). **더함**: 요소 `ohaeng.cell` `border`(금과 수 칸 1px 안쪽 테두리, `stem.chip`도 따름), `hanja-tag` `ganji` `pill.border`(금과 수 알약 테두리), `ohaeng-bar` `bar.segmentBorder`(막대 칸 `swatch.border`). **바뀜**: `hanja-tag` `ganji` `glyph.fg` `same-as-name` → 오행마다 `color.ohaeng.<오행>.glyph`(라이트 수, 다크 금은 알약 바탕색, V78 규칙). 구성 요소 추가라 부 버전 |
| 6.1.1 | 2026-11-09 | 앱 아이콘 새 원본(#908, 결정 V99). **바뀜**: `share-image` `logo.asset` `logo/lockup.svg` → `logo/lockup.png`(새 래스터 앱 아이콘과 워드마크 가로 조합, 높이 288px). 형식이 벡터에서 PNG로 바뀌어 app은 그림 애셋으로 그립니다(#909). 이름과 구성 요소는 그대로라 수 버전. drift #941(PR #938 IA 보충): `diary-edit` 화면 배치에 슬롯 `diary-edit.guide.remove`, `diary-edit.guide.attach` 이름만 적음(모양은 #929) |
| 6.2.0 | 2026-11-10 | 검수 회차2 묶음(#920, #917, #929, #934, #900, #923, #918, #932, 결정 V100~V109, 토큰 1.6.0). **더함**: 상호작용 패턴 `tab.switch`(탭 사이 겹쳐 투명도만 200ms, `tab-bar`가 씀), `diary-editor` `edit` 질문 `remove`(바꾸기 옆 `x`)와 `detached`(권유 글자 `color.invite.fg` + 말풍선), `diary-row` 태그 `row`(한 줄 가로 밀기, `scroll-hint` 흐림만)와 `hiddenScope`(모아보기에서 숨기는 범위), `input-step` `secondaryAction`(`quiet` 두 번째 버튼)과 `bottomAction.paddingBottomFrom`, `band-table` 빈 칸 선 `box`와 `verticalAlign`, `event-row` `list` `allDay`(종일 꼬리표, IA 요청 #946)와 `memo`, `fortune-verdict` `toggle`과 `collapsed`, `expanded` 상태(카드 전체 누름), `date-header` `day-sheet` `trailing`(날의 성격 오른쪽), `sheet` 내용 세로 스크롤 규칙. **바뀜**: `diary-row` `tag.count` 1 → `"all"`(숫자에서 문자열, 그날 사주 기운 태그 모두, D115), `hiddenIn` `tag-diary`의 뜻이 모든 태그에서 모아 본 그 태그만으로, 질문 세로선 `term.bg` → `action.primary`, `error-state` `generic`과 `notice-banner` `error` 아이콘 `cloud-warning` → `warning-circle`, `sheet` 바깥 누르기 모두 닫기 → 한 단계(V17 개정), `event-row` `list` 시각 `text.secondary` → `text.primary` 700, `fortune-verdict` 불러오는 중 내역 뼈 없앰. 지운 이름이 없어 부 버전 |
| 6.3.0 | 2026-11-10 | 시트 겹침 표시(#958, 결정 V110, V17 개정)와 열린 근거 표시(#950, D118, 결정 V111~V113, 토큰 1.7.0). **더함**: 상호작용 패턴 `unlock.glint`(열려서 보이게 된 근거와 해석 글자에 `gradient.unlocked` 띠, 1800ms, 15초마다, 동작 줄이기면 `unlock.mark`), 요소 `unlock.mark`(구역 제목 그라데이션 글자와 왼쪽 2px 세로선), `sheet.stack` `peek`(아래 시트 머리 14px 보임 규칙), `depth-link` `icon.unlocked`(열린 날 아이콘 그라데이션), `evidenceSheet.unlockTag`(제목 줄 오른쪽 열림 꼬리표, 슬롯 `evidence-sheet.unlock.until`), `evidenceSheet.source`의 `order`, `meaning`, `quote`, `cite`(원전 뜻, 원문, 출처 순), `depth-link` `unlocked` 상태의 `unlockTag`, `glint`, `reduceMotion`, `sentence-block` `unlocked` 상태(열린 용신 근거 반짝임), `a11y.unlockTagRead`. **바뀜**: `sheet.stack` `screenBelow` 크기 0.92, 밝기 0.9 → 1, 1(뒤 앱 화면 그대로), `sheetBelow` `translateY` -30px → `"peek"`(수치 객체에서 문자열로 형식이 바뀜, 생성 코드가 `translateY.value`를 읽으면 고쳐야 함), 크기 0.94 → 1, 밝기 0.95 → 0.92, `properties` `transform` → `translateY`, 원전 `repeat.each` `box` → `item`, 간격 `space.12` → `space.16`, 상자 `bg` `bg.base` → `transparent`, `padding` `space.12` → 0, `radius` `radius.md` → 0. 상호작용 패턴 `reduceMotion`에 새 값 `replace`(그리지 않고 `reduceMotionAlternative`로 대신, `unlock.glint`). `event-row` `allDay`, `fortune-verdict` `toggle` 메모 문구에서 "IA 요청 #946"을 지움(#946 반영). 지운 이름이 없어 부 버전 |
| 7.0.0 | 2026-11-11 | 행운 색 둘(#982, D119, 결정 V114)과 집중 시간 낮, 밤 칩(#1003, D122, 결정 V115~V117, 토큰 1.8.0). **지움**: `lucky-card` `time`의 `repeat`(`FocusTimeCard.picks` 최대 2, 이제 낮 1등 하나와 밤 1등 하나)와 앞 아이콘 `clock`(→ `periods`의 해와 달). **더함**: `lucky-card` `color` `pair`(색이 둘인 날 한 알약 두 칸, 이름표 없음), `time` `periods`(낮 `focus_time` 채운 해 `color.time.day`, 밤 `night_focus_time` 채운 달 `color.time.night`, 밤 칩 때 낱말 dawn/tonight 07:30에 바뀜), `screens`(time은 today만), 부품 `colorPairSheet`(행운 색 시트에 두 색, 추천이 둘이라는 한 줄, 기준 이름 없음), `timeBand`(시간 시트의 24시간 시진 12칸 띠, 고른 시진 고리, 지금 줄), `row.order`, `a11y.pairLabel`·`nightLabel`, 요소 `icon` `weights.timeOfDay` fill(Fill 예외). **바뀜**: 공유 이미지는 첫째 색과 낮 칩 하나(V116), `number`는 색 둘인 날 첫째 색 오행(D119 ③). 칩 줄은 지금처럼 이어 흐름(관문 답 5A). 지운 부품이 있어 주 버전(app 요청 Issue) |
| 7.6.0 | 2026-11-13 | 지휘 요청 #1091(D124 ⑦, 결정 V125). **바뀜**: `explain-sheet` `weighingNote` 대상이 다섯(공망, 고신, 과숙, 원진, 구교)에서 `targets` 열하나(고신, 과숙, 원진, 구교, 천라지망, 십악대패, 음착양차, 도화, 공망, 양인, 괴강)로. **더함**: `notTargets` 여덟(천을귀인, 천덕, 월덕, 금여, 암록, 삼기, 역마, 화개)과 `targetsRule`(모호한 신살은 writing 판단, #1090). app은 목록을 상수로 씀. |
| 7.7.0 | 2026-11-13 | app 요청 #1096(결정 V126)과 #1063 문구 보충. **더함**: `lucky-card` `timeBand` `a11y.textScaleMax` 1.3(머리, 칸 글자, 지금 꼬리표, 눈금)과 `ticks.overlap`(이웃 눈금이 `space.8`보다 가까우면 시작, 끝, 경계 순서로 가장 위 빈 줄, 줄 사이 `space.2`, app A143과 같음), `timeBand.order.dayStart`. **바뀜**: 밤 칩 때 낱말 전환과 띠 앞뒤 순서 기준을 "프로필 시간대 07:30"에서 "프로필 시간대의 그날 진시 시작(서울 07:30, 낮 카드 `FocusTimeCard.hours[0].start`)"으로(문구만, 동작은 #1064 기준 그대로). |
| 8.0.1 | 2026-11-16 | H1 지휘 점검(#1168, PR #1172). **바뀜(문구만)**: 요소 `seal`의 모양 기준을 "로고 낙관 경로"에서 `elements.json` `seal.path`로 적음(옛 로고 SVG는 #1103에서 지움). 값은 그대로라 수 버전 |
| 8.1.0 | 2026-11-16 | 지휘 요청 #1180(D132, 결정 V132). **더함**: `depth-link` 근거 시트 `unlockTag` `params`에 `time`(광고 한 편으로 연 끝 시각, 본 때부터 2시간). **바뀜(문구)**: 광고로 연 권한의 끝을 "자정"에서 "광고 2시간"으로(`sentence` 근거 시트 잠금 규칙, 근거 아이콘 `when`, `whenExpires`, `interaction` `unlock.glint` `stopWhen`) |
| 8.2.0 | 2026-11-17 | app 요청 #1211(결정 V134). **더함**: 한자 대체 글꼴 `fontFallback: {font.family.hanja}`를 `sentence-block` 글자(`segments`가 `sentence-block`인 자리 포함), `depth-link` 근거 시트 대상 문장, 요소 `lock.veil` `lead`에. 전에는 원전에만 있어 판정 근거와 내 사주에서는 문단의 한자가 시스템 글꼴이나 빈 네모로 나왔음 |
| 9.0.0 | 2026-11-17 | 광고 제거권 사용 중 강조와 자동 결제 없음 강조(#1266, 결정 V135). **지움**: `offer-card` 부품 `period`(caption 한 줄), `status`(`tag.status`), `remaining`. **더함**: `offer-card` `terms`(가격 아래 확인 두 줄, 기간 `ad-free.offer.period`와 자동 결제 없음 IA 밖 `ui.ad-free.renewal`, `check` 16 + `type.body.ui`), `owned`(이용 중 표시, 요소 `unlock.mark` 모양: 사용 중 글자 `gradient.unlocked`, 끝나는 날 `type.title`, 혜택 한 줄 IA 밖 `ui.ad-free.benefit`), `active` `justPurchased`(구매 직후 head에 `unlock.glint` 한 번, 반복 없음), `unlock.glint` `once`. **바뀜**: `offer-card` `active`는 가격과 확인 두 줄을 그리지 않음, `purchase-row` `status.active`는 채운 sage 알약(`action.primary`) + `seal-check` Fill(전에는 `tag.status`), `purchase-row` 구분선은 카드 좌우 안쪽 16 안에서 더 들이지 않음(`insetX` 0, 선이 글자 폭과 같음), `list.divider` `insetRule` 문구. 부품을 지워 주 버전 |
| 9.0.1 | 2026-11-23 | 길에서 붉은 계열 빼기(#1294, D142, 결정 V136, 토큰 1.11.0). **바뀜(문구만)**: 길흉 톤 좋음과 귀인을 coral에서 gold로(`elements` `tone`, `calendar` day-cell 맑은 두 단계와 겹침, `score-row` 더함 점, `today` 귀인 배지, `sentence` `emphasis`와 verdictTone, `diary` 막대, `saju` 성별 알약 설명), 반짝임 `unlock.glint` 띠를 "금빛 띠"에서 열림 그라데이션(세이지 → 자색 → 산호)으로. 이름과 구성은 그대로라 수 버전 |
| 9.1.0 | 2026-11-26 | 숫자와 app 값이 든 줄의 자리(#1362, 결정 V138). **더함**: `error-state` 부품 `traceId`(문의 번호, `type.caption.md` 가운데, 두 줄, 이름 뒤에서만 줄바꿈, 번호는 끊지 않음, 길게 눌러 복사). **바뀜(값)**: `account-choice` `saju`에 `dateFormat`(기기 locale 짧은 서식 `yMd`, 긴 서식 금지)과 `lines` 1. 부품을 더해 부 버전 |
| 9.2.0 | 2026-12-10 | AQ4 설정 알림 시트 상황별 안내(#1671, D157 ⑥, 결정 V150). **더함**: `notice-banner` 변형 `notify-denied`(`bell-slash`, `settings.notify.denied.body`), 부품 `container.bgInSheet`(`fill.soft`, 시트 안에서 바탕), `settings-row` 규칙 "알림 시트 상황별 안내"(OS 거절이면 배너와 저장 버튼 자리 설정 열기, 등록 실패면 `error` 배너와 다시 시도, 돌아와 권한이 생기면 그 자리에서 등록, 끔이면 안내 없음). **바뀜(문구)**: `notice-banner` `error`의 쓰임에 기기 등록 실패. 지운 이름이 없어 부 버전 |
| 9.2.1 | 2026-12-22 | RN 이전용 힌트(#1766, D161, 결정 V156). **더함(참고)**: `feedback`, `frame`, `input`, `sentence`의 "구현 힌트(RN)", `interaction.md` "RN 구현 메모", `elements.json` `icon.set`의 `reactNative`, `reactNativeVersion`, `reactNativeName`. 모양, 값, 이름은 바뀌지 않아 수 버전 |
| 8.0.0 | 2026-11-13 | 빌드 7 검수 묶음(#1133, #1136, #1139, #1140, #1141, 결정 V127~V131). **지움**: `depth-link` 변형 `block`(쓰는 곳이 없어짐). **더함**: `depth-link` `head-end`(시트 머리, 색 구역 머리 오른쪽 끝, 첫 줄 가운데), 요소 `open.ring`(시트를 연 칩 표시)과 `term-token` 상태 `open`, 달력 규칙 입구 `openState`, `calendar-month` `todayReselect`(달력 탭 다시 누르면 오늘). **바뀜**: 용어 풀이 시트, 행운 색(하나), 낮과 밤 시트 근거 진입점은 제목 줄 오른쪽 끝, `colorPairSheet`는 색 구역 머리 오른쪽 끝, `tag-sheet` 머리 근거 진입점은 `inline-end` → `head-end`(자리 그대로), `unlock.glint` 지나감 1800 → 2600ms(반짝임 전용 값, `breathe`와 뗌)와 간격 15000 → 10000ms, 구매 내역 빈 화면 안내 줄과 빈 상태 아래 줄은 가운데 맞춤. 지운 변형이 있어 주 버전 |
| 7.5.0 | 2026-11-13 | app 요청 #1072(결정 V124). **바뀜**: `lucky-card` `timeBand` `cells.pick`은 고리를 칸 안쪽에 그리고(`placement` `inside`, 옛 바깥 고리는 칸 사이 2px를 넘어 옆 칸을 덮음) `opened`(연 칩 시진, primary 2px, 글자 700)와 `other`(다른 칩 시진, `text.secondary` 1px)로 나눔. 옛 `pick.ring`, `pick.gap`, `pick.labelWeight`는 `opened` 아래로 옮김. **더함**: `list.divider` `inSheet`(시트 본문에 바로 놓인 목록과 구역은 들임 0), `colorPairSheet` `between.insetX`, `tag-sentence-list` `divider.insetX`. |
| 7.4.0 | 2026-11-12 | 빈 상태 둘 #1058(결정 V123). **더함**: `offer-card` 상태 `unavailable`과 부품 `unavailable`(상품 목록이 빌 때 가격, 기간 고지, 구매 버튼 자리에 안내 한 줄 `ad-free.unavailable.body`, 오류 아님, #922), `term-token` 풀이 시트 부품 `emptyNote`(뜻도 근거 출처도 없는 용어의 빈 안내, IA 밖 `ui.explain.term-empty`, #957). 글자 수 상한 두 행. |
| 7.3.0 | 2026-11-12 | app 요청 #969, #986(결정 V122). **더함**: `settings-row` 변형 `readonly`(누를 수 없는 정보 줄, 미리보기를 이미 쓴 기기의 입력 정보 목록, D117). **바뀜(문구만, app은 이미 이대로 구현)**: `tab.switch` `interrupt`(이미 보이던 화면은 지금 투명도에서 1로)와 `scope`(탭 셸 갈래가 바뀌는 이동 모두), `diary-editor` `guide.remove.visibleWhen`(새 일기 쓰기에서만), `fortune-verdict` `toggle.label.collapsed`("내역 보기", `count` 없음). 지운 이름이 없어 부 버전 |
| 7.2.0 | 2026-11-12 | #1029 ①②③, #1034 drift(IA PR #1033, D124 ①②⑤, 결정 V119, V121), #1026(D124 ⑦, 결정 V120). **더함**: `date-header` `virtue`(오늘 화면 음력, 일진 줄 끝 덕일 알약, 덕마다 하나, 누르면 `explain-sheet`, `a11y.virtueLabel`), `hanja-tag` 변형 `compact`(알약 22, 한자 원 16, `type.caption.md`), `glyphs.virtueDay`(德), `tone.toneAllowedIn`에 `date-header`, `explain-sheet` `weighingNote`(흉한 신살 뜻 아래 『三命通會』 마무리 한 줄, 체크 아이콘과 뉴트럴 상자, IA 밖 슬롯 `ui.shinsal.weighing`, #1026, V120), `band-table` 신살 칸 `column`, `order`, `overflow`(걸친 기둥마다, 천간 자리 먼저, 모두 쌓음, #1029 ②, V121), 신살 글자 孤 寡 元(#1029 ③). **바뀜**: 사주 용어 태그 한자 17자에서 21자(V70 개정), 토큰 1.9.0 이상(한자 대체 글꼴). 새 ui 슬롯 `today.date.virtue`와 `ui.shinsal.weighing` 글자 수 상한을 잼. 지운 이름이 없어 부 버전 |
| 7.1.0 | 2026-11-12 | #1020 drift(IA PR #1016, D123, 결정 V118). **더함**: `lucky-card` `explain.evidenceLink`(행운 색 하나인 날과 낮, 밤 시트 끝 근거 진입점, `depth-link` `block`), `colorPairSheet.section.evidenceLink`(색마다), `time` `periods`의 `sheetTitleSlot`(`today.lucky-time.day.title`, `night.title`), `timeBand` `heads.iconGap`, `now.tag.edge`, `ticks.align`, `ticks.dayWordGap`, `a11y.timeLabel`(시간 칩 항목 이름은 시트 제목 슬롯). **바뀜**: `timeBand` 칸 이름은 en만 지지 한자(관문 답 C). IA에 들어온 슬롯 다섯을 IA 밖 예외에서 지우고 새 ui 슬롯 열 개의 글자 수 상한을 잼. 지운 이름이 없어 부 버전 |

## 검사 (design)

```
python3 docs/identity/design/tools/components.py     # 저장소 루트에서
```

검사하는 것(`tools/test_components.py`가 커밋된 파일에 돌림):

* IA 컴포넌트 id가 정확히 한 번(빠짐·넘침·겹침). 지금 56개이고, IA 제거 요청 0개(`IA_REMOVAL_REQUESTED`에 둔 것은 "명세가 없음" 문제에서만 빠짐). 대기 목록 `IA_PENDING_COMPONENTS`는 비어 있고 새 IA 컴포넌트가 오면 다시 씀
* 구성 요소가 가리키는 `component`(IA 컴포넌트)·`element`(요소)가 있음, 변형 id 겹침 없음, 햅틱 세기는 selection·light·medium
* 문자열 중간에 섞인 `{토큰}` 없음(값 하나에 참조 하나)
* 모든 `{토큰}` 참조가 테마 조합 4가지 모두에 있음(깊이와 관계없이)
* `uses`·`pattern`이 요소·패턴 id를 가리킴, 패턴의 시간·곡선은 토큰 참조, 모든 패턴에 동작 줄이기 대체
* `stateMap`이 IA 화면 상태 전부를 덮고 IA 컴포넌트를 가리킴
* 필드 이름이 위 표 밖이면 실패, JSON마다 같은 이름의 `.md`, 이 README가 모든 파일과 계약 버전을 적음
