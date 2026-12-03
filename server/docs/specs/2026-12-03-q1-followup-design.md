# Q1 뒤처리: I4 전 보안 항목 (#1253)

## 1. 목적

Q1(T1 전 보안 점검)에서 Critical과 High는 0이었고, 남은 Medium 이하 항목을 I4(스토어 출시) 전에 닫습니다. 항목마다 **고침**, **사용자 작업 안내**, **근거를 남긴 미조치** 중 하나로 끝내고, 이 작업의 PR로 #1253을 닫습니다.

점검 원문(재현 방법 포함)은 저장소 밖에 있습니다(server 자기 점검은 `$MYUNGLI_LOCAL_DIR/server/security/q1-findings.md`, 독립 점검은 비공개 기록 `security/q1/`). 이 문서와 PR, 결정 행에는 고친 방향과 항목 번호만 적고 재현 방법은 적지 않습니다(D74).

성공 기준:
* 아래 §3 표의 모든 항목이 세 끝맺음 중 하나입니다.
* 운영 경로(운영 CLI → IAP → `server-ops` → connector와 IAM 인증, S170)와 앞으로 그 위에 얹을 어드민 웹(WB3)이 그대로 동작합니다.
* app에 나가는 계약(REST v1)은 하위 호환 추가만 합니다: 로그인 다섯 operation에 429 `rate_limited` 응답(1.13.3 → 1.14.0, §4.3)과 공통 응답 헤더입니다.
* 부하 측정(L1)과 Cloud SQL tier 점검(I4 2주 전)의 순서에 얽히는 변경이 없습니다.

범위 밖: server-Q1-2~4(#1249, S164로 끝남), server-Q1-10(배포 계정 권한, #1402 출시 뒤), server-Q1-14, 15(Info), 엔진 이미지(core, #1255로 끝남), Cloud SQL 비공개 IP 전환(§4.1, 출시 뒤 결정 행으로).

## 2. 확인한 사실

| 사실 | 출처 |
| --- | --- |
| Hosting을 거친 요청의 `X-Forwarded-For`는 `[보낸 사람, 66.249.x.x]`이고, 보낸 사람이 붙인 값은 Hosting이 버립니다. 직접 주소(`*.run.app`)로 온 요청은 붙인 값을 그대로 넘기고 맨 오른쪽에 실제 보낸 사람을 붙입니다. | S135 측정(staging, 2026-11-04) |
| `66.249.64.0/19`는 Google 자체 서비스 대역 목록 `goog.json`에 있고, GCP 고객 자원 대역 목록 `cloud.json`에는 없습니다. Google은 두 목록의 차집합을 Google API와 서비스 대역으로 안내합니다. 목록 수는 goog 148, cloud 1153(2026-12-02 생성본). | https://www.gstatic.com/ipranges/goog.json, https://www.gstatic.com/ipranges/cloud.json (2026-12-03 내려받아 확인) |
| 클라이언트 IP는 요청 한도(`RateLimit`)와 staging 진단 경로(`/test/v1/client-ip`)에서만 씁니다. 지금은 오른쪽에서 `TRUSTED_PROXY_HOPS`번째 값(staging, prod, load 모두 2)입니다. | `internal/httpapi/clientip.go`, `ratelimit.go`, `internal/cli/serve.go:617`, `deploy/terraform/env/*.tfvars` |
| 요청 한도 키는 `<operation>:<클라이언트 IP의 SHA-256 hex>`입니다(salt 없음). 문의 한도 키는 `createInquiry:<계정 id>`입니다. | `internal/httpapi/ratelimit.go`, `internal/support` |
| 앱과 부하 흐름은 앱을 열 때마다 `refreshToken`을 부릅니다(access token이 메모리에만 있음). 부하 생성기는 로그인 대신 staging 전용 테스트 로그인을 씁니다. | `server/load/lib/flows.js:2`, `load/accounts.js` |
| Cloud SQL Go connector(v1.25.4)는 IP 종류 옵션이 없으면 공개 IP로 붙습니다. `postgres.go`는 옵션 없이 `NewDialer(WithIAMAuthN, WithLazyRefresh)`를 부릅니다. | cloudsqlconn `dialer.go`, `internal/platform/postgres/postgres.go:51` |
| authorized networks가 빈 공개 IP에는 connector와 Auth Proxy로만 붙습니다. connector 인증(`cloudsql.instances.connect`)은 DB 사용자 인증과 별개라, 그 권한을 가진 주체는 built-in 사용자 비밀번호로도 로그인할 수 있습니다. | Cloud SQL 문서 "Authorize with authorized networks", "Connect using the Cloud SQL Auth Proxy" |
| `cloudsql.instances.connect`를 가진 주체는 `server-runtime`, `server-migrator`, `server-ops`(cloudsql.client)와 deployer(cloudsql.admin)입니다. | `deploy/terraform/env/main.tf:121-165`, `bootstrap/main.tf:29` |
| Cloud SQL은 인스턴스를 만들 때 `postgres`를 비밀번호 없이 만들고, 비밀번호가 없는 사용자는 로그인할 수 없습니다. 비밀번호를 정한 적이 있는지는 확인하지 못했습니다. 사용자 변경(`cloudsql.users.*`)은 데이터 접근 로그(`DATA_WRITE`)인데 그 로그가 꺼져 있어, 관리 활동 로그에는 인스턴스 생성만 있고 사용자 기록은 없습니다. | Cloud SQL 문서 "About PostgreSQL users and roles", staging 감사 로그 조회(2026-12-03) |
| staging과 prod의 DB 사용자는 `postgres`(BUILT_IN)와 서비스 계정 셋뿐입니다. load는 이 세션 계정에 조회 권한이 없었습니다. | `gcloud sql users list`(2026-12-03) |
| 로그인 가능한 role 검사(`CheckLoginRoles`)는 `postgres`를 이름으로 허용하고, 그래서 비밀번호로 붙는 경로는 잡지 못한다고 주석에 적혀 있습니다. 이 검사는 migrate와 `ops-serve`가 시작할 때 돕니다. | `internal/platform/postgres/opsrole.go:134-175` |
| connector enforcement(`REQUIRED`)는 켜고 끌 때 재시작이 없고, connector를 거치지 않은 직접 접속을 거부하며 authorized networks를 끕니다. read replica가 있으면 켤 수 없습니다(지금 없음). | Cloud SQL 문서 "Connect using Cloud SQL Language Connectors", `gcloud sql instances patch` |
| 기존 인스턴스에 비공개 IP를 붙이면 재시작되고, 예약 대역은 정한 뒤 바꿀 수 없습니다. `server-ops`에는 VPC 연결이 없습니다. | Cloud SQL 문서 "Configure private IP", `deploy/terraform/env/run.tf:151` |
| App Check는 비로그인 계산 셋(`createPreview`, `getBirthHour`, `convertLunarDate`)에만 걸립니다. 로그인과 토큰 갱신에는 없습니다. 검증은 서명, `iss`, `exp`, `aud`(프로젝트 번호)만 보고 앱 id(`sub`)는 보지 않습니다. 앱 id는 staging과 prod에 Android와 iOS 둘씩이고 앱에 공개로 실려 나갑니다. load Firebase 프로젝트에는 등록된 앱이 없습니다. | `api/openapi.yaml`(`appCheck` 보안 요구), `internal/auth/provider/appcheck.go`, `app/lib/core/firebase/firebase_options_{staging,prod}.dart`, `firebase apps:list --project myungli-diary-load`(2026-12-03) |
| AdMob 보상 콜백의 `ad_unit`은 광고 단위 id의 숫자 부분입니다. 실제 보상형 광고 단위는 Android와 iOS 하나씩이고, debug 빌드는 Google 공식 테스트 단위를 씁니다. | AdMob 문서 "Validate server-side verification (SSV) callbacks", `app/lib/core/platform/admob_ads.dart` |
| `APP_ENV`가 비면 `local`이 되어 App Check, 법적 정보, 엔진 audience 요구가 풀립니다. 배포는 늘 값을 넣습니다. | `internal/platform/config/config.go:20,57`, `deploy/terraform/env/main.tf:48` |
| 알림 본문은 그날 총운 머리 문장을 호칭 없이 렌더한 평문뿐입니다. 일기 본문, 호칭, 계정 정보는 들어가지 않습니다. | `internal/fortune/push.go` |
| 의존성: kin-openapi v0.149.0(#1239), go-jose v4.1.6으로 이미 고친 버전입니다. goldmark v1.7.13(최신 v1.8.7), golang.org/x/net v0.61.0(최신 v0.63.0)입니다. Go 최신 패치는 1.27.4이고 `Dockerfile`은 `golang:${GO_VERSION}`(go.mod 값 `1.27`)과 distroless를 digest 없이 씁니다. CI에 govulncheck가 없습니다. | `server/go.mod`, `server/Dockerfile`, https://go.dev/dl/?mode=json |
| RevenueCat의 Google Play 연동은 서비스 계정 JSON 키와 프로젝트 단위 Pub/Sub Editor, Monitoring Viewer를 요구합니다. 키나 권한을 바꾸면 반영에 최대 36시간이 걸립니다. | RevenueCat 문서 "Google Play Service Credentials" |
| 데이터 접근 감사 로그는 세 프로젝트 모두 꺼져 있습니다. 로그 bucket과 제외 규칙처럼 로그 설정은 사용자가 apply하는 bootstrap에 둡니다(S136, S164). | Q1 점검 조회, `deploy/terraform/bootstrap/logging.tf` |

## 3. 항목별 설계

| 항목 | 끝맺음 | 설계 |
| --- | --- | --- |
| server-Q1-1 (S135 후보) | 고침 | §4.2 클라이언트 IP 판별 |
| server-Q1-7, SRV-6 | 고침 + 일부 미조치 | §4.3 로그인 요청 한도 |
| server-Q1-13 (c) | 고침 | §4.4 IP 해시를 HMAC으로 |
| server-Q1-13 (a)(b) | 일부 고침 + 지휘 요청 | (b) 계정을 지울 때 그 계정의 문의 한도 행(`createInquiry:<계정 id>`)도 지웁니다. 대장 문구(`docs/legal/data-inventory.md`)는 지휘 소유라 실제 동작(알림 기기는 마지막 확인 뒤 30일, 요청 한도 행은 창이 끝난 뒤 하루 안)으로 고쳐 달라고 `to:root` Issue로 올립니다 |
| server-Q1-12 | 고침 | §4.5 공통 보안 헤더 |
| SRV-5 | 고침 | §4.6 App Check 앱 id |
| server-Q1-6 | 고침 | §4.7 보상 광고 단위 허용 목록 |
| SRV-4 | 고침 | §4.8 `APP_ENV` 필수 |
| server-Q1-5, SRV-2, SRV-3, SRV-10 | 고침 + 지휘 요청 | §4.9 의존성, 이미지, govulncheck |
| INFRA-7 | 고침 + 사용자 작업 | §4.1 `postgres` 삭제와 connector enforcement |
| server-Q1-8, INFRA-3 | 고침 + 사용자 작업 | §4.10 데이터 접근 감사 로그 |
| INFRA-11 | 고침 + 사용자 작업 | load bootstrap에서 기본 Compute 계정의 `roles/editor`를 거둡니다(`google_project_iam_member_remove`). Terraform의 Cloud Run 서비스(`engine`, `server`, `server_ops`)와 Job(`server`, `load_k6`)이 모두 자기 서비스 계정을 지정해 기본 Compute 계정을 쓰는 자원이 없습니다(`env/run.tf`, `jobs.tf`, `load.tf`) |
| server-Q1-9, INFRA-2 | 미조치(근거) + 사용자 작업 | §4.11 RevenueCat 연동 키 |
| server-Q1-11 | 사용자 작업 | §4.12 staging 테스트 비밀 교체 주기 |
| SRV-9 | 미조치(근거) | 알림 본문에 일기 본문, 호칭, 계정 정보가 없습니다(§2). 같은 FCM 토큰이면 기기를 요청 계정으로 옮기는 동작은 같은 기기의 계정 전환을 위한 것이고, 남의 토큰은 그 기기 안에서만 알 수 있습니다. 결정 행에 근거만 남깁니다 |

## 4. 설계 상세

### 4.1 INFRA-7: `postgres` 삭제와 connector enforcement

**막는 것:** DB 연결 권한을 가진 서비스 계정이 탈취되었을 때 `postgres`(`cloudsqlsuperuser`)로 올라가 S137(런타임과 migrator 권한 분리)과 S170(운영 API로만 접근, 감사 기록)을 건너뛰는 경로입니다. 인터넷에서 5432로 직접 붙는 경로는 authorized networks가 비어 이미 막혀 있습니다.

* **`postgres` 삭제(사용자 작업):** 환경마다 `gcloud sql users delete postgres --instance=myungli-pg --project=<프로젝트>`. Terraform이 이 사용자를 관리하지 않아 apply가 되살리지 않습니다. 그 사용자가 가진 객체가 있어 삭제가 거부되면 아무것도 바뀌지 않으므로, staging에서 먼저 하고 결과를 이 spec과 runbook에 적습니다. 비상시에는 cloudsql.admin으로 임시 사용자를 만들고 쓰고 나서 지웁니다(사람 DB 계정을 두지 않는 S170 그대로).
* **허용 목록에서 빼기(코드):** `CheckLoginRoles`의 허용 이름에서 `postgres`를 뺍니다. 누가 다시 만들면 migrate와 `ops-serve`가 시작하지 않아 바로 드러납니다. 주석의 한계 문장도 지웁니다.
* **순서:** 코드가 배포되기 전에 그 환경의 `postgres`가 지워져 있어야 합니다. 그렇지 않으면 migrate가 실패해 배포가 멈춥니다(기존 revision은 계속 돌아 서비스는 유지). 그래서 staging은 PR 병합 전, prod는 승격 PR 전, load는 다음 부하 측정 배포 전에 지웁니다. PR 본문과 `docs/runbook/ops.md`에 적습니다.
* **connector enforcement(Terraform):** `sql.tf`의 `settings`에 `connector_enforcement = "REQUIRED"`를 둡니다. 재시작이 없고, 나중에 누가 authorized networks를 열어도 직접 접속을 거부합니다. server, Job, `server-ops`는 모두 connector로 붙어 영향이 없습니다.
* **운영 경로 영향:** 없습니다. 운영 CLI는 IAP를 거쳐 `server-ops`를 부르고, `server-ops`는 자기 서비스 계정과 IAM 인증으로 connector를 씁니다. `postgres`는 어느 경로에서도 쓰지 않습니다.
* **비공개 IP 전환은 출시 뒤로:** 재시작, 예약 대역 고정, `server-ops` VPC 연결, 연결 경로가 바뀌어 부하 측정을 다시 해야 하는 일을 출시 직전에 하지 않습니다. 결정 행에 할 일(`server-ops` VPC, 재시작 창, 대역, 부하 재측정)과 함께 남깁니다.

### 4.2 server-Q1-1: 클라이언트 IP 판별

`X-Forwarded-For`의 **맨 오른쪽 값은 Cloud Run 앞단이 실제 TCP 상대로 붙인 값이라 위조할 수 없습니다.** 이 값이 Hosting인지에 따라 읽는 위치를 바꿉니다.

* 맨 오른쪽 값이 **Google 자체 대역**(`goog.json`에 있고 `cloud.json`에 없음)이면 Hosting을 거친 요청으로 보고, 오른쪽 두 번째 값을 클라이언트 IP로 씁니다. 두 번째 값이 없거나 IP가 아니면 맨 오른쪽 값을 씁니다.
* 그 밖이면 직접 주소로 온 요청으로 보고 **맨 오른쪽 값**을 씁니다. 붙여 보낸 앞쪽 값은 보지 않습니다.
* 헤더가 없으면(로컬) `RemoteAddr`의 호스트입니다.
* `TRUSTED_PROXY_HOPS`는 없앱니다(설정, tfvars, `config.LoadTrustedProxyHops`). S135의 값 2는 이 규칙으로 대체합니다.

**대역 목록:** 두 JSON을 `internal/httpapi/googleranges/`에 내장하고, 같은 패키지의 생성기(그 디렉터리에서 `go run ./gen`)가 내려받아 다시 씁니다. 네트워크를 쓰고 생성 시각이 매번 바뀌므로 `go:generate` 지시로 두지 않습니다(CI의 `go generate ./...` 차이 검사가 흔들림). 판별 함수는 `IsGoogleService(addr) bool`(goog에 포함, cloud에 미포함) 하나입니다. 목록의 생성 시각을 내장 파일에 함께 둡니다.

**목록 갱신:** server workflow에 주 1회 `schedule` 작업을 더해 그 생성기를 돌린 뒤 머리줄(`#`)을 뺀 차이가 있으면 실패시킵니다(정기 실행 실패 메일). 갱신은 다음 server PR에서 생성 파일을 커밋합니다.

**남는 위험(결정 행에 적음):**
* Google 자체 대역에서 오는 직접 요청은 맨 오른쪽 값이 Google 대역이라 두 번째 값을 클라이언트 IP로 믿게 됩니다. 비로그인 계산 셋은 이때도 유효한 App Check 토큰이 먼저 필요해 해당하지 않습니다. 로그인 operation(§4.3)은 App Check가 없어 두 가지가 가능합니다. 하나는 한도 회피로, 얻는 것은 제공자 검증 호출의 반복뿐이고 로그인 자체는 제공자 토큰 없이는 되지 않습니다. 다른 하나는 임의 IP를 두 번째 값에 넣어 그 IP의 로그인 한도(분당 60회)를 대신 소진시키는 것으로, 그 IP 뒤의 사용자가 로그인에서 429를 받을 수 있습니다.
* **후속 할 일:** Cloud Run 기본 URL 끄기(`default_uri_disabled`) 또는 ingress 제한을 Hosting rewrite와 함께 쓸 수 있는지 조사합니다. 직접 주소가 없어지면 위조 경로가 사라지고, staging 진단은 그때 다른 방법으로 합니다.
* Hosting의 송신 대역이 목록 밖으로 바뀌면 모든 사용자가 Hosting 주소 하나로 묶여 한도를 함께 씁니다(정상 사용자가 429). 주간 갱신 검사가 목록 변화를 알리고, staging 진단 경로로 판별 결과를 확인할 수 있게 합니다(아래).

**staging 진단:** `/test/v1/client-ip` 응답에 판별한 클라이언트 IP와 판별 근거(`hosting` 또는 `direct`)를 더합니다. 배포 뒤 공개 주소와 직접 주소로 한 번씩 불러 확인하고 결과를 결정 행에 적습니다.

### 4.3 server-Q1-7, SRV-6: 로그인 요청 한도

* **대상:** `loginKakao`, `loginApple`, `loginLine`, `loginGoogle`, `completeAppleWebLogin`.
* **값:** 클라이언트 IP별 분당 60회입니다. 로그인은 설치당 드물게 일어나 통신사 NAT로 여러 사람이 IP 하나를 함께 써도 여유가 있고, 제공자 검증 호출을 반복시키는 남용의 비용은 막습니다. 기존 비로그인 계산 한도(30회)와 키 접두(operation id)가 달라 따로 셉니다.
* **계약:** 다섯 operation의 응답 목록에 `'429': TooManyRequests`를 더합니다. 계약은 실제로 나는 응답만 적는다는 규칙(S93, `api/contract_test.go`의 `TestContract_ResponsesMatchImplementation`)에 따른 것이고, 그 시험의 "`completeAppleWebLogin`에는 429가 없음" 확인을 "있음"으로 바꿉니다. 하위 호환 추가라 minor를 올리고(1.14.0) `docs/contracts/README.md` 자기 행과 `CHANGELOG.md`를 고칩니다. app은 지금도 `default` 응답으로 받으므로 깨지지 않습니다.
* **위치:** 기존 `RateLimit`을 operation 목록과 값 묶음 여러 개를 받도록 넓힙니다. 로그인 operation에는 App Check가 없으므로 한도가 첫 관문입니다(본문 검증보다 앞, 비로그인 계산 셋은 지금처럼 App Check 바로 안쪽).
* **한도를 걸지 않는 것(결정 행에 근거):**
  * `refreshToken`: 앱을 열 때마다 부르므로 NAT 뒤 사용자가 아침 알림 시간에 함께 막힐 수 있습니다. 외부 호출 없이 256비트 토큰의 해시를 색인으로 한 번 찾는 값싼 요청이라 남용의 비용이 작고, 추측으로 맞힐 수 없습니다.
  * `revenuecatWebhook`, `admobRewardCallback`: 보내는 쪽이 제공자 서버라 IP 한도가 정상 콜백을 막을 수 있습니다. 둘 다 인증(해시 상수 시간 비교, ECDSA 서명)을 먼저 하고, 서명 키와 결과는 캐시합니다.

### 4.4 server-Q1-13 (c): IP 해시를 HMAC으로

* 요청 한도 키를 `<operation>:<HMAC-SHA256(키, IP 묶음) hex>`로 바꿉니다. salt 없는 SHA-256은 IPv4 전수 대입으로 되돌릴 수 있기 때문입니다.
* 키는 새 Secret `RATE_LIMIT_HASH_KEY`(32바이트 이상)입니다. `APP_ENV`가 `local`이 아니면 필수이고 짧으면 시작하지 않습니다. 로컬은 고정 개발용 값입니다. Secret 틀과 `server-runtime` 접근 권한은 Terraform에, 값은 사용자가 넣습니다(D98 대장에 새 행).
* 키를 바꾸면 그 시점의 카운터가 새로 시작될 뿐이라 이전 행을 옮기지 않습니다. 기존 SHA-256 키 행은 하루 안에 retention이 지웁니다.
* 문의 한도 키(`createInquiry:<계정 id>`)는 IP가 아니라 그대로 둡니다.

### 4.5 server-Q1-12: 공통 보안 헤더

* 모든 응답에 `X-Content-Type-Options: nosniff`를 붙이는 미들웨어를 가장 바깥에 둡니다.
* 응답에 `Cache-Control`이 없으면 `no-store`를 넣습니다. handler가 이미 정한 값(법적 문서, 지원 페이지, App Link 파일 등)은 그대로 둡니다. 헤더를 쓰기 직전(`WriteHeader`)에 확인하는 `ResponseWriter` 감싸기로 구현합니다.
* `server-ops`에도 같은 미들웨어를 씁니다.

### 4.6 SRV-5: App Check 앱 id

* `APP_CHECK_APP_IDS`(쉼표 목록)를 더하고 토큰의 `sub`가 목록에 있어야 통과합니다. 목록 밖은 기존 App Check 실패와 같은 응답입니다.
* **빈 목록은 아무것도 허용하지 않습니다.** 설정 누락이 우회가 되지 않게 하려는 것입니다. 비어 있으면 시작 때 경고 로그를 한 번 남깁니다. 값은 staging과 prod에 Android와 iOS 앱 id 둘씩이고, 공개 값이라 tfvars에 둡니다. load는 Firebase 프로젝트에 앱이 없어 비워 두고, 부하 흐름은 App Check operation을 부르지 않아 영향이 없습니다.

### 4.7 server-Q1-6: 보상 광고 단위 허용 목록

* `ADMOB_REWARDED_AD_UNITS`(광고 단위 id의 숫자 부분, 쉼표 목록)를 더합니다. 서명과 시각 검증을 통과한 콜백의 `ad_unit`이 목록 밖이면 권한을 주지 않고 저장하지 않으며, 기존의 검증 실패 콜백과 같은 응답으로 답합니다. 로그에는 목록 밖이라는 사실과 그 `ad_unit`(공개 값)만 남깁니다.
* 빈 목록은 아무것도 허용하지 않습니다(§4.6과 같은 원칙, 비면 시작 때 경고 로그). 값은 실제 보상형 단위 둘이고 staging과 prod tfvars에 둡니다. load는 광고가 없어 비워 둡니다. staging 테스트 보상 경로(S131)는 콜백을 거치지 않아 영향이 없습니다.

### 4.8 SRV-4: `APP_ENV` 필수

Cloud Run에서 돌 때(`K_SERVICE` 또는 `CLOUD_RUN_JOB` 환경 변수가 있을 때) `APP_ENV`가 비면 시작하지 않습니다. 로컬 개발에서는 지금처럼 `local`이 기본값입니다. `serve`, `ops-serve`, Job 명령이 같은 설정 함수를 쓰므로 한 곳에서 고칩니다.

### 4.9 server-Q1-5, SRV-2, SRV-3, SRV-10: 의존성, 이미지, govulncheck

* goldmark를 v1.8 이상, golang.org/x/net을 v0.63.0 이상으로 올립니다. goldmark는 법적 문서 변환에만 쓰므로 `go generate ./legal/` 결과가 그대로인지 확인합니다(바뀌면 변환 차이를 PR에 적음).
* `go.mod`에 `toolchain go1.27.4`를 둡니다.
* `Dockerfile`의 빌드 이미지는 `golang:1.27.4@sha256:<digest>`, 실행 이미지는 distroless `static-debian12:nonroot@sha256:<digest>`로 고정합니다. `GO_VERSION` build arg는 없애고, CI에 `Dockerfile`의 Go 패치 버전과 `go.mod` `toolchain`이 같은지 보는 검사를 둡니다. 배포 workflow가 넘기던 `GO_VERSION`도 지웁니다.
* server workflow의 `own` 범위에 `govulncheck ./...`(기본 태그와 `-tags staging`)를 더합니다. 도달 가능한 취약점이 있으면 실패합니다.
* digest 갱신 PR(Dependabot `docker` 생태계, `/server`)은 `.github/dependabot.yml`이 지휘 소유라 `to:root` Issue로 요청합니다. Dependabot 경보는 점검 뒤 켜져 있습니다(2026-12-03 열린 경보는 모두 `web/`이고 server는 0건).

### 4.10 server-Q1-8, INFRA-3: 데이터 접근 감사 로그

bootstrap에 `google_project_iam_audit_config`를 둡니다(세 환경).

| 서비스 | 로그 종류 | 남는 것 |
| --- | --- | --- |
| `secretmanager.googleapis.com` | `DATA_READ` | Secret 값 읽기(누가, 언제) |
| `iam.googleapis.com` | `ADMIN_READ`, `DATA_READ` | 서비스 계정 토큰 발급(impersonation, WIF 배포). Google 문서가 WIF 토큰 교환 기록에 Admin Read를 안내함 |
| `cloudsql.googleapis.com` | `DATA_WRITE` | DB 사용자 만들기, 고치기, 지우기(`postgres` 재생성 추적), IAM DB 로그인 |
| `iap.googleapis.com` | `DATA_READ` | 운영 API 접근(staging, prod. runbook ⑨ "prod 권장"을 이것으로 대신) |

* 로그는 `_Default`(90일, S164)에 남습니다. 양은 작다고 보고, 적용 뒤 첫 주의 사용량을 콘솔에서 확인해 결정 행에 적습니다.
* `cloudsql` `DATA_READ`(쿼리 데이터 접근)는 켜지 않습니다. 양이 크고 운영 접근은 `ops_audit`이 남깁니다.

### 4.11 server-Q1-9, INFRA-2: RevenueCat 연동 키

* **권한은 그대로 둡니다(근거):** RevenueCat이 프로젝트 단위 Pub/Sub Editor와 Monitoring Viewer를 요구하고, 바꾸면 반영에 최대 36시간이 걸려 결제 알림이 끊길 위험이 있습니다. 이 계정은 DB, Secret, 사용자 데이터에 닿지 않습니다.
* **용도와 위치를 기록합니다:** RevenueCat의 Google Play 구매 검증과 실시간 알림 전용, 키는 RevenueCat에 올린 것 하나, 로컬 사본 없음. Terraform 밖 자원이라 `docs/local-values.md` K10 행을 실제 상태로 고칩니다(server 행이면 이 PR에서, 아니면 지휘 요청).
* **교체 주기와 절차(runbook):** 1년마다, 그리고 유출이 의심될 때. 새 키 만들기 → RevenueCat에 올리기 → 콘솔에서 유효 확인(최대 36시간) → 옛 키 지우기 → 내려받은 파일 지우기.
* **조직 정책(사용자 작업, 권고):** `iam.disableServiceAccountKeyCreation`을 조직에 켜고, 교체 때만 잠시 풉니다. 조직 설정이라 `to:root` 요청에 함께 적습니다.

### 4.12 server-Q1-11: staging 테스트 비밀 교체 주기

* 90일마다, 그리고 T1 테스터 구성이 바뀌거나 유출이 의심될 때 바꿉니다.
* 절차(runbook): 새 Secret 버전 추가 → staging 재배포(환경 변수는 인스턴스 시작 때 정해짐) → 로컬 원본(`$MYUNGLI_LOCAL_DIR/server/staging/`)과 E2E relay, load 값 바꾸기 → 옛 버전 끄기.
* 접근 추적은 §4.10의 Secret Manager 읽기 로그로 합니다.

## 5. 결정 행

* **S171 클라이언트 IP 판별:** §4.2. S135의 `TRUSTED_PROXY_HOPS`를 대체합니다(S135 일부를 "→ S171"로 줄임). staging 진단 결과를 더합니다.
* **S172 Q1 뒤처리:** §4.1, §4.3~§4.12의 결정과 미조치 근거, 사용자 작업, 비공개 IP 전환을 출시 뒤로 미루는 이유와 그때 할 일.
* 두 행 모두 `사용자 영향: 없음`입니다(화면 변화 없음. 대장 문구 수정은 `to:root` Issue 번호를 S172 근거 칸에 적음).

## 6. 사용자 작업 (PR 본문과 runbook에 순서대로)

환경마다 같은 순서입니다. Secret 틀은 Terraform env apply, 곧 병합 뒤 첫 `deploy-server` 실행이 만들므로 그 전에 값을 넣으면 NOT_FOUND입니다. 값이 없는 동안 server 배포는 건너뛰어(기존 revision 유지) 안전합니다.

| 때 | 작업 |
| --- | --- |
| PR 병합 전 | (가) staging `postgres` 삭제(migrate 전에 필요), bootstrap apply(staging): 감사 로그 설정 |
| PR 병합 뒤 | (나) 첫 `deploy-server`가 Secret 틀을 만들고 server 배포는 건너뜀 → (다) staging `RATE_LIMIT_HASH_KEY` 값 넣기 → (라) `deploy-server` 다시 실행 |
| 승격 PR 전 | (가) prod `postgres` 삭제, bootstrap apply(prod) |
| 승격 뒤 | (나) 첫 prod 배포가 Secret 틀을 만들고 건너뜀 → (다) prod `RATE_LIMIT_HASH_KEY` 값 넣기 → (라) `deploy-server` 다시 실행(승인 필요) |
| 다음 부하 측정 전 | (가) load `postgres` 삭제, bootstrap apply(load, 감사 로그와 기본 Compute 계정 정리) → (나) `deploy-server`(target `load`)가 Secret 틀을 만들고 건너뜀 → (다) load `RATE_LIMIT_HASH_KEY` 값 넣기 → (라) `deploy-server` 다시 실행 |
| 아무 때나 | 조직 정책 `iam.disableServiceAccountKeyCreation`(지휘 요청 Issue로 안내) |

## 7. 시험

* `ClientIP`: Hosting 경유(맨 오른쪽 Google 대역), 직접 주소(앞에 붙인 값 무시), 헤더 없음, 값 하나, IP가 아닌 값, IPv6, cloud.json 대역(Google 대역으로 보지 않음)을 표 시험으로.
* `googleranges`: 내장 목록이 읽히고, goog에만 있는 주소와 cloud에도 있는 주소를 구분하는지.
* 요청 한도: 로그인 operation이 60회에서 막히고 비로그인 계산과 따로 세는지, `refreshToken`과 콜백은 감싸지 않는지, 키가 HMAC이고 IP 원문과 SHA-256 값이 키에 없는지.
* 보안 헤더: 모든 응답의 `nosniff`, `Cache-Control`이 없을 때만 `no-store`.
* 설정: Cloud Run 환경 변수가 있을 때 빈 `APP_ENV`, 비어 있거나 짧은 `RATE_LIMIT_HASH_KEY`가 시작을 막는지.
* App Check: 목록 밖 `sub`와 빈 목록이면 모두 거부. AdMob: 목록 밖 `ad_unit`과 빈 목록이면 부여와 저장이 없는지.
* 계정 삭제: 그 계정의 `createInquiry` 한도 행이 지워지는지(DB 시험).
* `CheckLoginRoles`: `postgres`가 있으면 실패하는지.
* Terraform: `fmt`, `validate`(env, bootstrap), staging `plan`에서 `sql.tf` 변경이 재시작 없는 in-place인지.
* 의존성: 로컬 `govulncheck ./...`(두 태그)가 깨끗한지, `go generate ./legal/` 차이 없음, `docker build`.
* staging 배포 뒤: `/test/v1/client-ip`를 공개 주소와 직접 주소로 불러 판별 결과 확인, 앱 로그인과 App Check 통과, 운영 CLI `server ops` 조회 한 번.
