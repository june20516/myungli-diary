# 배포 Terraform

설계는 [`server/docs/specs/2026-10-28-p9-deploy-design.md`](../../docs/specs/2026-10-28-p9-deploy-design.md), 결정은 S121입니다.

| 디렉터리 | 누가 apply | 내용 |
| --- | --- | --- |
| `bootstrap/` | 사용자, 프로젝트마다 로컬에서 한 번(staging, prod, 부하 전용 load) | API, state bucket, Artifact Registry, WIF, `deployer`, `planner`, 알림 받는 곳(메일)과 예산(S133), Cloud Run 요청 로그 제외(S136), 로그 보관 90일(S164), 부하 프로젝트만 결과 bucket(L1-2b) |
| `env/` | GitHub Actions(`deploy-server.yml`) | VPC, Cloud SQL, Secret 틀, Cloud Run 엔진과 server, Job, Scheduler, 알림 정책과 uptime check(S133) |

## 처음 한 번 (프로젝트마다)

bootstrap state의 원본은 그 프로젝트의 state bucket `<프로젝트>-tfstate` 안 `bootstrap/default.tfstate`입니다(D98, `docs/local-values.md` K12). 저장소 안에는 state를 두지 않습니다. bucket은 버전 관리가 켜져 있어 지난 state를 되살릴 수 있습니다.

1. `gcloud auth application-default login`
2. `cd server/deploy/terraform/bootstrap`
3. 프로젝트를 고르고 init합니다. 다른 프로젝트로 바꿀 때도 같은 명령을 씁니다(`-reconfigure`).

   ```sh
   env=staging; project=myungli-diary-staging   # prod는 env=prod; project=myungli-diary
   terraform init -reconfigure -backend-config="bucket=${project}-tfstate" -backend-config="prefix=bootstrap"
   ```

   state bucket이 아직 없는 새 프로젝트는 아래 "새 프로젝트"를 먼저 합니다.
4. 로컬 값 파일을 준비하고(아래 "알림과 예산 값") apply합니다. `staging.tfvars`, `prod.tfvars`에 프로젝트와 environment가 짝으로 있습니다. deployer는 그 environment의 배포 브랜치 job만 씁니다(staging과 load는 `staging`, prod는 `main`, 아래 "배포 브랜치").

   ```sh
   terraform apply -var-file="$env.tfvars" -var-file="${MYUNGLI_LOCAL_DIR:-$HOME/.config/myungli}/server/$env/observability.tfvars"
   ```
5. 출력값을 GitHub 저장소 변수로 넣습니다.

| 변수 | 값 |
| --- | --- |
| `GCP_WIF_PROVIDER_STAGING`, `GCP_WIF_PROVIDER_PROD` | `workload_identity_provider` |
| `GCP_DEPLOYER_STAGING`, `GCP_DEPLOYER_PROD` | `deployer_email` |
| `GCP_PLANNER_STAGING`, `GCP_PLANNER_PROD` | `planner_email` |
| `DEPLOY_ENABLED` | `true` (두 프로젝트 bootstrap과 아래 준비가 끝난 뒤) |

6. GitHub environment `staging`, `prod`를 만들고, "Deployment branches"를 staging은 `staging`, prod는 `main`으로 제한합니다. prod에는 필수 승인자를 둡니다. WIF도 environment와 배포 브랜치 ref를 함께 보지만 이 제한은 이중 장치입니다.
7. Secret 값을 넣습니다. Secret 틀은 첫 `deploy-server` 실행(env apply)이 만들고, server 배포는 값이 들어올 때까지 건너뜁니다. Secret 값을 바꾼 뒤에는 `deploy-server`를 다시 돌려야 새 revision이 새 값을 읽습니다.

```sh
printf '%s' "<값>" | gcloud secrets versions add JWT_SIGNING_KEY --project <프로젝트> --data-file=-
```

Secret 목록: `JWT_SIGNING_KEY`, `TOKEN_ENCRYPTION_KEY`, `KAKAO_ADMIN_KEY`, `APPLE_PRIVATE_KEY`, `REVENUECAT_API_KEY`, `REVENUECAT_WEBHOOK_AUTH`, `RESEND_API_KEY`(문의 메일, S134), `LEGAL_BUSINESS_INFO`(법적 문서 사업자 정보, 아래 절, S157), `RATE_LIMIT_HASH_KEY`(요청 한도 키의 HMAC 키, 32바이트 이상, #1253), `OPS_OPERATORS`(운영 API 허용 목록, 아래 "운영 API", S170), staging만 `TEST_LOGIN_SECRET`, `toss_enabled = true`인 환경만 `TOSS_MTLS_PEM`(앱인토스 mTLS 인증서와 개인 키를 이어 붙인 PEM, S182). 토스는 `toss_enabled = true`와 설정 둘(`TOSS_APP_ORIGINS`, `TOSS_CONTENT_SKUS`)을 apply해 틀을 만들고, 값을 넣은 뒤 server를 배포합니다(값이 없는 동안 배포를 건너뜀). `RESEND_API_KEY`는 값을 넣은 뒤 env tfvars의 `support_mail_enabled`를 `true`로 바꿔야 server에 붙습니다(그 전에는 문의 접수만 503). 키 교체 때는 tfvars에 이전 키 id를 넣으면 `JWT_PREVIOUS_KEY`, `TOKEN_PREVIOUS_KEY` 틀이 생깁니다. staging은 `billing_enabled = false`인 동안 `REVENUECAT_API_KEY`, `REVENUECAT_WEBHOOK_AUTH` 값이 없어도 server를 배포합니다(결제만 꺼짐, S123). 값을 넣고 env tfvars의 결제 설정 둘을 채운 뒤 `true`로 바꿉니다.

### 운영 API (`server-ops`, S170)

env apply가 IAP를 켠 Cloud Run 서비스 `server-ops`, 서비스 계정 `server-ops`, 그 DB 사용자, IAP 서비스 에이전트의 `run.invoker`, Secret `OPS_OPERATORS` 틀을 만듭니다. 사람 DB 계정은 만들지 않습니다. 사람이 할 일은 [`server/docs/runbook/ops.md`](../../docs/runbook/ops.md) "준비" 순서를 따릅니다.

* env apply 전에: bootstrap apply(IAP API, deployer의 `roles/iam.serviceAccountViewer`)와 IAP 서비스 에이전트 만들기(`gcloud services identity create --service=iap.googleapis.com --project=<프로젝트>`). 에이전트가 없으면 `server-ops`의 invoker 부여에서 apply가 실패합니다.
* OAuth 동의 화면 외부, IAP용 맞춤 웹 OAuth 클라이언트, 데스크톱 OAuth 클라이언트(`programmatic_clients`)를 IAP 설정에 넣습니다(staging은 했음).
* 운영자 메일은 개인정보라 tfvars에 두지 않습니다(D74). 운영자 IAP 접근(`roles/iap.httpsResourceAccessor`, 서비스 단위)과 `OPS_OPERATORS` 값은 runbook "운영자 등록과 빼기"의 명령으로 사람이 넣습니다. `OPS_OPERATORS`에 값이 없으면 `deploy-server`는 `server-ops` 갱신만 건너뜁니다. 값이 있으면 workflow가 Secret을 환경 변수가 아니라 볼륨(버전 `latest`, 경로는 `ops_env`의 `OPS_OPERATORS_FILE`)으로 붙이고, `server-ops`가 1분마다 다시 읽으므로 목록을 바꿀 때 다시 배포하지 않아도 됩니다. Terraform은 이 볼륨을 관리하지 않습니다(`ignore_changes`).
* `ops_env`는 `DB_MIGRATOR_USER`, `DB_RUNTIME_USER`, `DB_OPS_USER`도 넘깁니다. `server-ops`가 기동 때 역할 분리와 예상 밖 로그인 role(사람 DB 계정)을 검사해 어긋나면 뜨지 않습니다(migrate와 같은 검사).
* 배포는 `server-ops` 갱신 전에 `server/deploy/check-ops-sa.sh`로 그 계정을 빌려 쓸 수 있는 주체를 검사하고, deployer 밖 주체가 있거나, `iam.securityAdmin`, `iam.roleAdmin`, 커스텀 역할 바인딩이 있으면 멈춥니다. 폴더와 조직 단위 부여는 사람이 runbook 6절의 명령으로 확인합니다. 고치는 법은 runbook "배포 검사가 멈췄을 때"입니다.

### 법적 문서 사업자 정보

이용약관과 처리방침 원문의 빈자리(`{{business.name}}` 등)를 server가 기동할 때 채우는 값입니다(D126 ②, S157). 공개 저장소에 적지 않으므로(D74) 환경마다 `$MYUNGLI_LOCAL_DIR/server/<환경>/legal-business.json`(폴더 700, 파일 600, `docs/local-values.md` K16)에 두고 Secret `LEGAL_BUSINESS_INFO`에 넣습니다. staging과 load는 가짜 값이어도 됩니다. 언어 셋과 다섯 값이 모두 있어야 하고, 하나라도 빠지면 server가 시작하지 않습니다.

```json
{
  "ko": {"name": "<상호>", "representative": "<대표자>", "address": "<사업장 주소>", "registrationNumber": "<사업자등록번호>", "mailOrderNumber": "<통신판매업 신고번호>"},
  "en": {"name": "...", "representative": "...", "address": "...", "registrationNumber": "...", "mailOrderNumber": "..."},
  "ja": {"name": "...", "representative": "...", "address": "...", "registrationNumber": "...", "mailOrderNumber": "..."}
}
```

```sh
gcloud secrets versions add LEGAL_BUSINESS_INFO --project <프로젝트> --data-file="$MYUNGLI_LOCAL_DIR/server/<환경>/legal-business.json"
```

값을 바꾼 뒤에는 `deploy-server`를 다시 돌립니다.

### 알림과 예산 값

알림 받는 메일 주소, 결제 계정 id, 월 예산은 공개 저장소에 적지 않습니다(D74, D98 L3, `docs/local-values.md` K14). 환경마다 `$MYUNGLI_LOCAL_DIR/server/<환경>/observability.tfvars`(폴더 700, 파일 600)에 둡니다.

```hcl
alert_email        = "<알림 받을 메일>"
billing_account_id = "<XXXXXX-XXXXXX-XXXXXX>"   # gcloud billing projects describe <프로젝트> 의 billingAccountName 뒷부분
budget_amount      = <정수>                      # 결제 계정 통화 기준 월 예산
budget_currency    = "<KRW 또는 USD 등>"          # 결제 계정 통화와 같아야 합니다
```

* apply하는 사용자에게 결제 계정의 Billing Account Costs Manager 이상 역할이 있어야 예산을 만들 수 있습니다.
* 알림이 그 주소로 정말 오는지는 S133의 staging 시험 오류(`GET /test/v1/server-error`)로 확인합니다(`server/docs/runbook/alerts.md` 1절).
* env의 알림 정책은 이 channel을 이름(`myungli-alerts`)으로 찾으므로, **알림 정책이 든 env를 처음 배포하기 전에 두 프로젝트 bootstrap을 이 파일로 다시 apply해야 합니다.** 그 전에는 PR의 plan이 channel을 찾지 못해 실패합니다.

### 새 프로젝트

state bucket은 bootstrap이 만들지만 backend가 그 bucket을 쓰므로, 처음에는 bucket만 손으로 만들고 Terraform으로 가져옵니다.

```sh
gcloud storage buckets create "gs://${project}-tfstate" --project "$project" --location asia-northeast3 \
  --uniform-bucket-level-access --public-access-prevention
gcloud storage buckets update "gs://${project}-tfstate" --versioning
terraform init -reconfigure -backend-config="bucket=${project}-tfstate" -backend-config="prefix=bootstrap"
terraform import -var-file="$env.tfvars" -var-file="${MYUNGLI_LOCAL_DIR:-$HOME/.config/myungli}/server/$env/observability.tfvars" google_storage_bucket.tfstate "${project}-tfstate"
terraform apply -var-file="$env.tfvars" -var-file="${MYUNGLI_LOCAL_DIR:-$HOME/.config/myungli}/server/$env/observability.tfvars"
```

## DB 계정 (S137)

| DB 사용자 | 서비스 계정 | 권한 | 쓰는 곳 |
| --- | --- | --- | --- |
| `server-migrator@<프로젝트>.iam` | `server-migrator` | `cloudsqlsuperuser`, 표의 주인 | Job `server-migrate`, `server-seed` |
| `server-runtime@<프로젝트>.iam` | `server-runtime` | `myungli_app` 구성원(읽기와 쓰기만) | serve, Job `server-retention`, `server-precompute`, `server-notify`, `server-smoke` |
| `server-ops@<프로젝트>.iam` | `server-ops` | `myungli_ops` 유일한 구성원(운영 API 권한만, S170) | 서비스 `server-ops`(`ops-serve`) |

`migrate up`은 `DB_RUNTIME_USER`를 `myungli_app` 구성원으로, `DB_OPS_USER`를 `myungli_ops` 구성원으로 두고, 런타임 사용자가 `cloudsqlsuperuser`에 속하거나 두 사용자의 역할이 섞이거나 `myungli_ops`에 `DB_OPS_USER` 밖 구성원이 있으면 실패합니다. 실패하면 런타임 DB 사용자를 지우고 다시 배포해 Terraform이 역할 없이 다시 만들게 합니다(`database_roles`는 provider가 다시 읽지 않아 목록 수정만으로는 거둬지지 않음).

```sh
gcloud sql users delete "server-runtime@${project}.iam" --instance myungli-pg --type cloud_iam_service_account --project "$project"
```

staging은 이 구조로 바꿀 때 데이터베이스 `myungli`와 런타임 DB 사용자를 지우고 배포가 다시 만들게 했습니다(2026-11-04). 다시 할 일은 아닙니다.

## 부하 환경 (L1, D104)

부하 테스트는 부하 전용 프로젝트 `myungli-diary-load`에서 돌립니다(L1 plan `server/docs/plans/2026-11-04-l1-load-test.md`, 외부 준비물 E21). 같은 env Terraform을 `env/load.tfvars`로 띄웁니다. staging 빌드(테스트 로그인)이고, SQL 크기는 prod와 같으며, Scheduler는 켜지 않습니다. GitHub environment 이름은 `load`이고 `APP_ENV`는 `staging`입니다.

### 처음 한 번 (사용자, E21)

1. 프로젝트를 만들고 결제 계정을 연결합니다.

   ```sh
   project=myungli-diary-load
   gcloud projects create "$project" --name "myungli-diary-load"
   gcloud billing projects link "$project" --billing-account <결제 계정 id>
   ```
2. Firebase 콘솔에서 "프로젝트 추가 → 기존 Google Cloud 프로젝트"로 `myungli-diary-load`를 고릅니다. Hosting 기본 사이트 `myungli-diary-load.web.app`이 생깁니다. 앱 등록과 Analytics는 필요 없습니다. 프로젝트 설정의 **Project number**는 `env/load.tfvars`의 `project_number`에 있습니다(2026-11-04 채움).
3. 알림과 예산 값 `$MYUNGLI_LOCAL_DIR/server/load/observability.tfvars`를 위 "알림과 예산 값"과 같은 형식으로 만듭니다(K14). 예산은 부하 회차 비용에 맞춰 정합니다.
4. bootstrap을 "새 프로젝트" 순서로 apply합니다(`env=load; project=myungli-diary-load`). bootstrap 코드 변경이 아니라 새 프로젝트에 처음 apply하는 것이라 D103 묶음과 상관없습니다.
5. GitHub 저장소 변수 `GCP_WIF_PROVIDER_LOAD`, `GCP_DEPLOYER_LOAD`에 bootstrap 출력 `workload_identity_provider`, `deployer_email`을 넣습니다. GitHub environment `load`를 만들고 "Deployment branches"를 `staging`으로 제한합니다. 필수 승인자는 두지 않아도 됩니다.
6. `deploy-engine`을 `staging` 브랜치에서 `workflow_dispatch`, target `load`로 돌려 `engine:current`를 push합니다.
7. `deploy-server`를 target `load`로 한 번 돌립니다. env apply가 Secret 틀을 만들고, 값이 없어 server 배포는 건너뜁니다.
8. Secret 값을 **새로** 만들어 넣습니다. staging 값을 복사하지 않습니다. 같은 JWT 서명 키를 쓰면 부하 환경에서 받은 토큰이 staging에서도 통하기 때문입니다. 테스트 로그인만 쓰므로 Kakao와 Apple 키는 실제로 불리지 않아, 형식만 맞는 새 값을 넣습니다. 값은 화면에 나오지 않고 바로 Secret으로 들어갑니다.

   ```sh
   project=myungli-diary-load
   add() { gcloud secrets versions add "$1" --project "$project" --data-file=-; }
   openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256 | add JWT_SIGNING_KEY   # ES256 PKCS8 PEM
   openssl rand -base64 32 | tr -d '\n' | add TOKEN_ENCRYPTION_KEY                       # AES-256 base64
   openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256 | add APPLE_PRIVATE_KEY # 쓰이지 않는 자리값
   openssl rand -hex 16 | tr -d '\n' | add KAKAO_ADMIN_KEY                               # 쓰이지 않는 자리값
   openssl rand -base64 32 | tr -d '\n' | add TEST_LOGIN_SECRET
   ```

   `TEST_LOGIN_SECRET`은 부하 스크립트가 Secret Manager에서 바로 읽으므로 따로 적어 두지 않습니다.
9. `deploy-server`를 target `load`로 다시 돌립니다. 이번에는 server가 배포되고 Hosting이 연결됩니다.

### 생성기 Job 준비 (사용자, 한 번, L1-2b)

부하 생성기 Job `load-k6`(env `load.tf`)는 결과를 bucket `myungli-diary-load-load-results`에 씁니다. deployer는 bucket을 만들 권한이 없으므로 bootstrap이 만들고, deployer에게 그 bucket 하나의 관리 권한을 줍니다. env apply가 이 bucket에 기대므로 D103 ②의 **지금 apply 필요**입니다. apply할 곳은 부하 프로젝트뿐입니다. staging과 prod는 `environment`가 `load`가 아니라 바뀌는 것이 없어 묶음에도 넣지 않습니다.

```sh
cd server/deploy/terraform/bootstrap
env=load; project=myungli-diary-load
terraform init -reconfigure -backend-config="bucket=${project}-tfstate" -backend-config="prefix=bootstrap"
terraform plan -var-file="$env.tfvars" -var-file="${MYUNGLI_LOCAL_DIR:-$HOME/.config/myungli}/server/$env/observability.tfvars"   # 2 to add만 있어야 합니다
terraform apply -var-file="$env.tfvars" -var-file="${MYUNGLI_LOCAL_DIR:-$HOME/.config/myungli}/server/$env/observability.tfvars"
```

그다음 `deploy-server` target `load`를 돌리면 env apply가 Job과 계정을 만들고, workflow가 스크립트 이미지(`server/load/Dockerfile`)와 `TEST_LOGIN_SECRET`을 붙입니다. 실행은 `server/load/README.md` "생성기 Job"입니다.

### 회차마다

1. `deploy-server` target `load`: 지워 둔 Cloud SQL을 다시 만들고 migrate, seed, server를 배포합니다.
2. 생성기 Job으로 계정을 만들고 측정합니다(`server/load/README.md` "생성기 Job").
3. `deploy-server` target `load-teardown`: Cloud SQL 인스턴스와 그에 기대는 자원(DB, DB 사용자, SQL 알림 정책)만 지웁니다. DB와 DB 사용자는 인스턴스와 함께 사라지므로 state에서만 빼고 인스턴스를 지웁니다(따로 지우면 연결이 남은 DB와 표를 가진 migrator 사용자에서 막힘). 지운 인스턴스 이름은 바로 다시 쓸 수 있습니다(Cloud SQL 문서 "Delete instances"). Secret, Cloud Run(요청이 없으면 인스턴스 0), 네트워크는 남기므로 다음 회차는 1부터 다시 하면 됩니다. 계정과 데이터는 회차마다 새로 만듭니다.

L1이 모두 끝나면 프로젝트를 지울지 지휘와 정합니다.

## 배포 브랜치 (D136)

PR은 모두 `staging`으로 들어가고, prod는 `staging → main` 승격 PR로만 나갑니다.

| 브랜치 | `deploy-server`, `deploy-engine` | 수동 실행(`workflow_dispatch`) |
| --- | --- | --- |
| `staging` push | staging 배포(승인 없음) | target `staging-prod`는 staging, `load`와 `load-teardown`은 부하 프로젝트 |
| `main` push(승격) | prod 배포(environment `prod` 승인) | target `staging-prod`는 prod만 |

WIF(bootstrap `deployer_wif`)와 GitHub environment의 "Deployment branches"가 같은 짝을 봅니다. staging과 load는 `staging`, prod는 `main`입니다(`bootstrap/main.tf`의 `local.deploy_branch`).

### 전환 때 한 번 (사용자, D103 ② 지금 apply 필요)

`staging` 브랜치를 만들고 environment 배포 브랜치 제한을 바꾼 직후, bootstrap을 **staging, load, prod 순서**로 apply합니다. apply 전까지 staging과 load 배포는 WIF에서 막히고(prod는 그대로 `main`이라 바뀌지 않음), 실패해도 다른 환경에는 손대지 않습니다. 명령은 위 "처음 한 번" 3, 4와 같습니다. `deployer_wif`는 member가 바뀌면 지우고 다시 만들어집니다.

```sh
env=staging; project=myungli-diary-staging   # 다음은 env=load; project=myungli-diary-load, 마지막 env=prod; project=myungli-diary
terraform init -reconfigure -backend-config="bucket=${project}-tfstate" -backend-config="prefix=bootstrap"
terraform plan  -var-file="$env.tfvars" -var-file="${MYUNGLI_LOCAL_DIR:-$HOME/.config/myungli}/server/$env/observability.tfvars"
terraform apply -var-file="$env.tfvars" -var-file="${MYUNGLI_LOCAL_DIR:-$HOME/.config/myungli}/server/$env/observability.tfvars"
```

이 변경으로 plan에 나오는 것은 staging과 load의 `deployer_wif` 교체(`@refs/heads/main` → `@refs/heads/staging`)뿐이고 prod는 바뀌지 않습니다. 아직 apply하지 않은 bootstrap 변경(D103 묶음)이 있으면 함께 보이니, 모르는 변경이면 apply하지 않고 server에 묻습니다.

**되돌리기:** `bootstrap/main.tf`의 `deploy_branch`를 `"main"` 하나로 되돌린 커밋에서 같은 순서로 apply하고, environment 제한도 `main`으로 되돌립니다.

## 배포 뒤 조합 확인 (D147, S169)

server나 엔진 배포 끝에서 판 맞춤 확인과 조합 확인(Job `server-smoke`)이 돕니다. 엔진이 뒤처졌으면 `deploy-server`가 같은 실행에서 엔진을 배포합니다. 실패했을 때 할 일은 [`server/docs/runbook/deploy.md`](../../docs/runbook/deploy.md)입니다.

## 첫 배포 순서

bootstrap → `deploy-engine`(`workflow_dispatch`, 엔진 이미지 `engine:current` push) → `deploy-server`(env apply가 엔진 서비스를 만들고 server를 배포). `engine:current`가 없으면 `deploy-server`는 요약만 남기고 끝납니다. Scheduler `retention-daily`는 첫 server 배포 때 켜집니다.

## 로컬 검사

```sh
docker run --rm -v "$PWD":/w -w /w/server/deploy/terraform/env hashicorp/terraform:1.17 init -backend=false
docker run --rm -v "$PWD":/w -w /w/server/deploy/terraform/env hashicorp/terraform:1.17 validate
docker run --rm -v "$PWD":/w -w /w/server/deploy/terraform hashicorp/terraform:1.17 fmt -check -recursive
```
