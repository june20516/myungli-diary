# 셀프 테스트 참여 집계 API Implementation Plan

> **agentic worker에게:** REQUIRED SUB-SKILL: 이 plan을 task 단위로 구현하려면 suberpower:subagent-driven-development(권장) 또는 suberpower:executing-plans를 사용하세요. Step은 추적을 위해 checkbox(`- [ ]`) 문법을 사용합니다.

**Goal:** social 사이트가 셀프 테스트 결과 참여를 세고(쓰기) 결과별 수와 합계를 받는(읽기) 공개 API 두 개를 server에 더합니다.

**Architecture:** 허용 목록은 web 계약 파일을 `go generate`로 내장한 `selftest` 패키지가 맡습니다. `internal/selftest.Counter`가 쓰기를 인스턴스 메모리에 모았다가 요청 안에서 10초마다, 종료 때 한 번 DB에 더하고, 읽기는 60초 메모리 스냅샷으로 답합니다. 핸들러는 oapi-codegen strict server 방식이고 쓰기에만 기존 IP 한도를 겁니다.

**Tech Stack:** Go, oapi-codegen(strict), sqlc(pgx/v5), goose migration, testcontainers PostgreSQL

**Spec:** `server/docs/specs/2026-12-08-self-test-stats-design.md`

## Global Constraints

* `testId`, `resultId` 형식: `^[a-z0-9-]{1,64}$`.
* 쓰기 한도: 클라이언트 IP별 분당 10회(`RateLimit`, operation `recordSelfTestParticipation`). 읽기(`getSelfTestStats`)는 한도 없음.
* flush 간격 10초, 스냅샷 60초, 종료 flush 상한 1초, `displayThreshold` 1000(코드 상수).
* 읽기 응답 `Cache-Control: public, max-age=60`.
* 저장은 `self_test_counts(test_id, result_id, count)`만. IP, 시각, 계정을 저장하거나 로그에 남기지 않습니다.
* `openapi.yaml` 1.14.0 → 1.15.0, 하위 호환 추가만(`contractgate` 통과).
* problem 코드: 모르는 테스트 404 `self_test.not_found`(새 코드), 목록 밖 결과 400 `request.invalid`, 본문 오류 400 `request.malformed`, 스냅샷 없는 읽기 실패 503 `service.unavailable`.
* 사용자에게 보이는 글자 없음(D93 해당 없음). 주석과 문서는 한국어.

## Review Focus

1. 같은 결과에 동시 쓰기가 몰림 → 수가 하나도 빠지거나 두 번 더해지지 않아야 합니다(Task 3 동시 쓰기 테스트).
2. flush 트랜잭션 실패 뒤 다음 flush → 실패분이 정확히 한 번 더해져야 합니다(Task 3).
3. 스냅샷 만료 직후 읽기가 동시에 몰림 → DB 조회는 테스트당 한 번이어야 합니다(Task 3).
4. DB에 허용 목록에서 빠진 결과 행이 남아 있음 → 읽기의 `results`와 `total`에 들어가지 않아야 합니다(Task 3).
5. 형식이 틀린 `testId`(대문자, `..`, 65자) → 계약 검증이 400으로 막고 핸들러까지 오지 않아야 합니다(Task 5).

---

### Task 1: 허용 목록 패키지와 생성기

**Files:**
- Create: `server/selftest/allowlist.go`, `server/selftest/embed.go`, `server/selftest/generate.go`, `server/selftest/data/results.json`, `server/selftest/cmd/convert/main.go`
- Test: `server/selftest/allowlist_test.go`

**Interfaces:**
- Produces:
  - `type Allowlist struct` (필드 비공개)
  - `func Parse(data []byte) (Allowlist, error)`: 모양 `{"tests": {"<testId>": ["<resultId>", ...]}}`. id 형식 위반, 테스트 안 결과 중복, 결과가 빈 테스트, `tests` 없음, 모르는 최상위 키는 오류입니다. 테스트가 하나도 없는 `{"tests": {}}`는 받아들입니다.
  - `func Load() (Allowlist, error)`: 내장 `data/results.json`.
  - `func (a Allowlist) Has(testID string) bool`
  - `func (a Allowlist) Allowed(testID, resultID string) bool`
  - `func (a Allowlist) Results(testID string) []string` (파일 순서, 모르는 테스트면 nil)
  - `func Marshal(a Allowlist) ([]byte, error)`: 테스트 id 정렬, 결과는 파일 순서, 2칸 들여쓰기와 끝 줄바꿈.
  - `cmd/convert -in <web 계약 파일> -out data/results.json`: `Parse` 후 `Marshal`로 씀.

- [ ] **Step 1: 실패하는 테스트 작성**: `TestParse_ReadsTestsInOrder`(`Results("t")`가 `["b","a"]` 그대로), `TestParse_Rejects`(하위 테스트: 대문자 id, 65자 id, 결과 중복, 빈 결과 목록, `tests` 없음), `TestAllowlist_UnknownTest`(`Has`, `Allowed` false, `Results` nil), `TestMarshal_RoundTrip`.
- [ ] **Step 2: 실행해 실패 확인**: `cd server && go test ./selftest/` → 컴파일 실패.
- [ ] **Step 3: 구현**: id 검사는 `regexp.MustCompile("^[a-z0-9-]{1,64}$")`. `embed.go`는 `//go:embed data/results.json`. `generate.go`: `//go:generate go run ./cmd/convert -in ../../web/social/contracts/self-test-results.json -out data/results.json`(경로는 web이 #1503에서 정한 값으로 바꿉니다). 계약 파일이 오기 전 `data/results.json`은 `{"tests": {}}`이고, 이때 모든 테스트가 404입니다(Task 7에서 채움).
- [ ] **Step 4: 통과 확인**: `go test ./selftest/...` PASS.
- [ ] **Step 5: Commit** `feat(server): 셀프 테스트 허용 목록 패키지와 생성기 (#1502)`

### Task 2: migration과 sqlc 질의

**Files:**
- Create: `server/db/migrations/00030_self_test_counts.sql`, `server/db/queries/selftest.sql`, `server/internal/selftest/selftestdb/*`(생성)
- Modify: `server/db/sqlc.yaml`(새 `sql` 항목, 기존 `*overrides` 재사용)

**Interfaces:**
- Produces (sqlc, package `selftestdb`):
  - `AddSelfTestCounts(ctx, AddSelfTestCountsParams{TestIds []string, ResultIds []string, Counts []int64}) error`: `INSERT ... SELECT * FROM unnest($1::text[], $2::text[], $3::bigint[]) ON CONFLICT (test_id, result_id) DO UPDATE SET count = self_test_counts.count + EXCLUDED.count`
  - `ListSelfTestCounts(ctx, testID string) ([]ListSelfTestCountsRow{ResultID string; Count int64}, error)`

- [ ] **Step 1: migration 작성**: spec 5.1의 표 그대로, `-- +goose Up`/`-- +goose Down`(`DROP TABLE self_test_counts`). 머리 주석에 "숫자만, 개인 정보 없음, retention 대상 아님(#1502)".
- [ ] **Step 2: 질의와 sqlc 설정, 생성**: `go generate ./db/...` 후 `git status`에 `selftestdb` 생성 파일이 보임.
- [ ] **Step 3: 빌드 확인**: `go build ./...` 성공. migration 적용은 Task 3 DB 테스트가 확인합니다.
- [ ] **Step 4: Commit** `feat(server): 셀프 테스트 집계 표와 질의 (#1502)`

### Task 3: `internal/selftest.Counter`

**Files:**
- Create: `server/internal/selftest/counter.go`
- Test: `server/internal/selftest/counter_test.go`(DB는 `internal/platform/dbtest`)

**Interfaces:**
- Consumes: `selftest.Allowlist`(Task 1), `selftestdb`(Task 2), `clock.Clock`
- Produces:
  - `var ErrUnknownTest, ErrUnknownResult error`
  - `const DisplayThreshold = 1000`, 비공개 `flushInterval = 10 * time.Second`, `snapshotTTL = 60 * time.Second`
  - `type ResultCount struct { ID string; Count int64 }`
  - `type Stats struct { Total int64; DisplayThreshold int; Results []ResultCount }`
  - `func NewCounter(pool *pgxpool.Pool, allow selftest.Allowlist, clk clock.Clock, logger *slog.Logger) *Counter`
  - `func (c *Counter) Record(ctx context.Context, testID, resultID string) error`: 모르는 테스트 `ErrUnknownTest`, 목록 밖 결과 `ErrUnknownResult`. 통과하면 메모리 수 +1 뒤 `maybeFlush`. flush 오류는 경고 로그만 남기고 nil.
  - `func (c *Counter) Stats(ctx context.Context, testID string) (Stats, error)`: 모르는 테스트 `ErrUnknownTest`. `maybeFlush` 뒤 스냅샷(만료면 다시 읽기, 테스트당 동시에 하나) + 이 인스턴스 미반영분. 다시 읽기 실패 시 이전 스냅샷, 없으면 오류.
  - `func (c *Counter) Close(ctx context.Context) error`: 남은 수를 flush.

flush 알고리즘(코드가 정하지 못하는 부분): 잠금 안에서 메모리 map을 떼어 내 빈 map으로 바꾸고, 잠금 밖에서 한 트랜잭션으로 `AddSelfTestCounts`. 실패하면 떼어 낸 수를 다시 잠금 안에서 메모리 map에 더합니다. 동시에 flush는 하나만(`flushing` 표시), 마지막 flush 시각은 시도 시각으로 둡니다(실패해도 10초 뒤 재시도).

- [ ] **Step 1: 실패하는 테스트 작성** (가짜 시계, 실제 DB):
  - `TestCounter_FlushAfterInterval`: Record 3회 → DB 0행. 시계 +10초, Record 1회 → DB count 4.
  - `TestCounter_CloseFlushesRemainder`: Record 2회, `Close` → DB count 2.
  - `TestCounter_RetriesFailedFlush`: 풀을 닫은 Counter 대신 실패하는 질의를 넣을 수 있게 비공개 `adder` 인터페이스(`AddSelfTestCounts`)를 두고 첫 호출 실패 → 다음 flush에서 count가 정확히 한 번 더해짐.
  - `TestCounter_ConcurrentRecords`: 고루틴 50개 × 20회 같은 결과, `Close` → count 1000(`-race`).
  - `TestCounter_StatsIncludesUnflushedAndZeros`: 목록 `[a b c]`, DB에 a=5, 메모리 b+1 → `Results` `[{a 5} {b 1} {c 0}]`, `Total` 6, `DisplayThreshold` 1000.
  - `TestCounter_StatsIgnoresRemovedResults`: DB에 목록 밖 `z`=9 → 결과와 합계에 없음.
  - `TestCounter_SnapshotTTL`: 다른 Counter가 DB에 더한 수는 60초 전에는 보이지 않고 60초 뒤 보임.
  - `TestCounter_SnapshotSingleflight`: 만료 뒤 동시 Stats 20개 → 조회 1회(비공개 `lister` 인터페이스로 셈).
  - `TestCounter_StatsKeepsOldSnapshotOnError`, `TestCounter_StatsErrorWithoutSnapshot`.
  - `TestCounter_Unknown`: `ErrUnknownTest`, `ErrUnknownResult`.
- [ ] **Step 2: 실패 확인**: `go test ./internal/selftest/` 컴파일 실패.
- [ ] **Step 3: 구현** (`counter.go`, 위 알고리즘).
- [ ] **Step 4: 통과 확인**: `go test -race -count=1 ./internal/selftest/` PASS(Docker 필요).
- [ ] **Step 5: Commit** `feat(server): 셀프 테스트 참여 집계기 (#1502)`

### Task 4: 계약(`openapi.yaml` 1.15.0)

**Files:**
- Modify: `server/api/openapi.yaml`, `server/internal/httpapi/gen/api.gen.go`(생성), `docs/contracts/README.md`(server 행), `docs/contracts/CHANGELOG.md`(server 절 맨 위)

**Interfaces:**
- Produces (생성 코드): `gen.RecordSelfTestParticipationRequestObject{TestId string; Body *gen.RecordSelfTestParticipationJSONRequestBody}`, `gen.RecordSelfTestParticipation204Response`, `gen.GetSelfTestStatsRequestObject{TestId string}`, `gen.GetSelfTestStats200JSONResponse{Body gen.SelfTestStats; Headers gen.GetSelfTestStats200ResponseHeaders{CacheControl string}}`, 스키마 `SelfTestStats{Total int64; DisplayThreshold int; Results []SelfTestResultCount{Id string; Count int64}}`. 생성 이름이 다르면 생성 결과를 따르고 Task 5에서 그 이름을 씁니다.

- [ ] **Step 1: 계약 작성**: spec 4절의 두 경로, `security: []`, 태그 `selfTest`, 경로 매개변수와 `resultId`에 pattern과 `maxLength: 64`, 200 응답 `Cache-Control` 헤더, 404, 400, 429(쓰기만), 503(읽기만) 응답. problem 코드 목록에 `self_test.not_found` 추가. `info.version` 1.15.0. 설명에 "social 사이트에서 같은 출처 rewrite로 부름(web `firebase.json`)"과 "로그인, App Check 없음"을 적습니다.
- [ ] **Step 2: 생성과 관문**: `go generate ./api/ && go run ./cmd/contractgate -base origin/staging` 통과, `go test -race ./api/` PASS.
- [ ] **Step 3: 계약 목록과 CHANGELOG**: server 행 버전 1.15.0, CHANGELOG에 두 operation과 새 problem 코드.
- [ ] **Step 4: Commit** `feat(server): 셀프 테스트 집계 계약 1.15.0 (#1502)`

### Task 5: 핸들러와 problem 코드

**Files:**
- Create: `server/internal/httpapi/selftest_handlers.go`
- Modify: `server/internal/httpapi/problem/codes.go`(`SelfTestNotFound = Code{"self_test.not_found", http.StatusNotFound}`), `server/internal/httpapi/api.go`(`SelfTests SelfTestCounter` 필드)
- Test: `server/internal/httpapi/selftest_handlers_test.go`

**Interfaces:**
- Consumes: Task 3 `Record`, `Stats`, 오류 값, Task 4 생성 타입
- Produces: `type SelfTestCounter interface { Record(ctx, testID, resultID string) error; Stats(ctx, testID string) (selftest.Stats, error) }`(`internal/selftest` 패키지의 Stats), `var _ SelfTestCounter = (*selftest.Counter)(nil)`, 메서드 `RecordSelfTestParticipation`, `GetSelfTestStats`

- [ ] **Step 1: 실패하는 테스트 작성** (가짜 counter, `newHandlerAPI`):
  - `TestSelfTest_RecordReturns204`: 가짜가 받은 (test, result) 확인.
  - `TestSelfTest_RecordUnknownTest404`(`self_test.not_found`), `TestSelfTest_RecordUnknownResult400`(`request.invalid`).
  - `TestSelfTest_MalformedIDsAre400BeforeHandler`: `/v1/self-tests/New-Year/participations`, 65자 id, 본문 `resultId` 대문자 → 400, 가짜 호출 0회.
  - `TestSelfTest_StatsShapeAndCache`: 본문 `{"total":6,"displayThreshold":1000,"results":[{"id":"a","count":5},...]}`, `Cache-Control: public, max-age=60`.
  - `TestSelfTest_StatsUnknown404`, `TestSelfTest_StatsError503`, `TestSelfTest_NotAssembled503`(`SelfTests` nil).
  - `TestSelfTest_RecordRateLimitedStatsNot`: `RateLimit` 규칙에 `recordSelfTestParticipation`만 10회 → 11번째 429, `getSelfTestStats`는 20회 모두 200.
  - `TestProblemCodes_`가 새 코드를 계약에서 찾는지(기존 테스트 통과로 확인).
- [ ] **Step 2: 실패 확인**: `go test -run 'TestSelfTest_' ./internal/httpapi/` 실패.
- [ ] **Step 3: 구현**: 오류 매핑은 위 Global Constraints. flush 오류는 Counter 안에서 끝나므로 핸들러는 신경 쓰지 않습니다.
- [ ] **Step 4: 통과 확인**: `go test -race -run 'TestSelfTest_|TestRegisterAPI_|TestProblemCodes_' ./internal/httpapi/` PASS.
- [ ] **Step 5: Commit** `feat(server): 셀프 테스트 집계 핸들러 (#1502)`

### Task 6: serve 조립과 종료 flush

**Files:**
- Modify: `server/internal/cli/serve.go`
- Test: `server/internal/cli/serve_test.go`

**Interfaces:**
- Consumes: `selftest.Load`, `selftest.NewCounter`, `(*Counter).Close`
- Produces: 상수 `selfTestRateLimit = 10`, `selfTestCloseTimeout = time.Second`

- [ ] **Step 1: 실패하는 테스트 작성**: `TestServe_SelfTestCounterFlushedOnShutdown`: 서버를 띄워 쓰기 2회 뒤 ctx 취소 → `serveHTTP` 반환 뒤 DB count 2. 기존 serve 테스트 도우미의 DB와 계약을 씁니다.
- [ ] **Step 2: 실패 확인**.
- [ ] **Step 3: 구현**: handler 조립에서 `selftest.Load()` 실패는 시작 실패. `RateLimit` 규칙에 `httpapi.LimitRule{Limit: selfTestRateLimit, Window: time.Minute, Operations: []string{"recordSelfTestParticipation"}}`. `serveHTTP`가 끝난 뒤(성공, 실패 모두) `context.WithTimeout(context.WithoutCancel(ctx), selfTestCloseTimeout)`로 `Close`, 오류는 경고 로그. 주석에 8초 + 1초 < Cloud Run 10초.
- [ ] **Step 4: 통과 확인**: `go test -race ./internal/cli/` PASS.
- [ ] **Step 5: Commit** `feat(server): 셀프 테스트 집계기 조립과 종료 flush (#1502)`

### Task 7: web 계약 파일 반영과 마무리 (web #1503의 계약 파일이 staging에 들어온 뒤)

**Files:**
- Modify: `server/selftest/generate.go`(web이 정한 경로), `server/selftest/data/results.json`(생성), `server/docs/decisions.md`(S175), `server/CLAUDE.md`, `server/docs/runbook/`(새 테스트 공개 순서를 적을 곳이 있으면)

- [ ] **Step 1**: `git merge origin/staging && go generate ./selftest/` → `data/results.json`에 두 테스트가 들어감. `go test ./selftest/...`에 `TestLoad_EmbeddedHasPublishedTests`(신년 취미 49개, 신년 목표 비어 있지 않음) 추가.
- [ ] **Step 2: 결정 행 S175**: spec 3~6절의 선택(같은 출처 rewrite, 쓰기 한도 10, 메모리 모음과 flush 시점, 읽기 스냅샷과 한도 없음, 허용 목록 계약 파일과 공개 순서). `사용자 영향: #1502`.
- [ ] **Step 3: 전체 검사**: `go vet ./... && golangci-lint run ./... && go test -race ./...`, `go generate ./... && git status --porcelain` 빈 출력, `go run ./cmd/contractgate -base origin/staging`.
- [ ] **Step 4: Commit, PR(`Closes #1502`)**.
- [ ] **Step 5: staging 확인**: 배포 뒤 social staging 주소로 쓰기 204, 읽기 200과 `Cache-Control`, 같은 IP 11번째 쓰기 429.
