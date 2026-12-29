# 웹 배포

랜딩(`myungli-diary.app`, staging `staging.myungli-diary.app`)과 셀프 테스트 social(`social.myungli-diary.app`, staging `social.staging.myungli-diary.app`, WB2 #1418)은 Firebase Hosting의 web 전용 사이트 둘에 올립니다(WB1, 준비 메모 `docs/specs/2026-11-25-web-landing-design.md` §5). 사용자 준비물은 외부 준비물 E25(#1332)입니다.

| 경로 | 내용 |
| --- | --- |
| `../firebase.json` (`web/`) | Hosting 설정(사이트 target `landing`과 `social`, `app-ads.txt` 헤더, 캐시, 언어별 404, social 첫 화면 이동), 로컬 에뮬레이터 포트. Firebase 프로젝트 폴더가 `web/`이고 `public`(`site/dist`)은 그 안이어야 합니다. 밖이면 에뮬레이터는 받아도 `firebase deploy`가 거절합니다(#1379, `site/test/hosting.test.ts`가 미리 잡음) |
| `../.firebaserc` (`web/`) | 프로젝트별 target(`landing`, `social`) → 사이트 id |
| `terraform/` | 두 사이트, 커스텀 도메인, 배포 계정 `web-deployer`, WIF 연결. 사용자가 로컬에서 apply합니다 |
| `.github/workflows/deploy-web.yml` | staging push는 staging, main(승격)은 prod 배포 |

## 환경

| 환경 | Firebase 프로젝트 | Hosting 사이트 | 주소 | GitHub environment | 배포 브랜치 |
| --- | --- | --- | --- | --- | --- |
| staging | `myungli-diary-staging` | `myungli-diary-staging-landing` | `staging.myungli-diary.app` | `web-staging` | `staging` |
| staging | `myungli-diary-staging` | `myungli-diary-staging-social` | `social.staging.myungli-diary.app` | `web-staging` | `staging` |
| prod | `myungli-diary` | `myungli-diary-landing` | `myungli-diary.app` (`www`는 본 도메인으로) | `web-prod`(필수 승인자) | `main` |
| prod | `myungli-diary` | `myungli-diary-social` | `social.myungli-diary.app` | `web-prod`(필수 승인자) | `main` |

* 사이트 이름은 `<Firebase 프로젝트 id>-<표면>`입니다. WB2 social은 `-social`로 같은 규칙을 씁니다. 사이트 id는 Firebase 전역에서 유일해야 해서, 이미 누가 쓰고 있으면 apply가 실패합니다. 그때는 `-web` 접미로 바꾸고 이 표와 `.firebaserc`를 같이 고칩니다.
* 사이트 이름은 Firebase 안에서 사이트를 구분하는 이름이고 기본 주소 `<사이트 id>.web.app`이 됩니다. Cloudflare에는 이름을 만들지 않고 도메인 DNS 기록만 넣습니다.

## 계정과 권한

* 프로젝트마다 `web-deployer` 서비스 계정을 둡니다. 프로젝트 역할은 `roles/firebasehosting.admin`, `roles/serviceusage.serviceUsageConsumer`, `roles/run.viewer` 셋이고, Secret `LEGAL_BUSINESS_INFO` 하나만 읽을 수 있으며(아래 "사업자 정보"), server 배포 계정 `deployer`(Cloud Run, SQL 등)와 나눕니다.
* `roles/run.viewer`(읽기 전용)는 social `firebase.json`의 Cloud Run rewrite(`/v1/quizzes/**` → `server`, #1544) 때문입니다. Hosting 배포가 판을 확정할 때 대상 서비스를 조회해(`run.services.get`), 없으면 HTTP 403으로 멈춥니다(#1565). 서비스를 바꾸거나 배포할 권한은 없습니다.
  * 프로젝트 단위로 줍니다. Cloud Run 문서상 서비스 하나에만 거는 부여도 가능하지만, Firebase 문서가 Hosting rewrite 배포에 필요한 권한을 적지 않아 서비스 단위만으로 되는지 확인할 근거가 없고, web Terraform이 server 서비스 이름과 리전에 묶입니다. 근거: [Cloud Run IAM 역할](https://cloud.google.com/run/docs/reference/iam/roles)(`roles/run.viewer`에 `run.services.get` 포함), [Hosting과 Cloud Run](https://firebase.google.com/docs/hosting/cloud-run).
* GitHub Actions는 키 없이 Workload Identity로 들어옵니다. pool `github`과 provider는 server bootstrap이 만든 것을 같이 쓰고(저장소 변수 `GCP_WIF_PROVIDER_STAGING`, `GCP_WIF_PROVIDER_PROD` 그대로), 계정 연결은 `env_ref`(environment 이름과 브랜치) 하나만 허용합니다. 그래서 server의 `staging`, `prod` environment job은 `web-deployer`를, web의 job은 server `deployer`를 쓸 수 없습니다.
* **한계:** Hosting 권한은 사이트가 아니라 프로젝트 단위입니다. `web-deployer`는 같은 프로젝트의 다른 Hosting 사이트(api 주소의 기본 사이트)에도 배포할 수 있습니다. 배포 명령은 `--only hosting:landing`, `--only hosting:social`로 사이트를 하나씩 고릅니다.
* **run.viewer 범위:** `roles/run.viewer`는 프로젝트 단위라 server Cloud Run 서비스 설정(환경 변수 평문 값, 이미지)도 읽을 수 있습니다. 비밀은 Secret Manager 참조(`--set-secrets`, server 배포 workflow)라 `LEGAL_BUSINESS_INFO` 밖의 값은 읽지 못합니다.

## 처음 한 번 (사용자, E25)

server bootstrap(`server/deploy/terraform/README.md`)을 이미 apply한 두 프로젝트가 전제입니다(state bucket, WIF pool, Hosting API).

1. `gcloud auth application-default login`
2. 환경마다(staging 먼저):
   ```sh
   cd web/deploy/terraform
   env=staging; project=myungli-diary-staging     # prod: env=prod; project=myungli-diary
   terraform init -reconfigure -backend-config="bucket=${project}-tfstate" -backend-config="prefix=web"
   terraform apply -var-file="$env.tfvars"
   terraform output dns_records
   ```
3. `dns_records`가 비어 있으면 Firebase가 아직 값을 만들지 않은 것이니 잠시 뒤 `terraform apply -refresh-only -var-file="$env.tfvars"`로 새로 읽습니다. Cloudflare DNS에 `dns_records`의 기록을 넣습니다. **프록시는 끕니다**(회색 구름). 켜 두면 Firebase가 인증서를 발급하지 못합니다. 발급은 몇 분에서 하루까지 걸립니다. Firebase 콘솔 Hosting의 사이트 화면에서 도메인 상태가 "연결됨"이 되면 끝입니다.
4. GitHub 저장소 Settings의 Environments에서 `web-staging`(Deployment branches: `staging`)과 `web-prod`(Deployment branches: `main`, Required reviewers: 사용자)를 만듭니다. WIF도 environment와 브랜치를 함께 보지만 이 제한은 이중 장치입니다.
5. 저장소 변수 `WEB_DEPLOY_ENABLED`를 `true`로 둡니다. 그 뒤 staging에 `web/**`가 바뀌거나 `deploy-web`을 staging 브랜치에서 수동 실행하면 배포됩니다.

### social 사이트 더하기 (WB2, #1418)

랜딩을 이미 apply했다면 같은 명령으로 social 사이트와 도메인만 더해집니다(`social_site_id`, `social_domains`는 tfvars에 있음).

1. 환경마다(staging 먼저) 위 2번의 `terraform apply -var-file="$env.tfvars"` 뒤 `terraform output dns_records`에서 `social.<…>` 기록을 Cloudflare에 넣습니다(프록시 끔).
2. 저장소 변수 `WEB_SOCIAL_DEPLOY_ENABLED`를 `true`로 둡니다. 이 변수가 없으면 `deploy-web`은 랜딩만 올리고 social은 건너뜁니다(사이트가 없을 때 병합해도 랜딩 배포가 깨지지 않음).

확인: `curl -sI https://social.staging.myungli-diary.app/` → `HTTP/2 302`(테스트 시작으로), `curl -s https://social.staging.myungli-diary.app/robots.txt` → `Disallow: /`.

확인: `curl -sI https://staging.myungli-diary.app/app-ads.txt` → `HTTP/2 200`, `content-type: text/plain; charset=utf-8`.

## 사업자 정보 (약관과 처리방침, D162)

약관과 처리방침 원문의 빈자리(`{{business.name}}` 등)는 배포 빌드가 Secret Manager `LEGAL_BUSINESS_INFO` 값으로 채웁니다. Secret과 값의 형식은 server가 관리합니다(`server/deploy/terraform/README.md` "법적 문서 사업자 정보").

* `deploy-web`이 값을 러너 임시 파일로 받아 빌드에 경로(`LEGAL_BUSINESS_INFO_FILE`)만 넘깁니다. 권한이나 값이 없거나, 값이 비었거나, 쓰지 않는 글자(D93)가 있으면 빌드가 멈춥니다.
* PR과 로컬 빌드는 `(사업자명)` 같은 가짜 값을 씁니다.
* **값을 바꾸면 web을 다시 배포해야 페이지에 반영됩니다.** Secret에 새 버전을 넣은 뒤 `deploy-web`을 수동 실행합니다(staging은 `staging`, prod는 `main` 브랜치).

**권한 넣기(사용자, 환경마다 한 번):** `web-deployer`가 이 Secret을 읽는 권한은 `terraform/`에 있습니다. staging은 #1871 병합 전에, prod는 승격 전에 apply합니다. 명령은 위 "처음 한 번" 2번과 같습니다. plan은 `google_secret_manager_secret_iam_member.web_deployer_legal_business` 하나 추가(`Plan: 1 to add, 0 to change, 0 to destroy`)여야 합니다.

## 되돌리기

* 배포만 멈춤: 저장소 변수 `WEB_DEPLOY_ENABLED`를 `false`로(social만 멈추려면 `WEB_SOCIAL_DEPLOY_ENABLED`를 `false`로).
* 이전 판으로: Firebase 콘솔 Hosting의 사이트 출시 기록에서 이전 판을 "롤백"합니다.
* 모두 지움: 같은 init 뒤 `terraform destroy -var-file="$env.tfvars"`. 사이트, 도메인 연결, 계정이 지워지고, 사이트 id는 지운 뒤 한동안 다시 쓸 수 없습니다. Cloudflare 기록은 손으로 지웁니다.

## 로컬에서 보기

`web/`에서 `pnpm e2e`가 빌드 뒤 Hosting 에뮬레이터(랜딩 47291, social 47296: 에뮬레이터가 두 번째 사이트를 hub 47292, logging 47293을 피해 이 포트에 띄움)로 Playwright를 돌립니다. 눈으로 보려면 빌드한 뒤 `web/`에서 `pnpm exec firebase emulators:start --only hosting --project demo-myungli-web`.
