# 신년 리포트 토스판 앱 Implementation Plan

> **agentic worker에게:** REQUIRED SUB-SKILL: 이 plan을 task 단위로 구현하려면 suberpower:subagent-driven-development 또는 suberpower:executing-plans를 사용하세요. Step은 추적을 위해 checkbox(`- [ ]`) 문법을 사용합니다.

**Goal:** 토스 미니앱에서 신년 리포트를 사고, 끊겨도 이어 받고, 다시 볼 수 있게 합니다.

**Architecture:** `web/toss/`의 React 앱. 구매 순서는 화면과 토스 SDK를 모르는 순수 코드로 두고, 토스와 server는 인터페이스 뒤에 진짜와 가짜를 둡니다.

**Tech Stack:** TypeScript, React 19, Vite 8, react-router 8(hash), `@apps-in-toss/web-framework` 3.x, Vitest, Playwright. 판은 설치할 때 `minimumReleaseAge`를 지키는 최신으로 고정합니다.

**Spec:** [`../specs/2026-12-29-toss-new-year-report-design.md`](../specs/2026-12-29-toss-new-year-report-design.md)

## 두 묶음
| 묶음 | Task | 시작할 수 있는 때 |
| --- | --- | --- |
| **가. 화면과 상관없는 것** | 1~5 | 사용자가 시작하라고 하면 |
| **나. 화면** | 6~9 | design 명세(#1907)가 정해진 뒤. 8은 server #1918 계약도 필요 |
| **다. 올리기** | 10 | `appName`과 상품 id(E31), writing 원고, server staging |

## Global Constraints
* `pnpm build`(배포가 쓰는 명령)는 지금처럼 랜딩과 셀프 테스트만 만듭니다. `deploy-web.yml`은 고치지 않습니다.
* `@toss/tds-*`를 넣지 않습니다. 토스 SDK import는 `web/toss/src/toss/`에서만 합니다.
* `src/report/`는 `src/toss/`, `src/purchase/`, `src/api/`를 import하지 않습니다.
* 가격 숫자를 어디에도 적지 않습니다(D74). 화면 글자에 긴 대시, 범위 대시, 가운뎃점이 없습니다(D93).
* 인증 코드, 토큰, 이름, 생년월일을 로그와 오류 글에 넣지 않습니다. `any`를 쓰지 않습니다.
* 콘솔 등록, 묶음 올리기, 검토 요청은 사용자 확인 없이 하지 않습니다.

## Review Focus
1. 지급은 기록됐는데 앱이 꺼짐 → 다시 열면 돈을 더 내지 않고 이어짐 (Task 4)
2. 지급 확인이 25초를 넘김 → `false`를 돌려주고, 늦게 온 성공이 화면을 바꾸지 않음 (Task 4)
3. 결제 버튼을 빠르게 두 번 누름 → 주문은 하나 (Task 4)
4. 기기를 바꿔 저장된 입력이 없음 → 다시 입력받고 티켓을 씀 (Task 4)
5. 토큰이 만료된 채 지급 콜백이 옴 → 코드를 새로 받아 한 번 다시 하고 지급됨 (Task 3)

---

## 가. 화면과 상관없는 것

### Task 1: 앱 뼈대와 검사 나누기
**Files:**
- Create: `web/toss/{package.json,index.html,vite.config.ts,vitest.config.ts,tsconfig.json,apps-in-toss.config.ts}`, `web/toss/src/main.tsx`, `web/toss/src/check/dist.ts`, `web/toss/test/check-dist.test.ts`
- Modify: `web/pnpm-workspace.yaml`, `web/package.json`, `web/vitest.config.ts`, `web/eslint.config.js`, `web/scripts/{scope.ts,scope.test.ts,run-scoped.sh}`, `.github/workflows/web.yml`

**Interfaces:**
- Produces: `scopeOf(changed: readonly string[]): readonly Unit[]`, `type Unit = "site" | "social" | "toss"`. 명령 출력은 빈칸으로 나눈 단위 이름이고, 바뀐 것이 없으면 `none`, 모두면 `all`
- Produces: `checkDist(dir: string): string[]`(문제 목록, 없으면 빈 배열)

- [ ] **Step 1:** `scope.test.ts`에 실패하는 시험을 더합니다: `web/toss/src/a.ts` → `["toss"]`, `web/toss/a.ts`와 `web/site/a.ts` → `["site", "toss"]`, `web/packages/tokens/src/a.ts` → 셋 모두, `docs/identity/design/tokens/a.json` → 셋 모두, `web/packages/site-kit/src/a.ts` → 셋 모두. 기존 사례는 새 반환 모양으로 옮깁니다.
- [ ] **Step 2:** `scope.ts`와 `run-scoped.sh`를 고칩니다. `run-scoped.sh`는 단위마다 `pnpm <검사>:<단위>`를 차례로 부르고, `all`이면 `pnpm <검사>`와 `pnpm <검사>:toss`를 부릅니다. `pnpm test`는 workspace 전체라 `all`에서 `test:toss`를 따로 부르지 않습니다.
- [ ] **Step 3:** 앱을 만들고 `test:toss`, `build:toss`, `e2e:toss`를 더합니다. `build:toss`는 `vite build`, `ait build`, `checkDist` 순서입니다. `appName`은 `TOSS_APP_NAME`, 없으면 `myungli-local`입니다. **로그인과 등록 없이 `ait build`가 되는지 여기서 확인**하고, 안 되면 `vite build`만 CI에 넣고 이유를 이 plan에 적습니다.
- [ ] **Step 4:** `checkDist`: 가짜 구현의 표식 문자열 `__TOSS_FAKE__`, 스토어 주소(`apps.apple.com`, `play.google.com`), `myungli-diary.app` 링크(server 주소 `api*.` 제외), `<iframe`, D93 글자가 있으면 문제로 냅니다. 항목마다 걸리는 시험과 깨끗한 묶음의 시험을 씁니다.
- [ ] **Step 5:** `eslint.config.js`의 `no-restricted-imports`로 Global Constraints의 import 방향을 막습니다. 어긴 줄을 잠깐 넣어 lint가 실패하는 것을 확인하고 뺍니다.
- [ ] **Step 6:** `web.yml`은 바뀐 범위 명령을 그대로 쓰므로 `WEB_SCOPE` 비교(`!= 'all'`)와 전체 실행만 맞춥니다. `actionlint`를 통과시킵니다.
- [ ] **Step 7:** 확인: `pnpm build` 뒤 `site/dist`와 `social/dist`의 파일 목록과 sha256이 고치기 전과 같습니다. `pnpm lint && pnpm typecheck && pnpm test`, `pnpm build:toss` 통과. Commit.

### Task 2: 토스 연결부
**Files:** Create `web/toss/src/toss/{port.ts,real.ts,fake.ts,errors.ts}`, `web/toss/test/toss-{errors,fake}.test.ts`

**Interfaces:**
```ts
export type PurchaseFailure =
  | "canceled" | "pending" | "not-granted" | "store-verification"
  | "unsupported-environment" | "unknown";
export type PurchaseResult = { ok: true; orderId: string } | { ok: false; reason: PurchaseFailure };
export interface Product { sku: string; displayName: string; displayAmount: string }

export interface TossPort {
  authCode(): Promise<string>;
  /** 구매와 이어 주기에 필요한 기능이 모두 있는지 */
  canPurchase(): boolean;
  products(): Promise<readonly Product[]>;
  purchase(sku: string, grant: (orderId: string) => Promise<boolean>): Promise<PurchaseResult>;
  pendingOrders(): Promise<readonly { orderId: string; sku: string }[]>;
  completeGrant(orderId: string): Promise<void>;
  storage: { get(key: string): Promise<string | null>; set(key: string, value: string): Promise<void>; remove(key: string): Promise<void> };
  share(text: string): Promise<void>;
  saveFile(file: { base64: string; name: string; mimeType: string }): Promise<void>;
  updateApp(): Promise<void>;
}
```

- [ ] **Step 1:** `purchaseFailure(error: unknown): PurchaseFailure`의 시험: spec 5절 오류 표의 코드마다 하나씩. `TOSS_SERVER_VERIFICATION_FAILED`와 `PRODUCT_NOT_GRANTED_BY_PARTNER` → `not-granted`, `KOREAN_ACCOUNT_ONLY`와 `INVALID_USER_ENVIRONMENT` → `unsupported-environment`, 코드가 없거나 모르는 값 → `unknown`.
- [ ] **Step 2:** `real.ts`를 만듭니다. `purchase`는 성공이든 실패든 SDK가 준 정리 함수를 한 번 부릅니다. SDK가 `undefined`를 주는 조회(낮은 앱 버전)는 빈 목록으로 바꾸지 않고 `canPurchase()`가 미리 거릅니다.
- [ ] **Step 3:** `fake.ts`는 시나리오를 받습니다: `success`, 실패 이유 여섯, `closed-before-grant`(결제만 되고 콜백이 오지 않음), `closed-after-grant`(콜백 뒤 결과가 오지 않음). 지급 콜백이 `false`면 주문이 덜 끝난 목록에 남습니다. 시나리오마다 시험 하나.
- [ ] **Step 4:** 로컬 화면을 devtools로 열어 `real.ts`의 상품 조회와 모의 결제가 이 인터페이스로 도는 것을 확인하고, 다른 점이 있으면 가짜를 맞춥니다. Commit.

### Task 3: server 연결부
**Files:** Create `web/toss/src/api/{port.ts,http.ts,fake.ts,session.ts}`, `web/toss/test/{session,http}.test.ts`

**Interfaces:**
```ts
export type ReportStatus = "making" | "ready" | "failed" | "refunded";
export interface Ticket { id: string; contentId: string; usedAt: string | null }
export interface ReportSummary { number: string; name: string; birth: Birth; status: ReportStatus; createdAt: string }
export type ConfirmResult = "granted" | "refunded" | "not-found" | "retry";

export interface ContentApi {
  confirmOrder(orderId: string, signal: AbortSignal): Promise<ConfirmResult>;
  unusedTickets(): Promise<readonly Ticket[]>;
  createReport(input: { ticketId: string; name: string; birth: Birth }): Promise<ReportSummary>;
  retryReport(number: string): Promise<ReportSummary>;
  report(number: string): Promise<{ summary: ReportSummary; body: unknown }>;
  reports(): Promise<readonly ReportSummary[]>;
  deleteReport(number: string): Promise<void>;
}
export function createSession(authCode: () => Promise<string>, exchange: (code: string) => Promise<Token>): { token(): Promise<string>; expire(): void };
```
- Consumes: Task 5의 `Birth`(Task 5를 먼저 해도 됩니다)
- server #1906의 경로: `POST /v1/content/toss/session`, `POST /v1/content/orders`, `GET /v1/content/tickets`. 리포트 경로는 #1918 계약이 오기 전까지 가짜만 둡니다.

- [ ] **Step 1:** `session` 시험: 동시에 셋이 `token()`을 불러도 코드는 한 번만 받음, 만료 1분 전이면 새로 받음, 교환 실패는 저장하지 않고 다음 호출이 다시 함.
- [ ] **Step 2:** `http` 시험: 401이면 토큰을 버리고 한 번만 다시 함, 두 번째 401은 오류, `order.pending`(409) → `retry`, `order.refunded` → `refunded`, `order.not_found` → `not-found`, 오류 글에 토큰과 본문이 없음.
- [ ] **Step 3:** 구현합니다. 가짜는 주문, 티켓, 리포트를 메모리에 두고 리포트 만들기에 걸리는 시간과 실패를 고를 수 있습니다. Commit.

### Task 4: 구매와 이어 주기
**Files:** Create `web/toss/src/purchase/{grant.ts,restore.ts,flow.ts,draft.ts}`, `web/toss/test/purchase-{grant,restore,flow}.test.ts`

**Interfaces:**
```ts
export const GRANT_LIMIT_MS = 25_000;
export function grantOrder(api: ContentApi, orderId: string, limitMs?: number): Promise<boolean>;
export function restoreOrders(toss: TossPort, api: ContentApi): Promise<{ granted: number; failed: number }>;
export type StartResult =
  | { kind: "report"; report: ReportSummary }
  | { kind: "canceled" } | { kind: "resume-later" } | { kind: "update-app" }
  | { kind: "failed"; reason: PurchaseFailure };
export function startReport(deps: { toss: TossPort; api: ContentApi }, input: { sku: string; name: string; birth: Birth }): Promise<StartResult>;
export function sameBirthReports(reports: readonly ReportSummary[], birth: Birth): readonly ReportSummary[];
```

- [ ] **Step 1: `grantOrder` 시험:** `granted` → `true`. `retry`는 1초, 2초, 4초 간격으로 다시 하다가 상한에 닿으면 `false`. `not-found`, `refunded` → 바로 `false`. 상한을 넘기면 요청을 끊고(`signal`) `false`.
- [ ] **Step 2: `restoreOrders` 시험:** 주문 셋 중 가운데가 실패해도 나머지 둘을 지급하고 `{ granted: 2, failed: 1 }`. server에는 이미 있고 토스에만 알리지 못한 주문은 `completeGrant`만 되고 티켓이 늘지 않음. `confirmOrder`가 `granted`가 아니면 `completeGrant`를 부르지 않음.
- [ ] **Step 3: `startReport` 시험:**
  - 쓰지 않은 티켓이 없고 `canPurchase()`가 거짓이면 결제하지 않고 `update-app`. `restoreOrders`도 이때는 토스를 부르지 않고 `{ granted: 0, failed: 0 }`
  - 쓰지 않은 티켓이 있으면 결제하지 않고 그 티켓으로 만듦
  - 결제 전에 입력을 저장하고, 리포트가 생긴 뒤 지움. `canceled`와 `unsupported-environment`에도 지움. 결제됐을 수 있는 `resume-later`, `pending`, `store-verification`, `unknown`에는 남김
  - `not-granted`와 `unknown`이면 `restoreOrders`를 한 번 한 뒤, 티켓이 생겼으면 리포트를 만들고 아니면 `not-granted`는 `resume-later`, `unknown`은 `failed`
  - 끝나기 전에 다시 부르면 새 주문 없이 같은 Promise를 돌려줌
  - 결제는 됐는데 `createReport`가 실패하면 `resume-later`이고 티켓은 그대로
- [ ] **Step 4: 가짜의 `closed-before-grant`, `closed-after-grant`로** 앱을 새로 연 것처럼 다시 시작해, 두 경우 모두 결제 한 번과 리포트 한 편으로 끝나는 시험을 씁니다. 저장된 입력이 없을 때 티켓이 남아 있는 것도 봅니다.
- [ ] **Step 5: `sameBirthReports` 시험:** 이름만 다르면 같은 사주, 시간 모름과 00:00은 다른 사주, 지운 것과 환불된 것은 빼기.
- [ ] **Step 6:** 구현하고 통과를 확인한 뒤 Commit.

### Task 5: 사주 입력 값
**Files:** Create `web/toss/src/birth/{types.ts,validate.ts}`, `web/toss/test/birth.test.ts`

**Interfaces:**
```ts
export interface Birth {
  calendar: "solar" | "lunar"; date: string; isLeapMonth: boolean;
  time: { status: "known"; value: string } | { status: "unknown" };
  gender: "male" | "female"; timezone: string;
  place: { status: "skipped" } | { status: "city"; cityId: string };
}
export type BirthProblem = "name-empty" | "name-too-long" | "date-invalid" | "date-out-of-range" | "leap-month-on-solar" | "time-invalid" | "gender-missing";
export function validateBirth(form: BirthForm): { ok: true; name: string; birth: Birth } | { ok: false; problems: readonly BirthProblem[] };
```
모양은 server `openapi.yaml`의 `Birth`와 같습니다. 날짜 범위는 server `internal/profile/validate.go`의 `supportedFrom`(1900-01-31), `supportedTo`(2099-12-31)를 옮기고 출처를 주석에 적습니다. 이름 길이 상한은 #1918 계약에서 받고, 그 전에는 10자입니다.

- [ ] **Step 1:** 시험: 2월 30일, 2023-02-29(없는 날), 2024-02-29(있는 날), 범위 양 끝과 그 바깥 하루씩, 양력에 윤달, 음력 30일(형식만 보고 server 판정에 맡김), 시간 24:00, 앞뒤 빈칸만 있는 이름, 이모지가 든 이름의 글자 수.
- [ ] **Step 2:** 구현, 통과, Commit.

## 나. 화면 (design 명세가 정해진 뒤)
이 묶음은 파일과 끝나는 조건만 정합니다. 명세가 오면 이 절을 step까지 채우고 시작합니다.

### Task 6: 첫 화면, 입력, 구매 전 확인
**Files:** `web/toss/src/screens/{Home,BirthInput,Confirm}.tsx`, `src/ui/`(입력 부품), `src/copy/`, `web/toss/e2e/purchase.spec.ts`
- 끝나는 조건: 첫 화면이 인증과 server를 기다리지 않고 그려짐. 토스 가격이 오기 전에는 결제 버튼이 닫혀 있음. 같은 사주가 있으면 이미 산 리포트가 먼저 보임. 보관 기한(2029년 2월 4일)이 결제 버튼보다 위에 있음. 390폭과 320폭, 글자 확대 200%에서 잘리지 않음. 화면 읽기 프로그램이 입력의 이름과 오류를 읽음.

### Task 7: 만드는 중, 결제 뒤 상태, 목록
**Files:** `web/toss/src/screens/{Making,Resume,ReportList}.tsx`, `web/toss/e2e/{resume,list}.spec.ts`
- 끝나는 조건: spec 5절 "이어 주기" 표의 다섯 줄과 "오류" 표의 줄마다 e2e 하나. 리포트에서 뒤로 가면 결제가 아니라 목록이나 첫 화면. 들어오자마자 뜨는 창이 없음. 지우면 목록에서 사라지고 다시 열리지 않음.

### Task 8: 리포트 본문
**Files:** `web/toss/src/report/`, `web/toss/src/screens/Report.tsx`, `web/toss/e2e/report.spec.ts`
- 앞서 필요한 것: #1918의 응답 계약. `ContentApi.report`의 `body: unknown`을 계약에서 만든 타입으로 바꿉니다.
- 끝나는 조건: 아홉 항목이 견본 응답으로 그려짐. 항목 하나씩 빼도 나머지가 그대로. 모르는 항목이 와도 깨지지 않음. 리포트 번호가 보임. "나"의 리포트와 다른 사람의 리포트에서 이름이 맞음.

### Task 9: 저장과 공유, 진짜 server 연결
**Files:** `web/toss/src/report/export/`, `web/toss/src/api/http.ts`, `web/toss/e2e/share.spec.ts`
- 앞서 필요한 것: 내려받기 파일의 형식(design, 사용자 결정).
- 끝나는 조건: 공유 글과 그림에 이름과 생년월일이 없음. 저장에 실패하면 이유를 말함. staging server로 사용자 확인부터 리포트 읽기까지 됨(CORS 포함).

## 다. 올리기

### Task 10: 묶음 올리기와 기기 확인
**Files:** `web/toss/scripts/release-check.ts`, `web/toss/README.md`
- `release-check`는 `TOSS_APP_NAME`이 없거나 `myungli-local`일 때, 임시 문구가 남았을 때, server 주소가 https가 아닐 때, `checkDist`에 문제가 있을 때 거절합니다. 거절마다 시험을 씁니다.
- 올리기 전에 `kind:prep` Issue로 사용자 확인을 받습니다. 넣을 것: 앱 영문 id(바꿀 수 없음), 상품 등록(여러 번 사는 상품), API 키 자리(D98), **QR 시험은 실제 결제라는 것**.
- 기기 확인: spec 7절 "진짜 토스 앱에서만 알 수 있는 것" 넷, 출시 점검표의 접속, 내비게이션 바, 인앱 결제 항목 전부. iOS와 Android 각각.

## 함께 고칠 문서
Task 1의 PR에서 `web/CLAUDE.md`에 토스판을 더하고 끝난 "현재 상태" 항목을 지웁니다(D160). 새로 읽는 계약 파일이 생기면 `scope.ts`에 더하고 지휘에게 `tools/drift/units.sh` 반영을 요청합니다.
