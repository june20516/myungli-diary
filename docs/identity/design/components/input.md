# input: 입력 (`input.json`)

* 근거: [V2 spec](../specs/2026-10-11-components-design.md) §6.3, [구현 대응 spec](../specs/2026-10-15-spec-followups-design.md) §2.4·§2.5·§2.8·§2.9, 결정 V13·V14·V31
* 시안: `design-v2-birth-date`(휠 + 윤달), `design-v2-birth-time`(휠 + 모름), `design-v2-select`(스밈 이동 15%), `design-v2-focus`(포커스 테두리), `design-v2-rest`(달력 날짜 고르기)

## input-step

* 쓰는 화면: onboard-call, onboard-birth, onboard-time, onboard-gender, birthplace, notify-ask
* 위에서부터: 진행 막대(온보딩만, 3px) → 질문(`type.title`) → 머리말(`preface`, 있을 때만) → 입력 → 도움말(`type.caption.lg`) → 오류 줄 → 아래 고정 주 버튼(키보드 위에 붙음).
* 오류 줄(`out-of-range` 등)은 빨간색 없이 `mark.caution` + 본문색입니다. 오류가 있으면 아래 버튼은 disabled.
* 고르면 바로 다음으로 넘어가는 단계(지금은 `birthplace`의 도시 결과 줄)에는 아래 버튼을 두지 않습니다(`bottomAction.omitWhen`). 비활성 버튼이 늘 떠 있으면 "무언가 더 해야 한다"로 읽히기 때문입니다.
* **아래 버튼 자리(결정 V106, #918):** 맨 아래 버튼 면의 아래 끝은 아래 시스템 inset(Android 3버튼 내비게이션 48, 제스처 막대, 없음 0, iPhone 홈 막대 34) 위 `space.16`입니다. inset이 0이어도 16이고, 키보드가 열리면 키보드 위 16입니다. 건너뛸 수 있는 단계(`notify-ask`의 "나중에")는 주 버튼 아래 `space.16`에 `quiet` 두 번째 버튼(`secondaryAction`)을 두고, 그 버튼이 맨 아래 버튼입니다. 두 버튼은 모두 높이 52이고(V60), `quiet`는 바탕이 없어 눌렀을 때만 면이 보입니다. 떠 있는 버튼(`floating`)과 toast의 "아래 안전 영역 위 16"과 같은 값이라 앱 전체 아래 여백이 하나입니다.
* 머리말(`preface`): 질문과 입력 사이 안내입니다(지금은 `birthplace`의 한국 표준 소개 `birthplace.standard.note` + `depth-link` `navigate`). 글자는 도움말과 같은 스타일이고, 위(질문 아래)·아래(입력 위) 모두 `space.24`입니다.

## text-field

* 쓰는 화면: onboard-call, event-edit, contact, login-review(D165)
* `bg.sheet`, 1px `line`, `radius.md`, 높이 52px, 글자 17px(ui 글꼴 400).
* 포커스는 `focus.ring`(1px `line` → 2px `action.primary`). 바탕은 바뀌지 않습니다. 다크 모드에서도 같은 규칙입니다.
* **키보드 내리기(요소 `keyboard.dismiss`, 결정 V68, V83):** 입력칸에 초점이 있는 동안 키보드 바로 위 오른쪽(`space.12` 띄움)에 44 원형 버튼(`bg.sheet`, `shadow.raised`, `caret-down` Regular 20 본문색)을 띄웁니다. 기준은 플랫폼 키보드 inset이고, OS 자동완성과 추천 줄을 포함한 높이 위로 `space.12`입니다(`anchor: keyboard-inset`). 누르면 키보드가 내려가고 초점이 풀립니다. 스크린리더 이름은 writing 새 슬롯 `ui.keyboard.dismiss`입니다. 동작 구현은 app #796입니다. 일기 쓰기 본문(`diary-editor` `edit`)도 같은 버튼입니다(Q8).
  * QA 메모: 붙여넣기 막대(iOS 편집 메뉴, Android 클립보드 추천)와 겹치는지 기기에서 확인합니다(`qa`).
* Material 힌트: `InputDecoration`의 `filled: true`, `fillColor: bg.sheet`, `OutlineInputBorder` 두 벌(평소·포커스).
* **여러 줄(`multiline`, #218):** event-edit 메모(2000자)처럼 줄바꿈이 필요한 칸입니다. 최소 높이 52를 지키며 글이 길어지면 6줄까지 늘고, 그 뒤로는 칸 안에서 스크롤합니다. 첫 줄은 한 줄 칸의 글자와 같은 자리이고, 지우기 아이콘은 첫 줄 높이에 둡니다. 키보드는 여러 줄 입력, 키보드 동작은 줄바꿈(완료가 아님)입니다. 바탕·테두리·포커스·글자 수·지우기 규칙은 한 줄 칸과 같습니다.
  * 최소 줄 수(`minLines`)는 기본 1입니다. 문의 내용처럼 긴 글을 받는 칸은 처음부터 4줄 높이로 열어 길게 써도 된다는 것을 모양으로 알립니다. 칸 안 안내(placeholder)는 두 줄까지 감습니다.
* **칸 이름(`label`, 3.4.0):** 질문이 칸 이름을 대신하는 `input-step` 밖에서, 칸이 둘 이상인 화면(지금은 `contact`)은 칸 위에 이름을 늘 보입니다. `type.label.md`, `text.primary`, 칸과 사이 `space.8`, 한 줄. 칸 안 안내(placeholder)는 글을 쓰면 사라지므로 이름을 대신하지 않습니다. 스크린리더는 이름을 칸 라벨로, 안내를 힌트로 읽습니다.
* **칸 오류 줄(`errorLine`, 3.4.0):** `input-step` 밖의 칸 오류는 칸 아래 `space.8`에 `input-step` 오류 줄과 같은 모양(`mark.caution` + `type.caption.lg` `text.primary`, 두 줄까지)으로 그리고, 칸은 `error` 상태(2px `text.primary` 테두리)가 됩니다. 빨간색은 쓰지 않습니다. 사용자가 그 칸을 고치기 시작하면 오류 줄과 `error` 상태가 함께 사라집니다. 오류 줄이 나타나면 스크린리더가 polite로 읽습니다.
* **메일 주소(`email`, 3.4.0):** 메일 주소 키보드, 키보드 동작은 완료, 자동 고침과 첫 글자 대문자는 끕니다.

### contact 화면 배치

문의하기(D102). 스크롤 본문 위에 아래 고정 버튼이 있는 화면입니다(결정 V55).

1. app-bar(`contact.bar.title`)
2. `contact.intro.body`: 위 `space.12`, `type.body.ui`, `text.secondary`
3. 문의 내용(`contact.message.field`): 위 `space.24`에 `label`(`contactMessageFieldLabel`), 그 아래 `text-field` `multiline`(`minLines` 4, 칸 안 안내 `contactMessageFieldHint`)
4. 답장 받을 메일(`contact.email.field`): 위 `space.20`에 `label`(`contactEmailFieldLabel`), 그 아래 `text-field` `email`(칸 안 안내 `contactEmailFieldHint`). 형식이 틀리면 `errorLine`(`ui.contact.error` `contactEmailInvalid`)
5. `contact.attached.notice`: 위 `space.24`, `type.caption.lg`, `text.secondary`. 함께 보내는 정보 고지라 늘 보입니다(D102 ①)
6. `contact.address.note`: 위 `space.12`, `type.caption.lg`, `text.secondary`. 다음 줄의 주소(`{email}`, E14)는 `text.primary`이고 길게 눌러 복사할 수 있는 글자입니다. 링크로 만들지 않습니다(D102 ④ "주소를 글자로")
7. 아래 고정 `primary-button` `filled`(`contact.send.cta`): `input-step` 주 버튼과 같은 자리(좌우 `space.20`, 아래 `space.16`, 키보드 위에 붙음). 본문은 버튼 높이만큼 아래 여백을 두어 마지막 줄이 버튼에 가리지 않습니다

* **버튼 상태:** 문의 내용(앞뒤 공백 제외)과 메일 칸이 둘 다 비어 있지 않으면 누를 수 있고, 아니면 `disabled`입니다. 누르면 먼저 메일 형식을 보고, 틀리면 보내지 않고 메일 칸에 `errorLine`을 띄우고 초점을 그 칸으로 옮깁니다.
* **보내는 중:** 버튼 `loading`, 두 칸은 `disabled`입니다. 뒤로 가기는 막지 않습니다.
* **보낸 뒤:** 설정 화면으로 돌아가고, 그 화면에서 `toast`(`contact.sent.toast`)를 보입니다. 햅틱 light.
* **보내기 실패(IA `error`):** `error-state`로 화면을 바꾸지 않습니다. 쓴 글을 그대로 두고 `toast`(`ui.contact.error` `contactSendFailed`)를 버튼 위에 띄웁니다. 너무 자주 보냄(429)과 발송 불가(503)도 같은 문구입니다. 주소 안내가 늘 보이므로 다른 길은 화면에 이미 있습니다.
* **뒤로 가기:** 쓴 글은 버리고 확인 창을 띄우지 않습니다. 문의 글은 짧은 편이고, 보내기 전까지 server에 남는 것이 없습니다.

## date-picker

* 쓰는 화면: onboard-birth(`birth`), event-edit(`solar`), diary-list(`calendar`)
* `birth`: 년·월·일 휠 + 위에 양력·음력 segmented. 휠 선택 띠는 `status.bg`.
  * 음력이고 그해에 윤달이 있을 때만 월 휠에서 해당 달 바로 다음에 "윤N월"이 끼어듭니다.
  * 음력이면 아래에 양력 확인 줄이 `appear.seep`으로 나타납니다.
  * **윤달 대체(결정 V31):** 위 두 줄이 목표 모양입니다. 휠이어야 없는 윤달을 고를 수 없고, 확인 줄이 있어야 음력 입력이 맞는지 확인할 수 있습니다. 다만 음력→양력·윤달 조회(server #141)가 계약에 없으면 월 휠에 윤달을 끼우지 않고, 음력일 때 휠 아래에 `check-row` `inline` "윤달" 하나를 둡니다(`leapMonthFallback`). 확인 줄은 그리지 않고 그 자리도 비워 두지 않습니다. 없는 윤달을 고르면 저장할 때 server 오류로 input-step 오류 줄에 보입니다. 조회가 계약에 들어오면 목표 모양으로 바꿉니다.
  * 지원 범위(1900-01-31~2099-12-31) 밖은 input-step 오류 줄.
* `solar`(#218): 일정 날짜는 양력뿐이라 `birth`에서 양력·음력 segmented와 윤달·양력 확인 줄을 뺀 모양입니다. 휠·선택 띠·지원 범위는 `birth`와 같습니다.
* `calendar`: 시트 안 달력. calendar-month와 같은 표시(일기 쓴 날 옅은 도장, 오늘 윤곽, 선택 굵은 숫자 + 밑줄)이고 길흉 칸 채우기만 뺍니다. 미래 날짜는 흐리게 막습니다. 아래 버튼 글자에 고른 날짜가 들어갑니다(문구는 writing). 상한을 채운 날도 고를 수 있고, 고르면 아래 버튼만 `disabled` + `diaryListPickDateConfirmFull`이 됩니다(결정 V43).
* 휠 눈금이 넘어갈 때마다 햅틱 selection.

## time-picker

* 쓰는 화면: onboard-time(`birth`), notify-ask·event-edit·settings(`notify`)
* `birth`: 오전·오후·시·분 휠 + "모름" 체크. 모름을 켜면 휠이 흐려지고(투명도 0.35, 흐림 1.5px) 안내가 `appear.seep`으로 나옵니다.
  * 출생 기록의 벽시계 시각을 그대로 받습니다.
  * 시진 확인 줄(슬롯 `onboard-time.hour.confirm`)은 **기기 지역이 한국일 때만** 보입니다. 이 단계에서는 출생지를 아직 받지 않으므로 엔진이 대표 경도·`Asia/Seoul`로 계산한 시진과 그 벽시계 범위를 씁니다(D58). 휠이 멈추면 새 값이 `appear.seep`.
  * 한국 밖(`outsideKorea`)이거나 모름을 켜면 확인 줄을 그리지 않습니다.
* `notify`: 모름이 없고 분은 5분 단위.

## segmented

* 쓰는 화면: onboard-gender, event-edit, saju-chart(원국·오행 / 만세력·대운), share-preview(공유 비율)
* `bg.sheet` + 1px `line` 알약 트랙, 선택 표시는 `action.primary` 알약 + 흰 글자.
* 선택이 바뀌면 `select.seep-slide`: 새 표시가 이전 자리 쪽에서 거리의 15%만 미끄러지며 선명해지고, 이전 표시는 제자리에서 번지며 사라집니다. 햅틱 selection.
* 항목 2~4개, 같은 너비, 글자 한 줄.
* `none`: 아직 아무것도 고르지 않은 상태(성별 고르기 전)입니다. 표시 막대가 없고 글자는 모두 `text.secondary`입니다. 처음 고를 때 표시 막대는 미끄러지지 않고 그 자리에 스며 나타납니다(`appear.seep`). 이 상태에서 input-step 아래 버튼은 disabled.
* 구현 힌트(Flutter): 그룹은 `radioGroup`, 항목은 `checked` + `inMutuallyExclusiveGroup` 의미 표시입니다.
* 구현 힌트(RN): 그룹은 `accessibilityRole="radiogroup"`, 항목은 `accessibilityRole="radio"` + `accessibilityState={{ checked }}`입니다. iOS에는 라디오 특성이 없어 RN이 "radio button", "checked"를 값으로 읽어 줍니다. 선택 표시는 항목 바탕이 아니라 트랙 위에 따로 그려 `select.seep-slide`로 움직입니다.

## city-search

* 쓰는 화면: birthplace
* 검색칸(text-field + 돋보기) + 결과 묶음 카드(settings-row와 같은 모양: 도시 `type.body.ui` + 나라·지역 `type.caption.md`). 입력과 일치하는 부분은 600.
* 불러오는 중 skeleton 줄 3개, 결과 없음 empty-state.
* **고른 뒤 저장 중(`saving`, 결정 V34):** 아래 버튼이 없는 단계라 처리 중 표시를 고른 줄이 맡습니다. 고른 줄 오른쪽 끝에 점 숨쉬기(`loading.breathe`, `text.secondary`)가 나타나고, 다른 줄은 누를 수 없습니다. 스크린리더는 "처리 중"을 알립니다(`primary-button` `loading`과 같은 문구). 저장이 실패하면 input-step 오류 줄로 돌아갑니다.
* `region`은 "행정 구역, 나라" 이름입니다. 둘은 언어별 구분자로 잇습니다(`region.join`: ko·en `, `, ja `、`). 나라 코드(`KR`)를 그대로 보이지 않습니다. 지역 이름이 없으면 `region` 줄을 그리지 않고, 결과 줄 최소 높이 56px는 그대로입니다.
* 구현 힌트(Flutter): `combobox` 역할은 적용하지 않습니다(flutter#159741). 결과 수 알림은 그대로 둡니다.
* 구현 힌트(RN): Flutter 앱과 같게 `combobox` 역할은 적용하지 않습니다. 결과 수 알림은 `feedback.md` "구현 힌트 (RN)"의 liveRegion 대응과 같습니다.

## check-row

* 쓰는 화면: consent
* 변형 `card`(동의 항목: 줄마다 떨어진 카드) / `inline`(시간 '모름'처럼 다른 입력 아래 붙는 체크 하나, 바탕·보기 링크 없음).
* `card`는 줄마다 떨어진 카드(`bg.sheet`, `radius.md`). 24px 체크 상자(`radius.sm`): 켜면 `action.primary`로 채워지고 흰 체크가 그어집니다(200ms). 오른쪽 "보기" 링크는 따로 초점을 받고, 눌러도 체크는 바뀌지 않습니다.

## account-choice

* 쓰는 화면: account-merge
* 용어(D85 ①): 유저 계정은 명리일기 계정, 인증 계정은 카카오·LINE·Google·Apple 쪽 사용자, 프로필은 사주 정보·호칭·설정, 기록은 일기·일정·태그·날짜 기록·반응, 구매는 산 상품과 사용 기간입니다. 화면 말은 writing이 정합니다.
* 프로필을 유저 계정 A(지금 로그인한 계정) 것으로 둘지 B(가져올 계정) 것으로 둘지 고르는 카드 두 장입니다(D85 ④, 결정 V40·V44). 남는 유저 계정은 언제나 지금 로그인한 A이고, 기록은 고르기와 상관없이 모두 옮깁니다. 카드 사이 `space.12`, 카드는 `bg.sheet`·`radius.md`·안쪽 `space.16`·줄 사이 `space.8`입니다.
* 카드 순서는 A → B입니다.
* 카드 안 줄(위에서 아래):
  * ① 호칭(`type.subtitle`) + 알약. 알약은 `type.caption.sm`, `line` 테두리, `radius.full`이고 문구는 `ui.account-merge.choice`입니다.
    * A 카드: `current`, 키 `accountChoiceCurrent`
    * B 카드: `other`, 키 `accountChoiceOther`
  * ② 사주 요약 한 줄(`ui.account-merge.saju`: 달력 종류 → 생년월일 → 출생 시각, 모르면 "시간 모름", 사주가 없으면 "사주 정보 없음"). 음력 윤달 생일이면 달력 종류 바로 뒤에 윤달 낱말(`dayCellLeapMonth`와 같은 낱말)을 둡니다. 예: "음력 윤달 1990. 6. 15. 08:30". 날짜 형식은 기기 언어 그대로이고, 낱말은 writing 틀이 잇습니다(결정 V48, #587)
    * 날짜는 기기 locale의 **짧은 서식**(intl `yMd`, 예 ko "1990. 6. 15.", en "6/15/1990"), 시각은 기기 locale 시각 서식입니다. 긴 서식(`yMMMMd`)은 en "September 30, 2026"이 들어가 한 줄 256px를 넘으므로 쓰지 않습니다. 짧은 서식이면 가장 긴 렌더(윤달, 12월 31일, 12시 59분)도 세 언어 모두 한 줄입니다(결정 V138, #1362)
* 두 카드 모두 알약을 붙이는 것은 호칭과 사주가 같은 두 계정도 가를 수 있게 하기 위해서입니다.
* 3.0.0에서 일기 수·연결된 인증 계정 이름 줄(`facts`·`diaryCount`·`providers`)을 지웠습니다. 기록은 모두 옮기므로 일기 수는 고를 근거가 아니고, 인증 계정은 옮기지 않습니다(D85 ④). 설정은 카드에 보이지 않고 묶음 이름이 말합니다.
* 고름 표시는 카드 오른쪽 위 22px 알약 동그라미입니다(V26).
  * `selected`는 카드 테두리 `action.primary` 2px + 동그라미 안 점 12px입니다.
  * 바뀔 때 이동 없이 스밉니다(처음 고를 때 `appear.seep`). 햅틱 selection.
* **처음부터 어느 쪽도 골라 두지 않습니다**(`none`). 고르지 않은 쪽의 프로필은 지워져 되돌릴 수 없기 때문입니다. 고르기 전에는 합치기 버튼이 `disabled`입니다.
* `disabled`: 합치는 중(최종 확인 뒤 합치기 버튼 `loading`)에는 고름을 잠가 카드를 누를 수 없습니다. 모양은 그대로이고 실패하면 풀립니다.
* `loading`(IA `account-merge:loading`): 카드 두 장 크기의 빈 카드가 `loading.breathe`로 숨쉽니다. `skeleton` 컴포넌트를 따로 쓰지 않습니다.
* 스크린리더: 묶음은 radio-group(이름 `account-merge.choice.label`)이고, 카드는 radio입니다. 카드 안 글자를 위에서 아래 순서로 읽습니다. 터치 영역은 카드 전체입니다.

### account-merge 화면 배치

한 화면이 두 단계로 바뀝니다(결정 V44, D85 ④). 제목 `account-merge.title.head`(`type.title`, 위 `space.12`, 아래 `space.8`)는 두 단계에 같습니다.

**인증 단계** (app-bar 아래로 차례대로)

1. 제목
2. `account-merge.auth.body`(`type.body.ui`, `text.secondary`, 아래 `space.24`)
3. `social-login-button` 네 개: `login` 화면과 같은 순서·모양·라벨입니다. `connected`는 쓰지 않습니다.

* 이 단계에는 다른 버튼이 없습니다.
* 누른 버튼만 `loading`, 나머지는 `disabled`입니다.
* 인증한 인증 계정이 유저 계정 A의 것이거나 어느 유저 계정에도 연결돼 있지 않으면, `account-merge.not-other.body`를 `dialog` `notice`로 보입니다. 확인하면 인증 단계에 그대로 남아 다시 고를 수 있습니다(IA `account-merge:error`). 연결·합치기로 넘어가지 않으므로 D85 ④의 '끝냄'과 같습니다.
* 인증되면 요약·고르기 단계로 바뀝니다. 요약을 받는 동안(IA `account-merge:loading`)은 가져올 기록·구매 상자와 카드 두 장 자리가 `loading.breathe`로 숨쉽니다.
* 요약을 받지 못하면(연결 끊김 포함) `ui.account-merge.error`를 `dialog` `notice`로 보이고, 확인하면 인증 단계로 돌아갑니다. 인증 결과는 버립니다.

**요약·고르기 단계** (app-bar 아래로 차례대로)

1. 제목
2. `account-merge.title.body`(`type.body.ui`, `text.secondary`, 아래 `space.24`)
3. 가져올 기록·구매 상자(컴포넌트가 아닌 화면 배치, 문구 `ui.account-merge.summary`)
   * 상자: `bg.sheet`, `radius.md`, 안쪽 `space.16`, 줄 사이 `space.8`, 아래 `space.24`.
   * 머리: `type.caption.md`, `text.secondary`.
   * 줄마다 왼쪽에 이름(`type.body.ui`, `text.secondary`), 오른쪽에 값(`type.body.ui`, `text.primary`, 고정폭 숫자, 값 자리 56)을 둡니다.
   * 줄 순서는 일기 편수 → 일정 개수(기록) → 광고 제거 남은 기간(구매, A의 끝에 이어 붙음, D88 ①)입니다.
   * 일기·일정 줄은 0이어도 보입니다(D85 ④). 광고 제거 남은 기간 줄은 남은 기간이 있을 때만 보입니다.
4. `account-merge.choice.label`(`type.caption.md`, `text.secondary`, 아래 `space.8`)
5. `account-choice` 카드 두 장
6. `account-merge.overlap.notice`: 같은 날 일기가 겹칠 때만 보입니다.
   * 위 `space.16`, 앞 아이콘 `check-circle`(Light 16, `text.secondary`) + `type.caption.lg` `text.secondary`, 사이 `space.8`.
   * `mark.caution`을 쓰지 않고 바탕 상자도 두지 않습니다. 같은 날 일기도 지우지 않고 모두 옮긴다는 안심 안내이기 때문입니다(D83 ④).
7. 화면 아래(내용이 짧으면 바닥에 붙음): `primary-button` `filled` `account-merge.cta.merge`(고르기 전 `disabled`)

* **"합치지 않기" 버튼이 없습니다.** 그만두기는 app-bar 뒤로 가기(또는 시스템 뒤로 가기)입니다. 어느 단계에서든 `login-methods`로 돌아가고 인증 결과는 버립니다.
* 합치기 버튼을 누르면 `dialog` `destructive`(`account-merge.merge.confirm`)가 열립니다. **강조는 이 확인 창 한 곳입니다.** 화면의 합치기 버튼은 평소 무게(`filled`)로 둡니다.
* 확정 뒤에는 확인 창이 닫히고 합치기 버튼이 `loading`, `account-choice`는 `disabled`(고름 잠금)입니다.
  * 합치는 동안 뒤로 가기는 동작하지 않습니다. app-bar 뒤로 가기 버튼은 `disabled`(opacity 0.4)이고, 시스템 뒤로 가기와 iOS 스와이프 뒤로 가기도 막습니다. 되돌릴 수 없는 처리가 진행 중이라 화면을 떠나 결과를 놓치지 않게 합니다.
  * 끝나면 `login-methods`로 돌아갑니다.
* 실패(`account-merge:error`)는 `ui.account-merge.error`를 `dialog` `notice`로 보입니다. 고름은 그대로 두어 버튼을 다시 누르면 됩니다. 화면 전체를 오류로 바꾸지 않습니다(IA `account-merge` 컴포넌트에 `error-state`가 없음).
