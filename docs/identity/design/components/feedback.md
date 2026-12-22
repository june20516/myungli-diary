# feedback: 알림과 화면 상태 (`feedback.json`)

* 근거: [V2 spec](../specs/2026-10-11-components-design.md) §6.2, [구현 대응 spec](../specs/2026-10-15-spec-followups-design.md) §2.3·§3, [십성 라벨·피드백 spec](../specs/2026-10-28-feedback-saju-labels-design.md) §3, 결정 V14·V18·V50·V51
* 시안: `design-v2-appear`(스밈), `design-v2-skeleton`(먹 숨쉬기), `design-v2-kit`, `design-v2-caution-mark`

## 화면 상태 대응표 (`stateMap`)

IA 화면의 `states`에 나오는 상태 7종을 어떤 컴포넌트로 보여 줄지 정합니다. 검사기(`tools/components.py`)가 IA의 상태 전부를 덮는지 확인합니다.

| IA 상태 | 컴포넌트 | 비고 |
| --- | --- | --- |
| `loading` | skeleton | 스피너 없음 |
| `empty` | empty-state | |
| `error` | error-state 또는 notice-banner `error` | 보일 내용이 없으면 error-state `generic`. 화면 내용(바꾼 값 등)을 남긴 채 실패를 알릴 때는 notice-banner `error`(예 `profile-edit:error`, V50) |
| `offline` | notice-banner `offline` | 받아둔 내용이 없으면 error-state `offline` |
| `draft` | draft-indicator + notice-banner `draft` | 이어 쓸 초안 |
| `time-unknown` | notice-banner `time-unknown` | 문구는 오늘, 나 탭, 사주 표 모두 `saju-chart.time-unknown.notice`(IA DS1). 사주 표는 시주 칸을 비움 |
| `out-of-range` | input-step 오류 줄 | 지원 범위 1900-01-31~2099-12-31 밖 |

## dialog

* 쓰는 화면: today, preview, login, event-edit, diary-view, settings, profile-edit, account-delete, login-methods, account-merge
* `bg.sheet`, `radius.lg`, 화면 좌우와 `space.24`. 안쪽 여백은 사방 `space.24`로 같고 버튼도 그 안에 있어 위아래가 같아 보입니다(결정 V65). 제목 `type.subtitle`, 본문 `type.body.ui` `text.secondary`(제목 아래 `space.8`). 나타남 `appear.seep`.
* 버튼: 본문 아래 `space.24`에 같은 폭 두 개, 높이 44, 사이 `space.8`, 좌우 안쪽 `space.12`(두 버튼 공통). 왼쪽 취소는 옅은 바탕(`fill.soft`, 글자 `text.primary`. 반투명 `chip.bg`는 흰 확인 창 위에서 보이지 않아 바꿈, 결정 V74), 오른쪽 확정은 `primary-button` `filled` 모양입니다. 글이 넘쳐 한 줄에 들어가지 않으면(en, ja) 세로로 쌓고 확정이 위입니다.
* `destructive` 변형(일기 삭제, 일정 삭제, 계정 삭제, 계정 합치기, 로그인 수단 떼기): 제목 앞 `mark.caution` 20(제목 16px 옆 단계, 사이 `space.8`), 확정 버튼은 `primary-button` `destructive` 바탕(본문색)이고 글자 앞 경고 표시는 두지 않습니다. **빨간색을 쓰지 않습니다.** 바깥 누르기로 닫히지 않고 뒤로 가기는 취소와 같음, 확정 시 햅틱 medium.
* 버튼 두 개짜리 확인 창(`confirm`·`destructive`)에는 첫 초점 규칙을 두지 않습니다. 앱은 웹처럼 키보드 초점으로 기본 버튼을 고르지 않고, 스크린리더는 플랫폼 기본대로 제목 → 본문 → 버튼 순서로 읽습니다(결정 V41). #354 ②의 답: 사주 다시 계산처럼 파괴적이지 않은 무거운 변경은 `confirm`을 쓰고, "첫 초점 취소" 옵션은 두지 않습니다.
* `notice` 변형: 확인 버튼 하나만 있는 안내입니다. `login.discard.notice`(미리보기 입력을 쓰지 않는다는 안내), 로그인 수단 연결·떼기 실패(`login-methods.error.body`), 다른 유저 계정에 연결된 인증 계정이라 연결하지 않음(`login-methods.in-use.body`), 계정 합치기 실패(`ui.account-merge.error`), 유저 계정 B가 아닌 인증 계정으로 인증함(`account-merge.not-other.body`)처럼 고를 것이 없고 읽었다는 확인만 받는 곳에 씁니다. 확인 버튼은 `confirm`의 확정 버튼과 같은 모양으로 폭 전체에 놓입니다. 바깥을 누르거나 뒤로 가면 확인과 같고, 첫 초점은 확인 버튼입니다. 두 버튼 형식에서 "닫기"가 취소처럼 읽히던 문제가 없어집니다.
* 권장 업데이트(today, D154): `confirm` 그대로입니다. 제목 `today.update-recommend.head`, 본문 `today.update-recommend.body`, 왼쪽 취소 자리 `today.update-recommend.cta.later`, 오른쪽 확정 자리 `today.update-recommend.cta.update`. 바깥 누르기와 뒤로 가기는 취소와 같습니다(app AQ3-A3). 새 변형과 새 값은 없습니다.
* Material 힌트: `AlertDialog`의 표면 색조·그림자를 끄고 `appear.seep` 전환을 씁니다.

## toast

* 쓰는 화면: evidence-sheet(해제 실패), event-edit(저장 실패), diary-edit(저장 완료), diary-view(지운 뒤), contact(보내기 실패. 보낸 결과는 설정 화면으로 돌아간 뒤 보임)
* 반전색 알약(`inverse.bg`/`inverse.fg`). 화면 아래에 붙은 것 중 가장 위의 것에서 16px 위에 뜹니다: 아래 고정 버튼(`primary-button`, `input-step` 주 버튼, 키보드 위 버튼) → 광고 배너 → 탭 바 → 아래 안전 영역 순서로 먼저 있는 것이 기준입니다. 버튼을 덮지 않고, 키보드가 올라오면 함께 올라갑니다(V51, #354 ④). `appear.seep`으로 나타나 `toast-hold`(2.5초) 뒤 `disappear.seep`.
* 한 번에 하나만 보입니다. 누르는 동작을 담지 않습니다.

## notice-banner

* 쓰는 화면: diary-edit, saju-chart, profile-edit, settings(알림 시트, D157 ⑥) (그리고 오프라인일 때 받아둔 내용을 보여 주는 모든 화면)
* 화면 맨 위 내용의 첫 줄입니다. 떠 있지 않고 내용과 함께 스크롤됩니다. `bg.sheet`, `radius.md`, 아이콘 16 + `type.caption.lg` `text.secondary`.
* 닫기 버튼이 없습니다. 상태가 풀리면 `disappear.seep`으로 사라집니다.
* 변형: `offline`(`wifi-slash`), `time-unknown`(`clock`), `draft`(`note-pencil`), `error`(`warning-circle` Light, V50, 2026-11-10 `cloud-warning`에서 바꿈, V105), `notify-denied`(`bell-slash`, V150).
* **`error`(V50):** 연결은 있지만 요청이 실패했을 때입니다(server 오류, 다시 계산 실패). `offline`과 아이콘만 다르고, 빨간색이나 `mark.caution`을 쓰지 않습니다. 버튼을 담지 않습니다. 다시 시도는 화면의 원래 동작 버튼이 맡습니다. 예: `profile-edit`는 저장 버튼 글자가 "다시 시도"로 바뀌고 바꾼 값은 그대로 남습니다.
* 늘 보이는 안내(예 `profile-edit.recalc.notice`)는 배너가 아니라 `settings-row` `groupNote`입니다(V50).
* **시트 안(V150):** 시트(`bg.sheet`) 안에 놓이면 바탕을 `fill.soft`(`container.bgInSheet`)로 바꿉니다. 같은 `bg.sheet`면 배너가 보이지 않습니다(V74와 같은 이유). 시트 제목 아래 첫 줄, 시트 안쪽 24 안 폭 전체입니다. 지금은 설정 알림 시트 하나입니다(`settings-row` 절 "알림 시트").
* **`notify-denied`(D157 ⑥, V150):** 설정 알림 시트에서 알림을 켰는데 OS 알림 권한이 거절돼 앱이 다시 물을 수 없을 때입니다. 글은 `settings.notify.denied.body`, 버튼을 담지 않고 설정 열기는 시트 저장 버튼 자리가 맡습니다(`error`의 다시 시도와 같은 규칙). 기기 등록 실패(`settings.notify.register-failed`)는 새 변형이 아니라 `error`입니다.

## skeleton

* 쓰는 화면: launch, 그리고 IA `loading` 상태가 있는 모든 화면
* **요소마다 만듭니다(결정 V66).** 내용을 받아 그리는 컴포넌트가 각자 `states.loading.skeleton`(뼈 목록)을 가지고, 실제 요소의 자리, 크기, 반경, 안쪽 여백을 그대로 따릅니다. 뼈 모양은 글줄(`textLine`, `radius.xs`), 카드(`card`, `radius.lg`), 칩(`chip`, 알약)입니다.
* **화면의 skeleton은 조합입니다.** 그 화면이 쓰는 컴포넌트 skeleton을 그 화면의 실제 배치(화면 좌우 `space.20`, 섹션 제목, 섹션 사이 간격)대로 놓습니다. 그래서 화면마다 조합이 다릅니다. 예: 일기 목록은 달 머리 + `diary-row` 뼈(날짜 열, 카드 안 배지, 미리보기 두 줄, 태그 알약), 오늘은 배지 + 문장 카드 + 섹션 제목과 칩 줄입니다. 여백 없이 글줄만 쌓은 공용 skeleton은 쓰지 않습니다(F-011).
* 뼈는 `loading.breathe`로 숨쉽니다(줄마다 150ms 어긋남).
* 글줄 skeleton의 줄 높이는 실제 올 글자 스타일을 따릅니다(`textLine.type`, 기본 `type.body.ui`). 예: 문장 본문 자리는 `type.sentence.body`.
* 300ms 안에 끝나는 불러오기에는 보이지 않습니다. 내용이 오면 내용이 `appear.seep`으로 나타납니다.

## empty-state · error-state

* 쓰는 화면: empty-state는 birthplace, diary-list, tag-diary. error-state는 IA `error` 상태가 있는 모든 화면.
* sage 원(56px, `status.bg`) 안 Light 아이콘 28px(`action.primary`) + 문장(`type.sentence.body`, 가운데). 화면 세로 40% 자리.
* 아이콘: 오류 `generic`은 `warning-circle`(원 안 느낌표, Light), 연결 없음 `offline`은 `wifi-slash`. 오류는 주의 표시(`mark.caution`, 같은 원 안 느낌표를 채운 꼴)와 한 모양 갈래라 "무언가 잘못됨"이 앱 전체에서 한 모양으로 읽히고, 오류는 선, 주의 표시는 채움이라 굵기와 크기로 구분됩니다(결정 V105, #923).
* 빈 상태는 있으면 주 버튼, 오류 상태는 `quiet` "다시 시도". 다시 시도하면 그 자리에 skeleton이 다시 나옵니다.
* 문장은 자리 채우기입니다(문구는 writing).
* 문의 번호 `traceId`(오류에 번호가 있을 때만): 다시 시도 아래 `space.12`(다시 시도가 없으면 문장 아래 `space.24`)에 `type.caption.md` `text.secondary` 가운데 맞춤으로 "이름 번호"(`ui.app.trace` `traceIdLabel`)를 둡니다. 두 줄까지이고, 이름 뒤 띄어쓰기에서만 줄을 바꿉니다. 32자리 번호는 가운데서 끊거나 줄이지 않습니다. 가장 좁은 자리(시트 안 272px)에서도 번호만으로는 한 줄에 들어갑니다(231.9px). 길게 누르면 번호만 복사하고 가벼운 햅틱 뒤 toast(`traceIdCopied`)를 띄웁니다(결정 V138, #1362).
* 빈 상태 아래에 붙는 줄(그 화면이 늘 두는 안내 줄, 링크, 버튼)은 문장과 같이 가운데 맞춤이고 폭도 같습니다. 목록이 있을 때의 왼쪽 맞춤을 그대로 쓰지 않습니다. 지금은 구매 내역 `missing.notice`와 일기 목록 쓰기 버튼입니다(결정 V128, #1136).

## 구현 힌트 (Flutter)

명세의 접근성 역할을 Flutter 의미 표시에 대응한 결과입니다. 명세 값은 그대로입니다.

| 구성 요소 | 명세 역할 | Flutter 대응 |
| --- | --- | --- |
| `skeleton` | `progressbar` | `loadingSpinner` 의미 표시 |
| `empty-state` | `group` | `container` |
| `toast`·`notice-banner`·`error-state` | role + liveRegion | role 노드와 liveRegion 노드를 둘로 나눔(한 노드에 두면 모바일 알림이 사라짐) |

## 구현 힌트 (RN)

명세 값은 그대로입니다. RN 0.88.2 소스와 문서로 확인한 대응입니다(2026-12-22).

| 구성 요소 | 명세 역할 | RN 대응 |
| --- | --- | --- |
| `skeleton` | `progressbar` | `accessibilityRole="progressbar"` + `accessibilityState={{ busy: true }}`. iOS에는 진행 표시 역할이 없어 "자주 바뀜" 특성(`UpdatesFrequently`)으로만 바뀌므로, 읽을 말은 `accessibilityLabel`로 줌 |
| `empty-state` | `group` | 묶는 `View`에 `role="group"`. `accessible`은 켜지 않음(켜면 안의 버튼에 초점이 가지 않음) |
| `toast`·`notice-banner`·`error-state` | role + liveRegion | Android는 `accessibilityLiveRegion`. iOS는 이 속성을 쓰지 않으므로 나타날 때 `AccessibilityInfo.announceForAccessibility`로 한 번 알림. Android에서 둘 다 쓰면 두 번 읽을 수 있어 플랫폼마다 하나만 씀 |

* `appear.seep`, `disappear.seep`의 흐림은 `interaction.md` "RN 구현 메모"의 흐림 항목을 따릅니다.
