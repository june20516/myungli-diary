# 콘텐츠, 티켓, 리포트와 토스 연결 Implementation Plan

> **agentic worker에게:** REQUIRED SUB-SKILL: 이 plan을 task 단위로 구현하려면 suberpower:subagent-driven-development 또는 suberpower:executing-plans를 사용하세요.

**Goal:** 토스 미니앱 사용자가 결제하면 콘텐츠 티켓을 받고, 그 티켓으로 리포트가 생기는 저장 구조와 REST를 만듭니다.

**Architecture:** 새 패키지 `internal/toss`는 mTLS HTTP 클라이언트만, `internal/report`는 구매자, 주문, 티켓, 리포트의 규칙과 DB만 맡습니다. `internal/httpapi`가 둘을 계약에 잇습니다. 리포트 REST와 조합은 #1918입니다.

**Tech Stack:** Go, PostgreSQL 17(goose, sqlc), oapi-codegen, testcontainers, Terraform

**Spec:** [`../specs/2026-12-29-content-ticket-toss-design.md`](../specs/2026-12-29-content-ticket-toss-design.md)

## Global Constraints

* 기존 로그인, 광고 제거권, 앱 계정 API의 동작은 바뀌지 않습니다. 계약은 더하기만 합니다(S93, D138).
* 인증 코드, 식별키, 토큰, 사주 정보, 이름은 로그와 오류 문구에 남기지 않습니다.
* 가격은 코드, 시험, 문서에 적지 않습니다(D74).
* 주문 확인 전체 상한 12초, 토큰 1시간, 환불 재확인 간격 24시간, 환불 뒤 지우기 30일, 주문 없는 구매자 30일, 주문 기록 5년.
* 콘텐츠 `new-year-2027`의 지울 시각은 `2029-02-04T00:00:00+09:00`입니다.
* `TOSS_*` 값이 없는 환경은 기존과 똑같이 시작하고 토스 경로만 503입니다.

## Review Focus

* 같은 주문을 동시에 확인: 티켓 한 장, 모두 성공 응답 (Task 2)
* 식별키는 맞지만 남이 산 주문: 주문이 없는 것과 같은 응답 (Task 4)
* 토스가 HTTP 200과 `resultType: FAIL`로 답함: 성공으로 보지 않음 (Task 3)
* 환불 재확인이 통신 오류로 실패: 리포트를 닫지 않음 (Task 4)
* 구매자 토큰을 앱 계정 API에 씀, 그 반대: 둘 다 401 (Task 1)

---

### Task 1: 구매자 토큰

**Files:** Modify `internal/auth/token/access.go` / Create `internal/auth/token/buyer.go`, `buyer_test.go`

**Interfaces:**
- Produces: `const BuyerTTL = time.Hour`, `func (i *AccessIssuer) IssueBuyer(buyerID uuid.UUID) (string, time.Time, error)`, `func (i *AccessIssuer) VerifyBuyer(raw string) (uuid.UUID, error)`. 오류는 `ErrAccessExpired`, `ErrAccessInvalid`를 그대로 씁니다.

- [x] 실패하는 시험: `TestBuyer_IssueThenVerify`, `TestBuyer_ExpiresAfterOneHour`, `TestVerify_RejectsBuyerToken`, `TestVerifyBuyer_RejectsAccountToken`(둘 다 `ErrAccessInvalid`), `TestVerify_AcceptsTokenWithoutAudience`
- [x] 구현: 구매자 토큰은 `aud: ["content"]`. `Verify`는 `aud`가 하나라도 있으면 거절합니다.
- [x] `go test -race ./internal/auth/token/` 통과, commit

### Task 2: 저장 구조

**Files:** Create `db/migrations/00034_content_reports.sql`(번호는 병합 직전 다시 확인), `db/queries/report.sql`, `internal/report/{report,store}.go`, `store_test.go` / Modify `db`의 sqlc 설정

**Interfaces:**
- Produces:
  - `type Content struct { ID string; EraseAt time.Time }`, `func Contents() map[string]Content`
  - `func (s *Store) FindOrCreateBuyer(ctx, channel, externalKey string) (uuid.UUID, error)`
  - `func (s *Store) GrantOrder(ctx, Order) (Ticket, error)`, `type Order struct { BuyerID uuid.UUID; Channel, OrderID, SKU, ContentID string; DeterminedAt time.Time }`
  - `func (s *Store) UseTicket(ctx, buyerID, ticketID uuid.UUID, Subject) (Report, error)`, `type Subject struct { Name string; Birth profile.Birth }`
  - `func (s *Store) MarkReady(ctx, reportID uuid.UUID, content json.RawMessage) error`, `MarkFailed(ctx, reportID uuid.UUID) error`, `Retry(ctx, buyerID, reportID uuid.UUID) (Report, error)`
  - `func (s *Store) Refund(ctx, channel, orderID string) error`, `DeleteReport(ctx, buyerID, reportID uuid.UUID) error`
  - 오류 `ErrNotFound`, `ErrTicketRevoked`, `ErrOrderOwnedByOther`. 이미 쓴 티켓의 `UseTicket`은 오류가 아니라 처음 리포트를 돌려줍니다

- [x] 실패하는 시험: `TestGrantOrder_ConcurrentCallsMakeOneTicket`(동시 10회), `TestGrantOrder_OtherBuyerIsRejected`, `TestUseTicket_ConcurrentCallsReturnSameReport`(동시 5회 모두 같은 리포트, 행은 하나, 처음 사주 정보 유지), `TestUseTicket_ManyReportsPerBuyer`, `TestRetry_FailedReportNeedsNoNewTicket`, `TestRefund_RevokesTicketAndClosesReport`, `TestDeleteReport_ErasesPersonalData`(이름, 출생 열, 결과가 NULL), `TestReportNumber_FormatAndUnique`(12자, `0O1IL` 없음)
- [x] migration: 상태 CHECK, 출생 정보는 지우기 전에 모두 있어야 한다는 CHECK, `content_tickets.order_id`와 `content_reports.ticket_id` UNIQUE. `myungli_ops`에는 권한을 주지 않습니다.
- [x] 구현, `go generate ./...`, `go test -race ./internal/report/` 통과, commit

### Task 3: 토스 클라이언트

**Files:** Create `internal/toss/client.go`, `client_test.go`

**Interfaces:**
- Produces: `func New(baseURL string, cert tls.Certificate, clk clock.Clock, logger *slog.Logger) *Client`, `func (c *Client) ExchangeCode(ctx, code string) (anonKey string, err error)`, `func (c *Client) OrderStatus(ctx, anonKey, orderID string) (OrderStatus, error)`, `type OrderStatus struct { State State; SKU string; PurchaserMatched bool; DeterminedAt time.Time }`, 오류 `ErrCodeInvalid`(4011), `ErrUnavailable`(그 밖의 실패 모두)

- [x] 실패하는 시험(`httptest` TLS 서버, 클라이언트 인증서 요구): 인증서를 보냄, 두 경로와 `x-anon-key`가 맞음, 200과 `FAIL`이 오류, `4095`와 500과 시간 초과가 `ErrUnavailable`, 모르는 상태 값이 `ErrUnavailable`, 오류 문구에 코드와 식별키가 없음, 만료 30일 전 Error 로그
- [x] 구현: 요청 하나 3초 상한, 응답 본문 64KiB 상한. `go test -race ./internal/toss/` 통과, commit

### Task 4: 지급과 환불 확인

**Files:** Create `internal/report/service.go`, `service_test.go`

**Interfaces:**
- Consumes: Task 2 `Store`, Task 3 `OrderStatus`
- Produces: `func (s *Service) SignIn(ctx, code string) (buyerID uuid.UUID, err error)`, `func (s *Service) ConfirmOrder(ctx, buyerID uuid.UUID, orderID string) (Ticket, error)`, `func (s *Service) RefreshRefunds(ctx, buyerID uuid.UUID) error`, 오류 `ErrOrderNotFound`, `ErrOrderPending`, `ErrOrderRefunded`

- [x] 실패하는 시험: spec 5절 표의 상태마다 한 줄씩인 표 시험, 진행 중에서 결제 완료로 바뀌면 지급, 12초 안에 `ErrOrderPending`(가짜 시계), 모르는 상품이면 거절과 Error 로그, 이미 지급한 주문은 토스가 끊겨도 성공, 24시간이 지난 주문만 재확인, 재확인 실패면 그대로 둠
- [x] 구현, `go test -race ./internal/report/` 통과, commit

### Task 5: 계약과 경로

**Files:** Modify `api/openapi.yaml`(minor), `internal/httpapi/{register,auth,server,api}.go`, `problem/codes.go`, `docs/contracts/README.md`, `CHANGELOG.md` / Create `internal/httpapi/{buyer_handlers,buyer_auth,cors}.go`와 시험

**Interfaces:**
- Produces: `POST /v1/content/toss/session`(본문 `code`, 응답 `accessToken`, `expiresAt`), `POST /v1/content/orders`(본문 `orderId`, `buyerAuth`, 응답 `ticketId`, `contentId`, `usedAt`), `GET /v1/content/tickets`(`buyerAuth`). 문제 코드 `toss.code_invalid`(401), `order.not_found`(404), `order.pending`(409, `Retry-After`), `order.refunded`(409)

- [x] 실패하는 시험: 정상 흐름, 두 토큰의 교차 사용 401, 꺼진 환경 503, IP 한도 429, CORS 사전 요청은 설정한 주소에 대해 `/v1/content/`와 `/v1/cities`에만 허용하고 다른 경로에는 헤더가 없음, 문제 코드 대조
- [x] 구현, `go generate ./...`, `go run ./cmd/contractgate -base origin/staging` 통과, commit

### Task 6: 설정, 배포, 보관

**Files:** Modify `internal/platform/config/config.go`, `internal/cli/serve.go`, `internal/retention/retention.go`, `db/queries/retention.sql`, `deploy/terraform/env/{main,variables}.tf`와 tfvars, `deploy/terraform/README.md`, `server/docs/decisions.md`, `server/CLAUDE.md`

**Interfaces:**
- Produces: `func LoadToss(getenv func(string) string) (TossConfig, error)`. 셋 모두 없으면 꺼짐, 일부만 있으면 오류. Terraform `toss_enabled`는 모든 환경에서 `false`

- [x] 실패하는 시험: 설정 조합(모두 없음, 일부, 틀린 PEM, https가 아닌 주소), 지울 시각이 지난 리포트의 개인 정보가 지워지고 껍데기는 남음, 환불 30일, 주문 없는 구매자 30일, 5년 지난 기록 삭제
- [x] 구현, `terraform fmt`와 `validate`, commit
- [x] 전체: `go vet ./...`, `golangci-lint run ./...`(기본, `-tags staging`), `go test -race ./...`, docs-check. PR 본문은 `Closes #1906`

## 진행하며 바뀐 것 (2026-12-29, AQ8)

* 계약은 #1918의 견본과 함께 PR #1932로 먼저 나갔습니다.
* 사주 정보는 열을 나누지 않고 jsonb 하나로 저장합니다.
* staging 빌드에만 모의 사용자와 모의 주문을 더했습니다(spec 7-1).
* 리포트 본문을 만드는 부분(`report.Writer`)은 #1918의 PR에서 조립합니다. 그 전에는 티켓을 쓰지 않고 503입니다.
