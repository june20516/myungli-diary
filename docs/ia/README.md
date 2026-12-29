# MVP 화면 목록 (IA)

> 이 문서와 [`screens.json`](screens.json)의 내용이 다르면 **`screens.json`이 기준**입니다.

MVP 화면, 목적, 경로, 상태, 문장 슬롯, 컴포넌트를 정한 계약입니다(D39·D51). 설계 근거는 [IA spec](../specs/2026-10-11-ia-design.md)에 있습니다. 화면별 상세는 `screens.json`에서 봅니다.

## 표면별 IA 파일 (D146)

IA는 형식과 검사 도구를 하나로 두고, 보이는 표면마다 파일을 나눕니다. 읽는 단위가 자기 파일만 보게 해서 계약 변경 검사(drift)가 필요한 곳에만 돌게 하려는 것입니다.

| 파일 | 표면 | 읽는 쪽 |
| --- | --- | --- |
| `screens.json` | 앱, server가 내주는 페이지(지원, 법적 문서, Apple 복귀) | app, server, writing, design |
| `site.json` | 랜딩(`myungli-diary.app`), social(`social.myungli-diary.app`, WB2) | web, writing |
| `toss.json` | 토스 앱 안의 신년 리포트(D164) | web, writing, design |
| `admin.json` | 어드민(WB3에서 만듦) | web |

* 형식(최상위 `version`, `tabs`, `components`, `screens`)과 화면, 슬롯 규칙은 모두 같습니다.
* 화면 id와 슬롯 id는 파일 사이에서도 유일합니다. 문서 검사(`tools/docs-check`)가 겹침을 막습니다.
* 이 폴더 바로 아래의 `.json`은 모두 IA 파일로 검사합니다(하위 폴더는 보지 않음). IA가 아닌 JSON(예: 스키마)은 하위 폴더에 둡니다.
* 다른 파일의 화면으로 가는 이동은 `exits`에 넣지 않고 화면 `purpose`에 밖으로 나가는 링크로 적습니다.

## 탭 구조 (D48)

| 탭 | 첫 화면 | 맡는 일 |
| --- | --- | --- |
| 오늘 | `today` | 오늘 일진 풀이, 일기 쓰기 입구 |
| 달력 | `calendar` | 길흉과 일정. 일기와 1:1로 대응하지 않습니다 |
| 일기 | `diary-list` | 일기 보관함과 태그 모아보기 |
| 나 | `my-saju` | 나의 사주와 설정 |

## 시작과 로그인 (D50)

로그인 전에는 `welcome`, 온보딩 입력, `birthplace`, `calc-basis`(출생지 화면에서, D71), `preview`, `login`, `login-review`(심사원만, D165), `consent`, `legal`, `force-update`만 볼 수 있습니다. 첫 풀이를 먼저 보여주고 저장할 때 로그인을 받습니다. 동의 화면에서 그만두었거나 사주를 저장하기 전에 그만둔 계정은 다시 들어올 때 빠진 단계로 갑니다(D90 ③).

```mermaid
flowchart LR
  launch --> welcome
  launch -->|로그인 상태| today
  launch -->|버전 낮음| force-update
  welcome --> onboard-call --> onboard-birth --> onboard-time --> onboard-gender
  onboard-gender --> preview
  onboard-gender -->|기기 지역이 한국 밖| birthplace --> preview
  preview -->|저장하고 계속하기 / 공유| login
  welcome -->|이미 계정이 있어요| login
  login -->|필수 동의 없음| consent
  login -->|심사용 숨은 동작| login-review
  login-review -->|로그인 성공| today
  consent -->|미리보기를 거침| notify-ask --> ad-consent --> today
  consent -->|미리보기 없이 옴| onboard-call
  login -->|동의했지만 사주 없음, 미리보기를 거침| notify-ask
  login -->|동의했지만 사주 없음, 미리보기 없이 옴| onboard-call
  launch -->|로그인 상태, 필수 동의 없음| consent
  launch -->|로그인 상태, 사주 없음| onboard-call
  login -->|사주가 저장된 계정| today
  login -->|사주가 저장된 계정, 이 기기 알림 미정| notify-ask
  login -->|사주가 저장된 계정, 이 기기가 광고 동의에서 정할 것이 남음| ad-consent
  notify-ask -->|광고 동의에서 정할 것이 없음| today
  launch -->|로그인 상태, 이 기기 알림 미정| notify-ask
  launch -->|로그인 상태, 이 기기가 광고 동의에서 정할 것이 남음| ad-consent
```

## 일기 입구 세 곳 (D49·D83)

일기는 하루에 여러 편 쓸 수 있습니다(D83). 쓰는 입구는 언제나 새 일기를 열고, 이미 쓴 일기는 일기 줄에서 엽니다. 한 날짜에 살아 있는 일기는 10편까지이고, 10편을 채운 날의 쓰는 입구는 누를 수 없습니다(D83 ②).

```mermaid
flowchart LR
  today -->|가이드 질문 카드| diary-edit
  diary-list -->|일기 쓰기, 날짜 고르기| diary-edit
  day-sheet -->|날짜 일기 쓰기| diary-edit
  today -.->|오늘 쓴 일기 줄| diary-view
  day-sheet -.->|그날 일기 줄| diary-view
  diary-list -.->|일기 누름| diary-view
  diary-edit -->|저장| diary-view
```

## 로그인 수단과 계정 합치기 (D82, D85)

한 계정에 카카오·LINE·Google·Apple을 여러 개 연결할 수 있습니다. 이메일로 계정을 잇지 않고, 사용자가 로그인 수단 화면에서 직접 붙입니다. 다른 계정에 연결된 인증 수단은 붙이지 않습니다. 다른 계정의 기록을 가져오려면 별도 입구인 계정 합치기를 씁니다. 합치기에서 남는 계정은 언제나 지금 계정이고, 프로필(사주 정보·호칭·설정)은 둘 중 고르며, 기록과 구매는 옮기고, 그 계정과 인증 수단은 지웁니다. 용어는 D85 ①입니다.

```mermaid
flowchart LR
  settings -->|로그인 수단| login-methods
  login-methods -->|계정 합치기| account-merge
  account-merge -->|합치기 완료 / 합치지 않기| login-methods
```

## 고치는 절차

* `screens.json`은 지휘 세션만 고칩니다. writing이나 design이 슬롯·컴포넌트를 새로 만들거나 빼야 하면 `to:root` Issue로 요청합니다.
* 슬롯 내용(목적, 문장 유형, 어미, 길이)은 writing이, 컴포넌트 생김새는 design이 정합니다. IA는 id, 자리, 한 줄 역할만 정합니다.
* **ui 문구를 IA 슬롯으로 둘지(D77):** 화면 제목, 그 화면에서 사용자가 읽는 문장(본문·안내·빈 상태·그 화면만의 오류·확인 창·결과 toast), 화면의 주 동작 버튼(저장·지우기 등, 출구가 되는 글자 버튼 포함), 모든 `content` 문장은 IA 슬롯입니다. 아이콘 버튼의 접근성 라벨, 컴포넌트 안의 작은 라벨, 글자 없는 틀(`#{tag}`, 날짜 서식), 여러 화면이 같이 쓰는 공통 낱말·오류 코드 문구는 IA 밖이고, writing이 `ui.*` 슬롯(W22)에 app ARB 키 이름으로 둡니다. app이 임시 문구를 writing에 요청하면 지휘가 이 기준으로 IA 슬롯감을 골라 IA에 더합니다.
* `app-bar`가 있는 화면은 app-bar 제목 자리로 `<화면 id>.bar.title` ui 슬롯을 둡니다. 화면의 `title` 필드는 문서용 한국어 이름이고, 화면에 보이는 제목은 이 슬롯의 원고입니다(#200).
* 화면의 `components`에는 그 화면의 내용 컴포넌트만 적습니다. 상태 컴포넌트(`skeleton`, `error-state`, `empty-state`, `notice-banner`)는 화면의 `states`에 따라 붙으며, 따로 적은 곳은 상태와 별개로 내용에 쓰는 경우입니다.
* 화면 id를 바꾸거나 지우거나, 슬롯·컴포넌트를 빼거나 id를 바꾸면 `version`을 올리고 app·writing·design·server에 `kind:request` Issue를 보냅니다(D78). 추가만 할 때는 올리지 않습니다.
* **슬롯을 더할 때의 순서:** writing·server·app·design workflow의 writing 원고 검사(`mlw check`)는 mode와 상관없이 돌고, IA 슬롯을 담는 writing 슬롯이 없으면 `ia.uncovered` 오류로 그 단위의 모든 PR을 막습니다. 그래서 IA에 슬롯을 더하는 PR을 병합하기 전에 writing에 `blocking` `kind:request`를 보내고, writing이 IA PR 병합 직후 **키 없는 슬롯 틀**(`slot.empty_keys`는 warn)을 먼저 넣게 합니다. 원고는 그 뒤에 씁니다(PR #390 → #394에서 세 단위가 막힌 뒤 정함).
* 형식 규칙은 spec §5에 있고, `python3 -I tools/docs-check/docs_check.py .`가 검사합니다.
