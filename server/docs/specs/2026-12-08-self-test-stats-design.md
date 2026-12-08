# 셀프 테스트 참여 집계 공개 API (#1502)

## 1. 목적

셀프 테스트 결과지에 "이 결과는 참여자의 K%"와 "지금까지 N명이 참여"를 보여 주기 위한 집계를 server가 받고 내줍니다(D148, 지휘 메모 `docs/specs/2026-12-04-wb2-result-stats-design.md` 3, 4절). 메모가 server에 맡긴 선택(호출 경로, 한도 값, 허용 목록 갱신 방법)을 여기서 정합니다.

성공 기준:
* web이 social 사이트에서 쓰기(자기 결과를 처음 볼 때 한 번)와 읽기(결과지, 시작 화면)를 부를 수 있습니다.
* server는 테스트 id, 결과 id, 수만 저장합니다. 요청별 행, IP, 시각, 기기 정보를 저장하지 않습니다.
* 허용 목록 밖의 테스트나 결과는 세지 않습니다.
* 갑자기 많이 몰려도 앱 API가 쓰는 Cloud SQL에 주는 부담이 작습니다(L1에서 SQL CPU가 한계였음).
  * 한계: 집계 값은 10초에 한 번 모아 쓰지만 쓰기 한도(`RateLimit`)는 요청마다 `rate_limits` upsert를 한 번 하므로, 쓰기 요청당 DB 트랜잭션 1건은 남습니다(키가 IP별이라 행 잠금 경합은 없음). 부하가 문제 되면 메모리 한도가 다음 후보입니다.
* `openapi.yaml`은 하위 호환 추가(minor)만 합니다.

범위 밖: 문구와 숫자 자리(writing #1504, design #1505), 붙이기(web #1503), 조작 대응 reCAPTCHA(메모 3절, 조작이 보이면 그때).

## 2. 확인한 사실

| 사실 | 출처 |
| --- | --- |
| `api` 도메인은 Firebase Hosting 사이트가 모든 경로를 Cloud Run `server`로 rewrite합니다. | `server/deploy/firebase/firebase.json` |
| social Hosting 사이트는 server와 같은 GCP 프로젝트에 있습니다(staging `myungli-diary-staging-social`, prod `myungli-diary-social`). | `web/.firebaserc`, `deploy/terraform/env/*.tfvars` |
| Hosting을 거친 요청의 클라이언트 IP는 S171 규칙(맨 오른쪽이 Google 자체 대역이면 오른쪽 두 번째)으로 판별합니다. | S171, `internal/httpapi/clientip.go` |
| 요청 한도는 키별 고정 창이고 PostgreSQL `rate_limits`에 셉니다. 키는 operation과 클라이언트 IP 묶음의 HMAC입니다. | `internal/ratelimit`, `internal/httpapi/ratelimit.go`, S171 |
| server Cloud Run은 `cpu_idle = true`라 요청을 처리하지 않을 때 CPU가 거의 없습니다. 종료 때는 SIGTERM 뒤 10초 안에 끝내고, HTTP 종료에 8초(`shutdownTimeout`)를 씁니다. | `deploy/terraform/env/run.tf:32`, `internal/cli/serve.go:55` |
| 두 테스트의 design `results.json` 구조가 다릅니다. 신년 취미는 `categories[].results[].id`(49개), 신년 목표는 `targets`, `names` 등 다른 모양입니다. web은 빌드 때 두 형식을 각각 읽습니다. | `docs/identity/design/web/self-test/*/results.json`, `web/social/src/tests/*/load.ts` |
| 처리방침은 웹 사이트 방문자의 요청 로그(IP 포함, 3개월)와 요청 한도용 IP 변환값(1일)을 다룹니다. 메모 6절의 prod 선행 조건은 풀렸습니다. | D149 |

## 3. 호출 경로: social 사이트의 같은 출처 rewrite

social Hosting 사이트에 `/v1/self-tests/**`만 Cloud Run `server`로 보내는 rewrite를 더합니다(web 소유 `web/firebase.json`, web에 요청).

```json
{ "source": "/v1/self-tests/**", "run": { "serviceId": "server", "region": "asia-northeast3" } }
```

* 브라우저는 `https://social.myungli-diary.app/v1/self-tests/...`를 부릅니다. 같은 출처라 CORS 처리와 POST preflight가 없습니다.
* `api` 도메인과 같은 Hosting 경로라 S171 IP 판별과 Hosting CDN 캐시가 그대로 맞습니다.
* 다른 API는 social 도메인에 드러나지 않습니다. 같은 operation은 `api` 도메인으로도 열리지만 같은 규칙으로 동작하므로 막지 않습니다.
* 버린 안: `api` 도메인을 CORS로 직접 부르기. web 설정은 그대로지만 server에 CORS 처리가 생기고, JSON POST마다 preflight가 붙습니다.

## 4. API (`openapi.yaml` 1.14.0 → 1.15.0)

두 operation 모두 로그인이 없고(`security: []`), App Check가 없습니다(공개 사이트, 메모 3절). 경로의 `testId`, 본문의 `resultId`는 `^[a-z0-9-]{1,64}$`입니다.

### 4.1 `POST /v1/self-tests/{testId}/participations` (`recordSelfTestParticipation`)

* 본문 `{"resultId": "hiking"}`. 응답 204, 본문 없음.
* `testId`가 허용 목록에 없으면 404 `self_test.not_found`(새 problem 코드), `resultId`가 그 테스트의 목록에 없거나 형식이 틀리면 400 `request.invalid`, 본문이 JSON이 아니면 400 `request.malformed`.
* 요청 한도: 클라이언트 IP별 **분당 10회**(기존 `RateLimit`, HMAC 키). 한 사람은 테스트마다 탭에서 한 번만 보내므로(메모 3절) 테스트 여러 개를 연달아 해도 넘지 않고, 같은 IP 뒤 여러 사람(학교, 회사)도 분당 10명까지 셉니다. 넘으면 429 `rate_limited`와 `Retry-After`.
* 한도는 형식과 허용 목록 검사보다 앞에서 셉니다. 틀린 요청을 반복해도 한도를 씁니다.

### 4.2 `GET /v1/self-tests/{testId}/stats` (`getSelfTestStats`)

```json
{
  "total": 1234,
  "displayThreshold": 1000,
  "results": [{ "id": "hiking", "count": 120 }, { "id": "camping", "count": 0 }]
}
```

* `results`는 허용 목록의 결과 전부이고 목록 순서입니다(0 포함). `total`은 그 합입니다.
* `displayThreshold`는 숫자를 보여 줄 최소 `total`입니다. 지금 1000이고 server 코드 상수입니다. 바꾸면 server 배포만으로 web이 따릅니다(메모 3절).
* 비율, 반올림, "1% 미만" 표시는 web이 합니다.
* `Cache-Control: public, max-age=60`. Hosting CDN과 브라우저가 60초 동안 server를 부르지 않습니다.
* `testId`가 목록에 없으면 404 `self_test.not_found`.
* 읽기에는 IP 한도를 두지 않습니다. 응답은 메모리 스냅샷이라(5.3) CDN을 비껴 오는 요청도 DB를 거의 건드리지 않고, 한도를 세는 일 자체가 DB 쓰기이기 때문입니다.

## 5. 저장과 집계

### 5.1 테이블 (migration `00030_self_test_counts.sql`)

```sql
CREATE TABLE self_test_counts (
    test_id   text   NOT NULL,
    result_id text   NOT NULL,
    count     bigint NOT NULL CHECK (count >= 0),
    PRIMARY KEY (test_id, result_id)
);
```

* 숫자만 있습니다. 계정, IP, 시각 열이 없어 보관 기간 정리(job retention) 대상이 아닙니다.
* 허용 목록에서 빠진 결과의 행은 지우지 않고 읽기에서 보이지 않습니다.

### 5.2 쓰기: 인스턴스 메모리에 모아 더하기

* 쓰기 요청은 인스턴스 메모리의 `(testId, resultId) → 더할 수`를 1 올리고 바로 204로 답합니다.
* **flush:** 한 트랜잭션에서 모인 수를 `INSERT ... ON CONFLICT (test_id, result_id) DO UPDATE SET count = self_test_counts.count + EXCLUDED.count`로 더하고 비웁니다. 실패하면 모인 수를 되돌려 놓아 다음 flush에 다시 더합니다.
* **flush 시점:** `cpu_idle` 때문에 요청 밖 주기 작업을 믿을 수 없어, 두 operation 중 하나를 처리할 때 마지막 flush 뒤 10초가 지났으면 그 요청 안에서 flush합니다(동시에 하나만). 그리고 종료 신호를 받으면 HTTP 종료 뒤 1초 상한으로 마지막 flush를 합니다(8초 + 1초 < 10초).
* 인기 결과 한 행에 요청마다 잠금이 몰리지 않고, 인스턴스마다 10초에 한 트랜잭션입니다.
* **잃을 수 있는 것:** 인스턴스가 종료 flush 없이 죽으면(메모리 초과, 강제 종료) 그 인스턴스에 모인 수가 빠집니다. 모이는 양은 마지막 요청 이후 분량이라 많아야 10초 남짓입니다. 집계 표시용이라 받아들입니다.

### 5.3 읽기: 메모리 스냅샷

* 테스트별로 DB 합계를 읽어 둔 스냅샷을 씁니다. 읽은 지 60초가 넘었으면 그 요청 안에서 다시 읽습니다(테스트당 동시에 하나).
* 응답은 스냅샷에 이 인스턴스가 아직 flush하지 않은 수를 더한 값입니다. 다른 인스턴스의 미반영분은 최대 10초 늦게 보입니다.
* 다시 읽기가 실패하면 이전 스냅샷이 있으면 그것으로 답하고, 없으면 503 `service.unavailable`입니다. web은 실패하면 칸을 그리지 않습니다(메모 3절).

## 6. 허용 목록

* web이 테스트별 결과 id 목록을 계약 파일 하나로 냅니다. 경로와 이름은 web이 정하고, 모양은 아래입니다.

```json
{ "tests": { "new-year-hobby": ["hiking", "camping"], "new-year-resolution": ["..."] } }
```

* server는 `go generate`로 이 파일을 server 안에 복사해 내장합니다(Docker 빌드 범위가 `server/`). 생성기는 id 형식, 테스트 안 중복, 빈 목록을 검사해 실패합니다. CI의 생성 차이 검사가 어긋남을 잡습니다.
* ci-gate의 server 계약 경로에 이 파일을 더해 달라고 지휘에 요청합니다. 그러면 web이 새 테스트를 넣는 PR에서 server drift가 열립니다.
* **새 테스트 공개 순서:** web 계약 파일 PR 병합 → server drift PR(재생성)과 배포 → web 테스트 공개. server가 먼저 나가지 않으면 그 사이 쓰기는 404라 세지 않고, web은 실패해도 화면이 그대로입니다(메모 3절).

## 7. 구성 단위

| 단위 | 하는 일 | 기대는 것 |
| --- | --- | --- |
| `selftest`(최상위, `legal`, `seed`와 같은 자리) | 내장 허용 목록 읽기와 조회(`Allowed(test, result)`, `Results(test)`), 생성기 `cmd/convert` | web 계약 파일 |
| `internal/selftest` | `Counter`: 메모리 집계, flush, 스냅샷, `Close`(종료 flush) | `selftestdb`(sqlc), 시계 |
| `internal/httpapi` | 두 operation 핸들러, 요청 한도 규칙 | `Counter`를 감싼 인터페이스 |
| `internal/cli/serve.go` | `Counter` 조립, 종료 때 `Close` | |

## 8. 오류 처리

| 경우 | 응답 |
| --- | --- |
| 모르는 테스트 | 404 `self_test.not_found` |
| 형식이 틀린 `resultId`, 목록 밖 결과 | 400 `request.invalid` |
| 본문 JSON 오류 | 400 `request.malformed` |
| 쓰기 한도 초과 | 429 `rate_limited`, `Retry-After` |
| 쓰기 요청 안 flush 실패 | 204 그대로(수는 메모리에 남아 다음 flush). 경고 로그 |
| 스냅샷 없음 상태의 읽기 실패 | 503 `service.unavailable` |

로그에는 테스트 id, 결과 id, 오류만 남깁니다(요청 로그의 IP는 기존 그대로, D149).

## 9. 테스트

* `selftest`: 생성기 검사(형식, 중복, 빈 목록), 조회.
* `internal/selftest`(DB, testcontainers): 모은 수가 flush로 더해짐, flush 실패 뒤 다음 flush에 다시 더함, 10초 전에는 flush하지 않음(가짜 시계), 동시 쓰기 수 보존(`-race`), `Close`가 남은 수를 더함, 스냅샷 60초와 미반영분 합산, 읽기 실패 때 이전 스냅샷.
* `internal/httpapi`: 204, 404, 400, 429와 한도 순서, 응답 모양과 `Cache-Control`, 읽기에 한도가 없음.
* 계약: `contractgate`(하위 호환), `go generate` 차이 없음, `TestRegisterAPI_`.

## 10. 다른 단위에 요청할 것

* **web(#1503에 더함):** social `firebase.json` rewrite 한 줄(3절), 허용 목록 계약 파일(6절). 호출은 `fetch`로 쓰기 POST(`Content-Type: application/json`), 읽기 GET.
* **지휘:** ci-gate server 계약 경로에 web 계약 파일 경로 추가, `docs/contracts/README.md`에 그 계약 행, 수집과 보관 대장(`docs/legal/data-inventory.md`)의 "셀프 테스트 결과 집계(개인 정보 없음)" 행(메모 6절, 이미 했으면 확인만).
