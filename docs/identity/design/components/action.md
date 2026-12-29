# action: 동작 (`action.json`)

* 근거: [V2 spec](../specs/2026-10-11-components-design.md) §2.2·§6.4, [구현 대응 spec](../specs/2026-10-15-spec-followups-design.md) §2.6, 결정 V13·V14·V18·V26
* 시안: `design-v2-kit`(둥근 사각 버튼), `design-v2-press-feedback`(먹 번짐)

## primary-button

* 쓰는 화면: force-update, welcome, 온보딩 단계(onboard-call, onboard-birth, onboard-time, onboard-gender), preview, consent, notify-ask, evidence-sheet, share-preview, day-sheet, event-edit, diary-list, ad-free, account-delete, login-methods, account-merge, contact, login-review(D165)
* 둥근 사각(`radius.md`), 높이 52, 너비는 채움.

| 변형 | 바탕 | 글자 | 쓰임 |
| --- | --- | --- | --- |
| `filled` | `action.primary` | `action.on-primary` | 화면의 주 동작 |
| `quiet` | 없음(높이 52, `filled`와 같음, V60) | `action.primary` | 다시 입력, 건너뛰기, 다시 시도, 오늘 질문 카드의 쓴 뒤 버튼 |
| `destructive` | `text.primary` | `bg.sheet` + 앞에 `mark.caution` | 되돌릴 수 없는 동작 |

| 상태 | 모습 |
| --- | --- |
| pressed | `press.ink` |
| disabled | `disabled.bg` / `disabled.fg`(대비 3:1 이상) |
| loading | 글자 자리에 점 세 개가 `loading.breathe`. 너비 그대로, 다시 누를 수 없음 |

* 스피너는 쓰지 않습니다. 버튼 처리 중의 점 숨쉬기가 유일한 대체입니다.
* Material 힌트: `FilledButton`의 `overlayColor`·`elevation`·`surfaceTintColor`를 끄고 먹 번짐 층을 얹습니다.
* 그날 시트(`day-sheet`)의 이날 일기 쓰기(`filled`)는 그날 일기가 상한을 채우면 `disabled` + `daySheetDiaryWriteCtaFull`입니다(결정 V43).
* **글자 앞 아이콘(`leadingIcon`, 선택 부품):** 글자 앞 `space.8`에 아이콘을 둡니다. 크기는 옆 글자 단계(`adjacent-text`), 굵기 Regular, 색은 글자와 같고, 아이콘과 글자 묶음을 버튼 가운데에 둡니다. 장식이라 읽지 않고, 처리 중에는 아이콘도 숨겨 점 셋만 보입니다. 이름은 쓰는 자리가 정합니다(diary-list 일기 쓰기 `pencil-simple`). 결정 V81.
* **떠 있는 아래 버튼(`floating`):** 목록 화면의 아래 고정 주 동작입니다(diary-list `diary-list.pick-date.cta`). 아래에 붙은 것(광고 배너, 탭 바, 아래 안전 영역 순서로 먼저 있는 것) 위 `space.16`, 좌우 `space.20`, `shadow.raised`로 목록 위에 떠 있고 목록이 뒤로 지나갑니다. 목록 아래 여백은 버튼 높이 52 + `space.16` + `space.16`이라 마지막 줄이 버튼 위까지 올라옵니다. 빈 상태에서는 떠 있지 않고 같은 버튼이 `empty-state` 안내 아래 가운데에 놓입니다(둘이 함께 보이지 않음). 불러오는 중과 목록을 불러오지 못한 오류(`error-state` 다시 시도가 주 동작)에서는 숨깁니다. toast는 이 버튼 위 16px입니다(V51). 결정 V81.

## social-login-button

* 쓰는 화면: login, login-methods, account-merge
* 반경 `radius.md`, 높이 52(최소 높이, V30), 너비 fill, 세로 간격 12, 로고 20px은 왼쪽 안쪽 16에 고정하고 글자는 가운데입니다. 색·로고·문구는 각 제공자의 공식 가이드와 공식 자산을 씁니다(V15).
* 제공자는 **카카오·LINE·Google·Apple**(D82)이고 iOS·Android 모두 네 버튼을 같은 크기·같은 무게로 보입니다(App Store 4.8, Google 가이드 "다른 제공자만큼 눈에 띔"). 결정 V39.
  * `kakao`: 카카오 로그인 디자인 가이드.
  * `line`: LINE Login button design guidelines. 바탕 `#06C755`, 글자·로고 흰색, 로고와 글자 사이 구분선(검정 8%)은 공식 로고 자산의 것을 그대로 씀, 글자 자리는 구분선 비율을 따른 198px(다른 제공자 232px, 결정 V46), 눌림은 검정 30% 덮개, 비활성은 흰 바탕 + `#E5E5E5` 60% 테두리 + 글자·로고 `#1E1E1E` 20%. 아이콘 비율은 바꾸지 않습니다.
  * `google`: Google Sign-In branding. 라이트 화면은 light 테마(`#FFFFFF`, 안쪽 1px `#747775`, 글자 `#1F1F1F`), 다크 화면은 dark 테마(`#131314`, `#8E918F`, `#E3E3E3`). 글자는 Google Sans Medium 14/20이고, 없는 한글·가나는 플랫폼 시스템 글꼴로 이어 씁니다. Google Identity SDK가 그리는 버튼을 쓸 수 있으면 그것을 우선합니다(가이드 권장). 표준 컬러 "G"는 light·dark 테마 바탕 위에 그대로 놓고(그 밖의 바탕 금지), "Google" 한 낱말만 라벨로 쓰지 않습니다.
  * `apple`: Sign in with Apple HIG(라이트 검정, 다크 흰색). 글자는 플랫폼 시스템 글꼴, 크기와 굵기는 `type.label.lg`.
* 순서(`parts.stack.order`): 언어마다 맨 위만 다르고 나머지는 기본 순서(카카오·LINE·Google·Apple)입니다.

| 언어 | 순서 |
| --- | --- |
| ko | 카카오, LINE, Google, Apple |
| ja | LINE, 카카오, Google, Apple |
| en | Google, 카카오, LINE, Apple |

* `disabled`: 다른 버튼이 처리 중일 때입니다. 제공자 색을 바꿀 수 없으므로 버튼 전체를 `opacity 0.4`로 흐립니다. `line`만 가이드의 비활성 값을 씁니다. 처리 중에는 누른 버튼만 `loading`입니다.
* `connected`(login-methods에서만): 연결된 수단을 보이는 상태입니다. 로그인 동작이 아니라 연결 상태 줄이라 제공자 색을 쓰지 않습니다. `bg.sheet` 바탕 + `line` 1px 테두리, 로고는 제공자 색 배지 20px 안의 심볼 14px(카카오 `#FEE500` 위 `#191919`(공식 자산, V46), LINE `#06C755` 위 흰색, Apple 라이트 검정 위 흰색·다크 흰색 위 검정, 모서리 `radius.xs`; Google은 흰 원 위 표준 컬러 "G")로 중립 바탕에서도 보이게 하고, 왼쪽에 제공자 이름(`type.label.lg`, `ui.login-methods.row` `loginProvider*`), 끝에 `check` Regular 16(옆 글자 기준 단계, V57) + 간격 `space.4` + "연결됨"(`type.caption.lg`, `action.primary`). 누르면 떼기 확인 `dialog` `destructive`(`login-methods.unlink.confirm`)가 열립니다. 스크린리더 라벨은 "제공자 이름, 연결됨", 힌트는 `loginMethodsRowUnlink`. 떼기 확정 뒤에는 그 줄 전체가 `loading.breathe`로 숨쉬고, 끝나면 연결하지 않은 버튼으로 바뀝니다. 다른 버튼이 처리 중이면 다른 상태와 같이 줄 전체 `opacity 0.4`입니다.
* 연결된 수단이 하나만 남으면 그 줄은 누를 수 없고(모양은 그대로), 버튼 묶음 아래에 `login-methods.last.notice`(`type.caption.lg`, `text.secondary`, 위 `space.12`)를 늘 보입니다.

### login-methods 화면 배치

app-bar 아래로 차례대로 놓습니다(결정 V39·V44).

1. `login-methods.intro.body`(`type.body.ui`, `text.secondary`, 아래 `space.20`)
2. 버튼 네 개(위 순서, 연결된 것은 `connected`). 연결하지 않은 수단은 로그인 화면과 같은 버튼·라벨입니다(연결은 그 제공자로 다시 로그인, D82 ⑤).
3. 하나만 남았을 때 `login-methods.last.notice`
4. **계정 합치기 입구:** 위 `space.32`에 1px `color.line` 가로선을 긋고, 그 아래 `space.16`에 `primary-button` `quiet` `login-methods.merge.cta`를 둡니다. 연결된 인증 계정 수와 관계없이 늘 보입니다(D85 ④).

* 오류(`login-methods.error.body`)는 `dialog` `notice`로 보입니다.
* 붙이려는 인증 계정이 다른 유저 계정에 연결돼 있으면 연결하지 않고, `login-methods.in-use.body`를 `dialog` `notice`로 보입니다. 확인하면 이 화면에 그대로 있습니다. 합치기로 저절로 넘어가지 않습니다(D85 ③).

### account-merge 인증 단계

`account-merge`의 인증 단계(배치는 `input.md` `### account-merge 화면 배치`)에서는 네 버튼을 `login` 화면과 같은 순서·모양·라벨로 씁니다. 유저 계정 B의 인증 계정으로 로그인하는 동작이라 `connected`는 쓰지 않습니다(결정 V44).

## share-button

* 쓰는 화면: preview(`soft`), today(`icon`)
* `icon`: app-bar 동작, Phosphor `export` Light 24, 터치 44.
* `soft`: 옅은 sage 둥근 사각(`status.bg`, `radius.md`, 높이 36) + `export` Regular 16 + 글자(`type.label.md`, `status.fg`). 동작이므로 둥근 사각입니다(README 모양 규칙, 결정 V26). 2.0.0 전 이름은 `pill`(알약)이었습니다.
* 누르면 share-preview 시트(비율 고르기 + 미리보기 + 공유)를 엽니다. 시스템 공유 창은 그 시트에서 엽니다.

## settings-row

* 쓰는 화면: settings, profile-edit, legal, preview(`readonly`, 미리보기를 이미 쓴 기기, IA PR #1049)
* 불러오는 중 뼈가 없습니다. preview의 읽기 전용 목록 값은 기기에 남은 온보딩 입력이고, preview `loading`(풀이 계산 중)에는 목록이 보이지 않습니다.
* 묶음 카드(`bg.sheet`, `radius.md`) 안에서 `list.divider`(0.5px, 좌우 같은 16 들임, 앞 아이콘 아래까지)로 나눕니다(결정 V58). 카드 사이 `space.24`, 카드 위 묶음 이름 `type.caption.md`.
* 변형 `navigate`(화살표) / `value`(오른쪽 값 `text.secondary` + 화살표, 이름과 값 사이 최소 `space.8`) / `toggle`(스위치, 햅틱 selection) / `select`(시트 안 하나 고르기 줄: 화살표 없이 고른 줄 끝에 `check` Regular 20 `action.primary`, 스크린리더는 라디오) / `destructive`(로그아웃·계정 삭제: 본문색 600과 자기 아이콘 Regular, 화살표 없음).
* **`readonly`(결정 V122, #986 ①, 관문 답 2026-11-12 A):** 누를 수 없는 정보 줄입니다. 이름 왼쪽, 값 오른쪽(`value`와 같은 글자와 간격)이고 화살표, 눌림 표시, 터치 넓힘이 없습니다. 값은 줄 안쪽 폭의 절반까지 쓰고 넘치면 값 쪽이 오른쪽 맞춤으로 줄을 바꿉니다. 스크린리더는 버튼이 아닌 글자로, 이름 다음에 값을 이어 읽습니다. 지금 쓰는 곳은 미리보기를 이미 쓴 기기의 입력 정보 목록(`preview.used.input`, D117) 하나입니다.
  * 그 화면 배치: 상단 바 아래 `space.24`에 안내(`preview.used.notice`, `type.body.ui` `text.secondary`), 그 아래 `space.16`에 묶음 카드 하나(호칭, 생일, 태어난 시간, 성별, 출생지 순, 정보 수정과 같은 항목 순서), 맨 아래 고정 `primary-button`(저장하고 계속하기). 다시 입력 링크는 없습니다(D117). app 임시 구현(A125)과 같습니다.
* **화살표는 다른 화면이나 시트로 들어가는 줄(`navigate`, `value`)에만 둡니다(V58).** 누르면 바로 값이 바뀌는 줄은 `select`입니다.
* **앞 아이콘 `leading`(V58):** settings 화면 메뉴 줄에만, 20 Light 본문색, 글자와 사이 `space.12`. 스크린리더는 읽지 않습니다. 줄마다 아이콘(줄 이름 ARB 키 기준, `parts.leading.icons`):

  | 줄 | 아이콘 |
  | --- | --- |
  | 알림 시각 `settingsNotifyLabel` | `bell` |
  | 광고 제거 `settingsAdFreeLabel` | `prohibit` |
  | 언어 `settingsLanguageLabel` | `translate` |
  | 정보 수정 `profileEditBarTitle` | `user-circle` |
  | 계산 기준 `calcBasisBarTitle` | `globe-hemisphere-east` |
  | 로그인 수단 `settingsLoginMethodsLabel` | `key` |
  | 약관과 정책 `legalBarTitle` | `file-text` |
  | 문의하기 `settingsContactLabel` | `chat-circle-text` |
  | 로그아웃 `settingsLogoutLabel` | `sign-out` (Regular) |
  | 계정 삭제 `accountDeleteBarTitle` | `trash` (Regular) |

  메뉴 순서와 묶음은 IA를 따릅니다. 앞 아이콘만큼 이름 자리가 줄어 글자 수 상한을 다시 쟀습니다(`lengths.md` 4.0.0).
* **묶음 안내 `groupNote`(V50, #354 ③):** 묶음 전체에 걸리는 안내 문장은 카드 위 묶음 이름 자리에 둡니다(`type.caption.md` `text.secondary`, 좌우 16, 아래 8, 두 줄까지). 늘 보이고 누르지 않습니다. `profile-edit`는 생일·태어난 시간·성별·출생지 묶음 위에 `profile-edit.recalc.notice`를 둡니다.

* **알림 시트 상황별 안내(D157 ⑥, 결정 V150):** 설정의 알림 줄(`value`, `settingsNotifyLabel`)을 누르면 여는 시트(`sheet`)입니다. 시트 제목, 알림 켬 `toggle` 줄 묶음, `time-picker` `notify`, 아래 `primary-button` 저장은 지금 그대로이고, 이 기기 알림을 켜려 할 때의 상황만 아래처럼 보입니다. 새 컴포넌트는 없고 `notice-banner`(시트 안에서는 바탕 `fill.soft`)와 저장 버튼 글자 바꾸기(V50 `profile-edit`의 다시 시도와 같은 규칙)로 합니다. 시안 `design-aq4-splash`.

  | 상황 | 시트 제목 아래 | 저장 버튼 자리 | 누르면 |
  | --- | --- | --- | --- |
  | 켬, OS 권한 허용 | 없음 | 저장 `onboardingSave` | 등록하고 닫음(지금과 같음) |
  | 켬, OS 권한 미정 | 없음 | 저장 | OS 권한 창 먼저. 허용이면 등록, 거절이면 아래 "거절" |
  | 켬, OS 권한 거절(앱이 다시 물을 수 없음) | `notice-banner` `notify-denied`(`bell-slash`, `settings.notify.denied.body`) | 설정 열기 `settings.notify.denied.cta` | 기기의 이 앱 알림 설정을 엶 |
  | 거절 뒤 설정에서 허용하고 돌아옴 | 배너가 `disappear.seep`으로 빠짐 | 저장 글자, `loading` | 그 자리에서 등록을 이어 가고 성공하면 닫음 |
  | 기기 등록 실패 | `notice-banner` `error`(`warning-circle`, `settings.notify.register-failed`) | 다시 시도 `settingsNotifyRegisterFailedCta` | 등록 다시 시도(`loading`) |
  | 끔(권한과 상관없음) | 없음 | 저장 | 끔으로 저장하고 닫음 |

  * 켬과 고른 시각은 어느 상황에서도 그대로 남습니다. 끔으로 돌리면 배너가 빠지고 버튼은 저장으로 돌아갑니다. 거절이어도 끔 저장에는 안내가 나오지 않습니다(D156 ①: 켬과 꺼짐을 모두 시험).
  * OS가 미정과 거절을 구분해 주지 않는 기기(Android 13 이상, D157 근거)에서는 권한 요청 결과가 거절이면 거절 줄로 봅니다. 창이 떴는지와 상관없이 같은 모습입니다.
  * 설정에서 돌아왔는데 여전히 거절이면 모습이 그대로입니다. 배너와 버튼 글자가 바뀌는 것 말고는 움직임이 없고 햅틱도 없습니다.
  * 스크린리더: 배너는 지금처럼 `status`, `polite`로 나타날 때 한 번 읽힙니다. 버튼 이름은 보이는 글자 그대로입니다.
  * 상한: `lengths.md` "notice-banner 시트 안"(264px, 세 줄)과 "primary-button 시트 안"(272px) 행.

## offer-card

* 쓰는 화면: ad-free (D53·D54: 1개월 광고 제거권, 자동 갱신 아님)
* 카드(`bg.sheet`, `radius.lg`, 안쪽 20): Light 아이콘 28 → 주는 것 한 줄(`type.subtitle`) → 가격(`type.title`, 고정폭 숫자, `ad-free.offer.price`) → 확인 두 줄 `terms` → 구매 주 버튼(`ad-free.buy.cta`) → 구매 내역 조용한 버튼(`ad-free.history.cta`) → 약관·정책 안내(`type.caption.md`).
* 가격·기간·자동 갱신 아님 고지는 구매 버튼보다 위, 같은 카드 안에 둡니다.
* **확인 두 줄 `terms`(결정 V135, #1266):** 가격 아래 `space.8`, 줄 사이 `space.4`. 줄마다 `check` Regular 16 `action.primary`(글자 첫 줄에 맞춤) + `space.8` + `type.body.ui` `text.primary`. 첫 줄은 기간(`ad-free.offer.period`, 한 줄), 둘째 줄은 자동 결제 없음(`ui.ad-free.renewal`, 두 줄까지). Apple 결제 창이 기간 이용권을 "구독"으로 보여도 결제 전에 자동 결제가 없다는 점이 본문 크기로 먼저 보이게 합니다. 결제 창의 구독 표시를 설명하는 줄은 두지 않습니다(관문 답 2026-11-17 질문 4 B).
* **이용 중 표시 `owned`(결정 V135, #1266):** 구매 버튼 자리(위 `space.24`)에 요소 `unlock.mark`(열린 근거 표시, V111) 모양으로 둡니다. "사용 중"(`ui.purchase.status` `purchaseStatusActive`, `type.label.lg`, 글자를 `gradient.unlocked`로 칠함) → 위 `space.4`에 끝나는 날(`ad-free.status.remaining`, `type.title`, `text.primary`, 고정폭 숫자) → 위 `space.4`에 혜택 한 줄(`ui.ad-free.benefit`, `type.caption.lg` `text.secondary`, 두 줄까지, 비면 그리지 않음). 세로선은 `unlock.mark` `rule` 그대로 owned 왼쪽 밖 12에 2px이고(카드 안쪽 여백 안) 글자는 head와 같은 시작선입니다. 광고 제거권이 근거와 해석도 연다는 뜻을 열린 근거와 같은 표시로 잇습니다(관문 답 2026-11-17 질문 1 B). 이용 중에는 가격과 확인 두 줄을 그리지 않습니다(이용 중 연장 구매 없음, D53 ⑥).
* **구매 직후 한 번(`justPurchased`):** 이 화면에서 구매가 끝나 `active`가 되면 owned가 `appear.seep`으로 다 나타난 직후 head 문장에 `unlock.glint`가 한 번 지나갑니다(2600ms). 10초 반복은 없고, 화면에 다시 들어오거나 이미 이용 중으로 열면 없습니다. 동작 줄이기면 반짝임 없이 owned만 보입니다(관문 답 2026-11-17 질문 2 B).

| 상태 | 모습 |
| --- | --- |
| `available` | 확인 두 줄과 구매 버튼 보임 |
| `active` | 가격, 확인 두 줄, 구매 버튼 대신 `owned`(사용 중, 끝나는 날, 혜택 한 줄, `appear.seep`). 이 화면에서 산 직후만 head에 `unlock.glint` 한 번 |
| `purchasing` | 구매 버튼 점 숨쉬기 |
| `offline` | 구매 버튼 비활성, 화면 위 notice-banner `offline`. 구매 내역 버튼은 누를 수 있음(구매 내역 화면이 자기 `offline` 상태를 가짐) |
| `unavailable` | 상품 목록이 빔(스토어 상품 전, 지역 미지원 등, app A126). 오류가 아닌 정상 상태입니다. 카드, 아이콘, 주는 것 한 줄은 그대로 두고 가격, 확인 두 줄, 구매 버튼 자리에 안내 한 줄(`ad-free.unavailable.body`, `type.body.ui` `text.secondary`, 위 `space.16`, 2줄까지). 구매 내역과 약관 안내 그대로. 경고 아이콘, 다시 시도, 배너 없음. 이용 중이면 `active`가 먼저이고 안내는 없습니다(IA `ad-free` `empty`, 관문 답 2026-11-12 A, 결정 V123) |

* 구매 내역 버튼은 상태와 관계없이 늘 보입니다. 따로 누르는 구매 복원 버튼은 없습니다(D88 ②). 구매가 끝나면 햅틱 light.
* 빨간색·카운트다운·과장 표시를 쓰지 않습니다. 구매 직후 반짝임은 한 번뿐이고 축하 효과, 색종이, 소리는 없습니다. 문구는 writing(슬롯 `ad-free.*`, `ui.ad-free.*`, #1267).

## purchase-row

* 쓰는 화면: purchase-history
* 산 상품의 구매 한 건입니다(D88 ②, #502, 결정 V45). 누르지 않는 줄입니다.
* 줄들은 카드 한 장(`bg.sheet`, `radius.lg`, 좌우 안쪽 `space.16`)에 담습니다. 줄은 위아래 `space.16`이고, 줄과 줄 사이에만 `list.divider`를 긋습니다(V58). 카드 좌우 안쪽 16 안에서 선을 더 들이지 않아 선은 글자 폭과 같습니다(`insetX` 0, 결정 V135).

| 부품 | 모습 |
| --- | --- |
| `product` | 산 상품 이름. `type.subtitle`, `text.primary`. 문구는 writing이 상품 id마다 둔 키(`ui.purchase.product` `purchaseProduct*`, 줄바꿈하므로 글자 수 상한 없음), 없으면 스토어의 현지화된 이름. 넘치면 말줄임 없이 다음 줄로 감음 |
| `status` | 오른쪽, `product` 첫 줄과 세로 가운데, 최대 폭 100(사이 `space.12`, 아이콘이 들어가 V135에서 80 → 100, 글자 자리는 그대로 64). 낱말은 `ui.purchase.status` `purchaseStatus*`. 사용 중이면 채운 알약(`action.primary` 바탕, `action.on-primary` 글자 `type.label.md` 600, 좌우 8 위아래 2, 앞에 `seal-check` Fill 옆 글자 크기 + `space.4`, 결정 V135), 대기·만료·환불은 바탕 없는 `type.label.md` `text.secondary`. 낱말은 상품 종류에 따라 다를 수 있음 |
| `meta` | `product` 아래 `space.4`. `type.caption.lg`, `text.secondary`, 고정폭 숫자. 두 줄입니다: 구매일 줄(`purchaseMetaPurchased`, 기기 locale의 짧은 날짜) 아래 `space.2`에 사용 기간 줄(`purchaseMetaPeriod`). 한 줄에 구분 글자로 잇지 않습니다(W44, 결정 V47). 문구는 `ui.purchase.meta`. 사용 기간이 없는 상품은 구매일 줄만 |

* 순서는 server가 준 순서 그대로입니다(최근 구매가 위).
* 사용 기간은 server가 준 구간 그대로입니다. 합치기로 옮겨 온 구매는 이 계정에서 쓰는 구간만 오므로 구매일이 사용 기간 시작보다 이를 수 있습니다. 대기 구매와 같습니다.
* 합치기 출처나 산 계정은 표시하지 않습니다(D88 ②).
* 강조는 "사용 중" 채운 알약 하나입니다(목록에서 채운 것은 이것뿐). 빨간색·카운트다운을 쓰지 않습니다.
* `loading`: `skeleton` bone 세 줄(상품 이름 줄 + 구매일 줄 + 사용 기간 줄).
* 스크린리더는 한 줄을 한 덩어리로 "상품 이름, 상태, 구매일, 사용 기간" 순서로 읽습니다.

### purchase-history 화면 배치

1. app-bar(`purchase-history.bar.title`)
2. 위 `space.12`에 `purchase-row` 묶음 카드
3. `purchase-history.missing.notice`: 위 `space.16`, `type.caption.lg`, `text.secondary`, 좌우 안쪽 `space.4`. 목록이 있든 비었든(`empty`) 늘 보입니다. 결제했는데 목록에 없을 수 있기 때문입니다. `loading`·`error`·`offline`에서는 `stateMap` 화면만 보이고 이 안내는 없습니다.

* `empty`: 화면 상태 대응표(`stateMap`)대로 `empty-state`입니다. 아이콘은 Phosphor `receipt`, 문장은 `purchase-history.empty.body`이고 주 버튼은 없습니다. `missing.notice`는 그 문장 아래 `space.16`에 두고 **`empty-state` 문장처럼 가운데 맞춤**입니다(좌우 안쪽 `space.4` 없이 문장과 같은 폭, 누르면 `contact`로 가는 자리도 같은 가운데, 결정 V128, #1136). 목록이 있을 때는 위 3번처럼 왼쪽 맞춤 그대로입니다.
* `loading`·`error`·`offline`은 `stateMap` 그대로입니다. 들어갈 때 결제 기록을 다시 불러오는 동안(D88 ②)이 `loading`입니다.
* 입구는 지금 `ad-free`의 구매 내역 버튼뿐입니다. 상품이 둘 이상이 되면 설정에도 둡니다(D88 ②).
