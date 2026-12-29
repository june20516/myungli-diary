# 운영 API runbook (S170, #1321, D145 ⑦)

사용자 지원, 장애, 정책 위반, 법령 요청에 대응할 때 prod DB에 사람이 붙지 않고, IAP로 막은 내부 운영 API(Cloud Run 서비스 `server-ops`)를 `server ops` 명령으로 불러서만 데이터를 보고 고칩니다. 사람 DB 계정은 없습니다. DB에는 운영 API의 서비스 계정 `server-ops`만 붙고, 모든 호출은 감사 기록(`ops_audit`)을 남깁니다. 설계는 [`server/docs/specs/2026-11-26-ops-commands-design.md`](../specs/2026-11-26-ops-commands-design.md)입니다.

이 문서에는 목적별로 언제 열어도 되는지(운영 기준)와 내부 통제 세부를 적지 않습니다(D145 ⑤⑥, 비공개 내부 관리계획).

아래 명령의 `<프로젝트>`는 `server/deploy/terraform/env/<환경>.tfvars`의 `project_id`, 리전은 `asia-northeast3`(`variables.tf`의 `region` 기본값)입니다. 운영자 메일은 개인정보라 저장소, tfvars, Issue, CI 로그에 적지 않습니다(D74). 명령에는 `<운영자 메일>`로 적고 실행할 때만 넣습니다.

## 1. 준비 (환경마다 한 번, 프로젝트 소유자가 실행)

staging은 2026-11-26 spike 때 ①의 IAP API 켜기, ②, ③을 이미 했습니다(IAP 서비스 에이전트, 동의 화면 외부, 맞춤 웹 클라이언트, 데스크톱 클라이언트, IAP 설정 둘 다). staging은 ①의 bootstrap apply와 ④ 이후를 합니다(②는 다시 해도 그대로입니다). prod는 처음부터 합니다.

① **bootstrap apply.** IAP API(`iap.googleapis.com`)를 켜고, deployer에 서비스 계정 보기 역할(`roles/iam.serviceAccountViewer`, 배포 검사가 `server-ops`의 키 목록을 읽음)을 더합니다. 명령은 [`server/deploy/terraform/README.md`](../../deploy/terraform/README.md) "처음 한 번" 3, 4입니다.

② **IAP 서비스 에이전트 만들기.** env apply가 이 에이전트에게 `server-ops`의 `roles/run.invoker`를 주므로 그 전에 있어야 합니다. 이미 있으면 그대로 둡니다.

```sh
gcloud services identity create --service=iap.googleapis.com --project=<프로젝트>
```

③ **OAuth 동의 화면과 클라이언트 두 개.** 운영자 계정이 프로젝트의 조직 밖(gmail)이라, IAP의 Google 관리 OAuth 클라이언트는 로그인을 거절합니다. Google Cloud 콘솔(APIs & Services)에서 합니다.

1. OAuth 동의 화면의 사용자 유형을 외부(External)로 둡니다.
2. 웹 애플리케이션 OAuth 클라이언트를 만듭니다(IAP 브라우저 로그인용). 승인된 리디렉션 URI에 `https://iap.googleapis.com/v1/oauth/clientIds/<웹 클라이언트 id>:handleRedirect`를 넣습니다.
3. 데스크톱 앱 OAuth 클라이언트를 만들고 JSON을 내려받아 `${MYUNGLI_LOCAL_DIR:-$HOME/.config/myungli}/server/<환경>/ops-oauth-client.json`(폴더 700, 파일 600, `docs/local-values.md` K20)으로 둡니다.
4. 두 클라이언트를 IAP 설정에 넣습니다. 설정 파일에는 secret이 들어가므로 저장소 밖 임시 경로에 만들고 끝나면 지웁니다.

   ```sh
   umask 077
   cat > "$TMPDIR/iap-settings.yaml" <<'EOF'
   access_settings:
     oauth_settings:
       client_id: <웹 클라이언트 id>
       client_secret: <웹 클라이언트 secret>
       programmatic_clients: [<데스크톱 클라이언트 id>]
   EOF
   gcloud iap settings set "$TMPDIR/iap-settings.yaml" --project=<프로젝트>
   rm "$TMPDIR/iap-settings.yaml"
   gcloud iap settings get --project=<프로젝트>   # programmatic_clients에 데스크톱 클라이언트 id가 있는지 봅니다
   ```

④ **첫 배포.** `deploy-server`를 그 환경으로 돌립니다. env apply가 `server-ops` 서비스를 만들지만, 아직 `OPS_OPERATORS` 값이 없으므로 `server-ops` 갱신(이미지와 env)은 건너뛰고 요약에 적습니다. 배포는 `server-ops` 계정 검사(`server/deploy/check-ops-sa.sh`)를 먼저 하고, 실패하면 멈춥니다(아래 5절).

⑤ **운영자에게 IAP 접근 주기.** 아래 2절 "운영자 등록"의 1번입니다. ④가 만든 `server-ops` 서비스에 줍니다.

⑥ **허용 목록 Secret `OPS_OPERATORS` 값 넣기.** 2절 "운영자 등록"의 2번입니다.

⑦ **다시 배포.** `deploy-server`를 다시 돌려 `server-ops`를 새 이미지와 `OPS_OPERATORS` Secret 볼륨(버전 `latest`, 경로 `OPS_OPERATORS_FILE`)으로 갱신합니다. 이 뒤로는 목록을 바꿀 때 다시 배포하지 않아도 됩니다(2절).

   **배포 확인(PR 검증 항목, staging 첫 배포에서 한 번):** `deploy-server` 실행의 migrate Job 로그에 "DB 사용자를 권한 묶음 구성원으로 두었습니다"가 있고 "로그인 가능한 DB role 확인 실패"나 "역할 분리 확인 실패"가 없는지 봅니다. 이어 `server-ops` 새 revision이 Ready이고 그 로그에 "운영 API 서버 시작"이 있으며 "DB 역할 확인 실패", "운영자 목록 읽기 실패"가 없는지 봅니다. 실패했으면 6절 "예상 밖 로그인 사용자"의 진단 절차를 따릅니다. 확인 결과는 #1321에 적습니다.

   ```sh
   gcloud run services describe server-ops --region asia-northeast3 --project <프로젝트> --format='value(status.conditions[0].type, status.conditions[0].status)'
   gcloud logging read 'resource.type="cloud_run_revision" AND resource.labels.service_name="server-ops"' --project <프로젝트> --freshness=1h --limit=50 --format='value(jsonPayload.message)'
   gcloud logging read 'resource.type="cloud_run_job" AND resource.labels.job_name="server-migrate"' --project <프로젝트> --freshness=1h --limit=50 --format='value(jsonPayload.message)'
   ```

⑧ **로그인.** 운영자 컴퓨터에서 한 번 합니다. 브라우저가 열리고, 운영자 Google 계정으로 로그인하면 `ops-oauth.json`(600, 운영 API 주소, 클라이언트 id와 secret, refresh token)이 생깁니다. 이 파일은 비밀(L2)이라 내용을 출력하거나 옮기지 않습니다.

```sh
cd server
api_url="$(gcloud run services describe server-ops --region asia-northeast3 --project <프로젝트> --format='value(status.url)')"
go run ./cmd/server ops login --env prod --api-url "$api_url"
go run ./cmd/server ops audit list --env prod --since 2026-12-01 --reason "등록 확인"
```

마지막 줄이 표를 내면 끝입니다(이 확인도 감사 행을 남깁니다). `--since` 날짜는 운영자 컴퓨터 시간대 기준이라 등록한 날짜를 그대로 넣으면 됩니다(S173). 로그인을 다시 하면 파일을 새로 씁니다. refresh token이 거절되면(비밀번호 변경, 접근 취소 등) 다시 로그인합니다.

⑨ **IAP 데이터 접근 로그:** bootstrap `audit.tf`가 켭니다(S172). 허용 목록 밖 거절은 `ops_audit`에 `denied` 행으로 남지만(7절), IAP가 앞에서 막은 요청과 `ops_audit`을 건너뛴 접근은 IAP 로그로만 보입니다.

## 2. 운영자 등록과 빼기

두 겹 모두에 넣어야 운영 API를 부를 수 있습니다. ① IAP 접근(`roles/iap.httpsResourceAccessor`, `server-ops` 서비스 단위) ② API 안 허용 목록 `OPS_OPERATORS`. IAP 바인딩이 실수로 넓어져도 목록 밖 계정은 403입니다. 값이 비면 모든 요청이 403입니다.

**운영자 등록**

1. IAP 접근을 서비스 단위로 줍니다. 프로젝트 단위로 주지 않습니다.

   ```sh
   gcloud iap web add-iam-policy-binding --member=user:<운영자 메일> --role=roles/iap.httpsResourceAccessor \
     --region=asia-northeast3 --resource-type=cloud-run --service=server-ops --project=<프로젝트>
   ```

2. `OPS_OPERATORS`에 새 버전을 넣습니다. 값은 쉼표로 나눈 운영자 메일 전체입니다(공백은 지우고 대소문자는 가리지 않음). 버전마다 전체 목록이므로 기존 운영자도 함께 적습니다. 값이 터미널 기록에 남지 않게 입력으로 받습니다.

   ```sh
   read -rs operators   # 쉼표로 나눈 메일 전체를 붙여 넣고 Enter
   printf '%s' "$operators" | gcloud secrets versions add OPS_OPERATORS --project <프로젝트> --data-file=-
   unset operators
   ```

3. 다시 배포하지 않아도 됩니다. `server-ops`는 Secret을 볼륨(버전 `latest`)으로 붙이고 1분(TTL)마다 다시 읽으므로, 새 버전은 늦어도 1분 뒤 떠 있는 인스턴스에도 반영됩니다. 처음 값을 넣을 때만(1절 ⑥) `deploy-server`가 필요합니다.
4. 운영자가 1절 ⑧로 로그인하고 확인합니다.

**운영자 빼기**

1. IAP 접근을 거둡니다. IAM 변경이 퍼지는 몇 분 뒤부터 이 단계에서 막힙니다.

   ```sh
   gcloud iap web remove-iam-policy-binding --member=user:<운영자 메일> --role=roles/iap.httpsResourceAccessor \
     --region=asia-northeast3 --resource-type=cloud-run --service=server-ops --project=<프로젝트>
   ```

2. 그 메일을 뺀 목록으로 `OPS_OPERATORS` 새 버전을 넣고(등록 2번과 같음), 이전 버전은 사용 중지합니다(`gcloud secrets versions disable <버전> --secret OPS_OPERATORS --project <프로젝트>`). 새로 넣은 버전은 사용 중지하지 않습니다. 사용 중인 버전이 없으면 `server-ops`가 목록을 읽지 못해 모든 요청을 503으로 거절합니다(fail-closed).
3. **1분(TTL)이 지나기 전에는 빼기가 끝난 것이 아닙니다.** 떠 있는 인스턴스는 마지막으로 읽은 목록을 1분까지 씁니다. IAP 바인딩 제거도 퍼지는 데 몇 분 걸리므로, 두 단계를 마친 뒤 1분 이상 지나야 빼기가 끝납니다. 다시 배포하지 않아도 됩니다.
4. 지금 바인딩을 확인합니다.

   ```sh
   gcloud iap web get-iam-policy --region=asia-northeast3 --resource-type=cloud-run --service=server-ops --project=<프로젝트>
   ```

**staging에서 한 번 확인할 것(빼기 반영):** 테스트 운영자(본인의 다른 Google 계정 등)를 1절 ⑧까지 등록해 둔 뒤, IAP 바인딩은 그대로 두고 그 메일을 뺀 `OPS_OPERATORS` 새 버전만 넣습니다. 1분 뒤 테스트 운영자로 `server ops account show`를 부르면 403(`운영 권한이 없습니다`)이어야 하고, 남은 운영자로 `server ops audit list --env staging --since <오늘> --reason "빼기 반영 확인"`을 부르면 테스트 운영자의 `denied` 행(`target`의 `route`)이 보여야 합니다. 1분이 지나도 통과하면 Cloud Run 볼륨 반영이 늦는 것이니 #1321에 적습니다. 확인 뒤 결과(걸린 시간)를 spec §2 표에 더합니다. 끝나면 테스트 운영자의 IAP 바인딩도 거둡니다.

빠진 운영자의 컴퓨터에 남은 `ops-oauth.json`은 IAP와 허용 목록에서 막히지만, 본인에게 지우라고 알리고 Google 계정의 연결된 앱 페이지에서 그 앱의 접근을 삭제하게 합니다(6절 "로컬 자격 파일"). 빠진 뒤의 호출은 허용 목록에서 막히면 `ops_audit`에 `denied` 행으로 남습니다.

## 3. 명령

모든 명령에 `--env staging|prod`(먼저 그 환경으로 로그인)와 `--reason "<사유>"`가 필수입니다. 아래는 `go run ./cmd/server`(`server/`에서)를 `server`로 줄여 씁니다. `--json`은 기계가 읽는 출력입니다.

**사유 규칙:** 앞뒤 공백을 뗀 뒤 1~500자이고, 줄바꿈(`\n`, `\r`, U+0085, U+2028, U+2029), NUL, 잘못된 UTF-8, `@`, 7자리 이상 숫자열은 안 됩니다. 숫자열은 숫자와 그 사이를 잇는 문자(공백, 탭, NBSP 같은 공백류 전부, `-`, `.`, `/`, `_`, 괄호, `+`)를 이어서 세므로 전화번호 형태도 걸립니다. 앞뒤에 숫자가 붙지 않은 점 날짜(`2026.11.26`, `2026.1.5`)만 숫자열로 세지 않습니다. 사유는 2년 보관되므로 **이름, 메일, 전화번호 같은 개인정보를 쓰지 않고 문의 번호나 Issue 번호만** 적습니다.

* 받는 예: `문의 #1234`, `Issue #1321 환불 확인`, `문의 #1203 결제 반영 확인`, `2026.11.26 장애`(점으로 쓴 날짜), `문의 #1234 #5678`
* 거절하는 예: `연락처 010-1234-5678`, `010.1234.5678`, `010/1234/5678`, `(02) 123 4567`, `회원번호 1234567`, `2026-11-26 장애`(하이픈으로 이은 날짜는 8자리 숫자열), `1321 1234`(공백으로 이은 번호 둘), `문의 a@b`

### 계정 조회

문의 메일의 계정 id, 또는 스토어 거래 id(1~128자, 영문, 숫자, `.`, `_`, `-`)로 찾습니다. 둘 중 하나만 줍니다.

```sh
server ops account show --env prod --account 00000000-0000-0000-0000-000000000000 --reason "문의 #1203"
server ops account show --env prod --store-transaction <스토어 거래 id> --reason "문의 #1203"
```

보이는 것: 계정(상태 `active`/`deleted`, 가입, 삭제 시각, 최근 활동), 로그인 수단(제공자 종류와 연결 시각), 기기(플랫폼, 활성, 마지막 접속), 권한, 구매 장부. 제공자 subject, 토큰, 알림 token, 호칭, 출생 정보, 본문은 보이지 않습니다. 같은 스토어 거래 id가 여러 계정에 있으면 후보 계정 id를 알려 주고 끝납니다(409). `--account`로 다시 조회합니다.

### 권한 부여

```sh
server ops grant --env prod --account 00000000-0000-0000-0000-000000000000 --entitlement ad_free --days 30 --reason "문의 #1203 결제 반영 누락"
server ops grant --env prod --account 00000000-0000-0000-0000-000000000000 --entitlement insight --until 2026-12-31T00:00:00Z --reason "Issue #1400 오류 보상"
```

* `--entitlement`: `ad_free`(광고 제거와 근거 열람 두 행) 또는 `insight`(근거 열람 한 행).
* 기간은 `--days <1~366>` 또는 `--until <RFC 3339>` 중 하나입니다. 만료는 지금보다 뒤이고 지금부터 366일 이내여야 합니다. "지금"과 부여 시작 시각은 운영자 컴퓨터 시계가 아니라 DB 시각입니다.
* 지운 계정에는 주지 않습니다(409). 없는 계정은 404입니다. 둘 다 감사 행을 남기지 않습니다.

### 권한 회수

```sh
server ops revoke --env prod --account 00000000-0000-0000-0000-000000000000 --grant 123 --reason "Issue #1400 잘못 부여"
```

`--grant`는 `account show`에 나온 부여 행 id입니다. 거둘 수 있는 출처는 `operator`, `rewarded_ad`뿐이며, `ad_free` 묶음으로 준 두 행은 한 번에 거둡니다. 구매에서 생긴 구간(`ad_free_pass`)은 거절합니다(409). 환불은 스토어에서 처리하면 webhook과 동기화가 장부를 고칩니다. 이미 취소됐거나 만료된 행도 409입니다.

### 콘텐츠 열람

`--purpose`는 정확히 `inquiry`, `incident`, `policy`, `legal` 중 하나입니다. 대상은 좁혀서만 엽니다. 본문은 HTTPS 응답으로 실행한 사람의 터미널(stdout)에만 옵니다.

```sh
server ops content diary --env prod --account 00000000-0000-0000-0000-000000000000 --date 2026-11-01 --purpose inquiry --reason "문의 #1203"
server ops content diary --env prod --account 00000000-0000-0000-0000-000000000000 --id 00000000-0000-0000-0000-000000000001 --purpose inquiry --reason "문의 #1203"
server ops content schedule --env prod --account 00000000-0000-0000-0000-000000000000 --date 2026-11-01 --purpose inquiry --reason "문의 #1203"
server ops content profile --env prod --account 00000000-0000-0000-0000-000000000000 --purpose inquiry --reason "문의 #1203 계산 오류"
```

`diary`와 `schedule`은 `--date YYYY-MM-DD` 또는 `--id <uuid>` 중 하나입니다. 계정 전체를 내보내거나 날짜 범위를 주는 인자는 없습니다. 화면에 나온 본문은 터미널 기록, 클립보드 등 다른 곳에 남기지 않습니다.

### 감사 기록 보기

```sh
server ops audit list --env prod --account 00000000-0000-0000-0000-000000000000 --reason "문의 #1203 처리 이력"
server ops audit list --env prod --since 2026-11-01 --limit 200 --reason "Issue #1400 기간 점검"
```

`--account`와 `--since` 중 하나 이상이 필요하고, 둘 다 주면 AND입니다. `--since YYYY-MM-DD`는 **운영자 컴퓨터 시간대**의 그날 0시부터이고(한국에서는 한국 시각), `2026-11-27T09:00:00+09:00` 같은 RFC 3339 시각도 받습니다(S173). 표의 시각도 같은 시간대로 오프셋을 붙여 보이고, `--json`은 UTC입니다. `--limit`은 1~1000(기본 100)입니다. 이 조회도 감사 기록에 남습니다. 표의 "대상" 칸은 `target` JSON 그대로이고, 부여와 회수의 전후 값(`before`, `after`)과 실행자 `sub`(`actorSub`)는 `--json`으로 봅니다.

### 이용 지표 보기

```sh
server ops stats --env prod --reason "주간 지표 확인"
server ops stats --env prod --weeks 12 --local --reason "Issue #1831 가입 주별 확인"
```

총합, 최근 14일 흐름, 활동, 습관, 아침 알림의 합계를 봅니다(S179). `--weeks <1~52>`는 이번 주를 포함한 최근 n주의 가입 주별 표(첫 일기, 1주 뒤, 4주 뒤)를 더합니다. **결과 숫자는 내부 정보라 Issue, PR, commit, 문서에 적지 않습니다(D74).**

* **시간대:** 날짜와 주(월요일 시작)는 UTC로 나눕니다. UTC 하루는 한국 시각 오전 9시에 바뀝니다. `--local`을 주면 이 컴퓨터의 시간대로 나눕니다. 시간대 이름을 찾지 못하면 `TZ=Asia/Seoul`처럼 정해 실행합니다. 기준 시각과 시간대는 첫 줄에 나오고, `--json`의 `asOf`는 늘 UTC입니다.
* **기간:** "최근 7일"과 14일 흐름은 어제까지이고 오늘은 "진행 중" 줄로 따로 보입니다. 활동의 1일, 7일, 30일은 기준 시각부터 거꾸로 셉니다.
* **가입:** 가입일은 첫 로그인 날입니다. 프로필(동의와 사주 정보 입력 뒤에 생김)이 있으면 가입을 마친 계정이고, 비율의 분모는 마치고 남아 있는 계정입니다. 탈퇴한 계정은 마쳤는지 알 수 없어 "뒤에 탈퇴"로 따로 셉니다.
* **일기:** 쓴 날은 일기의 날짜가 아니라 작성 시각입니다. 총합의 일기 수만 지운 일기를 빼고, 나머지는 지운 일기도 셉니다. 탈퇴하면 일기 기록도 지워져 지난 날의 새 일기 수가 줄어듭니다.
* **합치기:** 합치기로 없어진 계정은 탈퇴와 가려낼 수 없어 가입과 탈퇴 수에 들어갑니다. 옮겨 온 일기는 남은 계정이 원래 작성 시각에 쓴 것으로 셉니다.
* **심사용, 시험용, 개발자 계정:** 가려낼 표시가 없어 모두 들어 있습니다.
* **활동 수의 오차:** `last_active_at`은 저장된 값이 24시간 넘게 지났을 때만 갱신됩니다. 어제 낮에 갱신된 사람이 오늘 아침에 와도 값이 그대로라, 최근 1일은 실제보다 적습니다. 7일과 30일도 경계의 하루만큼 적을 수 있습니다.
* **부담:** 표 전체를 세므로 쿼리마다 10초 상한이 있고, 넘으면 503입니다. 자주 반복해서 부르지 않습니다.

## 4. 상태 코드와 종료 코드

운영 API는 모두 `POST /ops/v1/...`와 JSON 본문이고, 사용자 정의 헤더 `X-Myungli-Ops: 1`이 필요합니다(CLI가 붙임). 오류 본문은 `{"code", "message"}`이고, CLI는 `message` 한 줄을 stderr로 냅니다.

| HTTP | `code` | 뜻 | CLI 종료 코드 |
| --- | --- | --- | --- |
| 200 | | 성공 | 0 |
| 400 | `invalid_input` | 사유, 목적, 대상, 기간, 거래 id 형식이 틀림. 데이터를 바꾸거나 보이지 않고 감사 행도 없음 | 2 |
| 401 | `unauthenticated` | IAP 서명 헤더가 없거나 검증 실패 | 1 |
| 403 | `forbidden` | 허용 목록 밖(`ops_audit`에 `denied` 행), 또는 브라우저 요청 차단(헤더, `Origin`, `Sec-Fetch-Site`, 감사 행 없음) | 1 |
| 404 | `not_found`, `profile_not_found` | 계정, 부여 행, 프로필이 없음. 조회와 열람의 계정 없음, 프로필 없음은 감사 행이 남고, 부여 대상 계정 없음과 회수할 부여 행 없음은 감사 행이 없음 | 1 |
| 405 | `invalid_input` | `POST` 밖 메서드(응답 헤더 `Allow: POST`) | 1 |
| 409 | `conflict` | 회수 불가, 이미 끝남, 지운 계정 부여, 여러 계정에 걸친 거래 id | 1 |
| 413 | `invalid_input` | 요청 본문이 64 KiB를 넘음(인증과 허용 목록을 통과한 뒤 본문을 읽을 때 판정, 감사 행 없음) | 1 |
| 429 | `rate_limited` | 콘텐츠 열람(`content:diary`, `content:schedule`, `content:profile` 합산)이 운영자마다 1분에 30건을 넘음. 인스턴스 메모리 기준이라 인스턴스가 둘이면 많아야 그 두 배. 감사 행 없음. 잠시 뒤 다시 | 1 |
| 503 | `unavailable` | IAP 공개키를 구할 수 없음, 또는 운영자 목록(Secret 볼륨)을 읽을 수 없음(마지막 목록으로 통과시키지 않음). 잠시 뒤 다시, 계속되면 `OPS_OPERATORS`에 사용 중인 버전이 있는지 확인. `stats`가 시간 상한을 넘겨도 503(감사 행 없음) | 1 |
| 500 | `internal` | 내부 오류(원문은 응답과 로그에 없음) | 1 |

CLI 자체의 사용법 오류(인자 빠짐, 형식 틀림)도 종료 코드 2입니다. IAP가 앞에서 막으면 JSON이 아닌 응답이 오고, CLI는 "운영 API가 HTTP <코드>로 답했습니다"를 냅니다. 이때는 2절의 IAP 접근과 1절 ③의 `programmatic_clients`를 봅니다.

## 5. 배포 검사가 멈췄을 때 (`server-ops` 계정 검사)

`deploy-server`는 `server-ops`를 갱신하기 전에 `server/deploy/check-ops-sa.sh`로 `server-ops` 계정을 빌려 쓸 수 있는 주체를 검사하고, 아래가 있으면 멈춥니다. 요약에는 역할과 주체 종류만 나오고 사람 메일은 가려집니다.

* `server-ops` 계정의 IAM 정책에 deployer의 `roles/iam.serviceAccountUser` 말고 다른 바인딩
* `server-ops` 계정의 사용자 관리 키
* 프로젝트 단위 `roles/iam.serviceAccountUser`, `roles/iam.serviceAccountTokenCreator`, `roles/iam.workloadIdentityUser`, `roles/iam.serviceAccountKeyAdmin`, `roles/editor`
* 프로젝트 단위 `roles/iam.serviceAccountAdmin`(서비스 계정 정책을 바꿔 빌려 쓰기를 스스로 줌), `roles/resourcemanager.projectIamAdmin`(프로젝트 정책을 바꿔 위 역할을 스스로 줌), `roles/cloudsql.admin`(`cloudsqlsuperuser` 사용자를 만들어 표를 바로 읽음)
* 프로젝트 단위 `roles/iam.securityAdmin`(IAM 정책을 바꿔 위 역할을 스스로 줌), `roles/iam.roleAdmin`(커스텀 역할에 같은 권한을 담음). deployer도 예외가 아닙니다.
* 커스텀 역할(`projects/<프로젝트>/roles/...`, `organizations/<조직>/roles/...`) 바인딩. 주체와 상관없이 하나라도 있으면 멈춥니다. deployer는 역할 정의를 읽을 권한이 없어 담긴 권한을 확인할 수 없기 때문입니다(2026-11-26 세 프로젝트 모두 커스텀 역할 없음). 정당한 커스텀 역할이 필요해지면 검사를 먼저 고칩니다.
* `roles/cloudsql.editor`는 보지 않습니다. 사용자 관련 권한이 `cloudsql.users.get`, `cloudsql.users.list`뿐이라 DB 사용자를 만들 수 없습니다(`gcloud iam roles describe roles/cloudsql.editor`로 확인).
* 예외는 deployer의 프로젝트 단위 `roles/iam.serviceAccountUser`, `roles/iam.serviceAccountAdmin`, `roles/resourcemanager.projectIamAdmin`, `roles/cloudsql.admin`입니다(bootstrap `deployer_roles`가 주고 배포에 필요함, 6절). `roles/owner`는 보지 않습니다(6절).

검사는 프로젝트 IAM 정책만 읽습니다. 폴더나 조직 단위에서 상속되는 부여는 보지 않고, 사람이 6절 "폴더와 조직 단위 부여"의 명령으로 확인합니다.

**흔한 원인: Firebase 자동 계정(`firebase-adminsdk-fbsvc`)과 기본 Compute 계정.** Firebase는 자동 계정 `firebase-adminsdk-fbsvc@<프로젝트>.iam.gserviceaccount.com`에 프로젝트 단위 `roles/iam.serviceAccountTokenCreator`를 줍니다. 기본 Compute 계정(`<프로젝트 번호>-compute@developer.gserviceaccount.com`)은 프로젝트 `roles/editor`를 가질 수 있습니다. Firebase 기능을 새로 켜거나 콘솔에서 무엇을 연결하면 붙을 수 있습니다. Firebase 계정은 프로젝트 단위 부여를 떼고 그 계정 자기 자신에게만 다시 줍니다(커스텀 토큰 서명은 그대로 됨). 기본 Compute 계정의 editor는 쓰는 곳이 없음을 확인한 뒤 거둡니다(서비스, Job, Scheduler는 모두 전용 계정을 씀). 아래처럼 고치고 `deploy-server`를 다시 돌립니다.

```sh
project=<프로젝트>
sa="firebase-adminsdk-fbsvc@${project}.iam.gserviceaccount.com"
# 1. 무엇이 붙었는지 봅니다(감시 역할만).
gcloud projects get-iam-policy "$project" --flatten='bindings[].members' \
  --filter='bindings.role:(roles/iam.serviceAccountUser roles/iam.serviceAccountTokenCreator roles/iam.workloadIdentityUser roles/iam.serviceAccountKeyAdmin roles/editor roles/iam.serviceAccountAdmin roles/resourcemanager.projectIamAdmin roles/cloudsql.admin roles/iam.securityAdmin roles/iam.roleAdmin)' \
  --format='table(bindings.role, bindings.members)'
# 커스텀 역할 바인딩은 따로 봅니다.
gcloud projects get-iam-policy "$project" --flatten='bindings[].members' \
  --filter='bindings.role~^(projects|organizations)/' --format='table(bindings.role, bindings.members)'
# 2. Firebase 계정: 자기 자신에게 먼저 주고 프로젝트 단위 부여를 뗍니다(순서를 지켜 서명이 끊기지 않게).
gcloud iam service-accounts add-iam-policy-binding "$sa" --project "$project" \
  --member="serviceAccount:$sa" --role=roles/iam.serviceAccountTokenCreator
gcloud projects remove-iam-policy-binding "$project" \
  --member="serviceAccount:$sa" --role=roles/iam.serviceAccountTokenCreator
# 3. 기본 Compute 계정의 editor(쓰는 곳이 없음을 확인한 뒤):
gcloud projects remove-iam-policy-binding "$project" \
  --member="serviceAccount:<프로젝트 번호>-compute@developer.gserviceaccount.com" --role=roles/editor
```

모르는 주체가 `server-ops` 계정 정책에 있거나 사용자 관리 키가 있으면 고치기 전에 누가 언제 넣었는지 관리 활동 감사 로그(6절)로 확인합니다. 키는 `gcloud iam service-accounts keys list --iam-account=server-ops@<프로젝트>.iam.gserviceaccount.com --managed-by=user --project <프로젝트>`로 보고 `keys delete`로 지웁니다.

## 6. 남는 위험과 감사 로그

**프로젝트 소유자(owner)는 막을 수 없습니다.** owner는 IAM 정책 자체를 바꿀 수 있어, 자기에게 `server-ops` 계정의 토큰 발급 권한을 주거나 키를 만들어 그 계정으로 DB에 붙으면 IAP와 `ops_audit`을 건너뜁니다. 배포 검사(5절)는 다음 배포 때 이 흔적(정책 바인딩, 키)을 잡지만 그 사이의 접근은 막지 못합니다. 기록이 남는 곳(Cloud Audit Logs, 공식 문서로 확인, spec §2):

| 행위 | 감사 로그 종류 | 기본 |
| --- | --- | --- |
| IAM 정책 바꾸기, 서비스 계정 키 만들기 | 관리 활동 | 항상 켜짐(끌 수 없음) |
| Cloud SQL 연결(`cloudsql.instances.connect`) | 관리 활동 | 항상 켜짐 |
| 서비스 계정 토큰 발급(`iamcredentials` `GenerateAccessToken`, `GenerateIdToken`) | 데이터 접근(`iam.googleapis.com` `ADMIN_READ`, `DATA_READ`) | bootstrap `audit.tf`가 켬(S172) |
| Cloud SQL IAM 로그인, Cloud SQL 사용자 만들기와 지우기 | 데이터 접근(`cloudsql.googleapis.com` `DATA_WRITE`) | bootstrap `audit.tf`가 켬(S172) |
| Workload Identity Federation 토큰 교환(`sts.googleapis.com`) | 관리 읽기(`sts.googleapis.com` `ADMIN_READ`) | bootstrap `audit.tf`가 켬 |
| IAP를 거친 요청(실행자 메일, IP, 메서드와 URL, 허용 여부. 본문과 헤더 없음) | 데이터 접근(`iap.googleapis.com` `DATA_READ`) | bootstrap `audit.tf`가 켬(S172, load에는 IAP가 없어 의미 없음) |

토큰 발급은 관리 활동이 아니라 데이터 접근 로그라 기본으로 남지 않아, bootstrap `audit.tf`(S172)가 세 환경에 `secretmanager.googleapis.com`, `iap.googleapis.com`(load에는 IAP가 없어 의미 없음)의 `DATA_READ`, `iam.googleapis.com`의 `ADMIN_READ`와 `DATA_READ`(Google 문서가 Workload Identity Federation 토큰 교환 기록에 Admin Read를 안내하고, 빌려 쓰기 기록의 종류는 명시하지 않아 둘 다), `sts.googleapis.com`(Workload Identity Federation 토큰 교환)의 `ADMIN_READ`, `cloudsql.googleapis.com`의 `DATA_WRITE`를 켭니다(사용자가 bootstrap을 apply한 뒤 상태). IAP 기록이 있으면 "운영 API를 불렀는데 `ops_audit` 행이 없는" 경우를 찾을 수 있고, `server-ops`만 IAP를 쓰므로 양은 운영 호출 수만큼입니다. `cloudsql.googleapis.com` `DATA_WRITE`는 DB 사용자 만들기, 고치기, 지우기와 IAM DB 로그인을 남겨 `postgres` 재생성과 사람 DB 사용자 추가를 추적합니다. `cloudsql` `DATA_READ`(쿼리 데이터 접근)는 양이 크고 운영 접근은 `ops_audit`이 남기므로 켜지 않습니다. 로그는 `_Default` 버킷(90일)에 남습니다. 확인은 Logs Explorer에서 `protoPayload.serviceName="iamcredentials.googleapis.com"`, `protoPayload.serviceName="iap.googleapis.com"`로 봅니다.

**폴더와 조직 단위 부여는 배포 검사 밖입니다.** 배포 검사(5절)는 프로젝트 IAM 정책만 읽으므로, 폴더나 조직에서 상속된 빌려 쓰기, IAM 관리, Cloud SQL 관리 역할은 잡지 못합니다. deployer에게 조직 정책을 읽는 권한을 넓히지 않으려고 검사 밖에 두고, 사람(조직 정책을 읽을 수 있는 소유자)이 prod 준비 때와 조직 구성을 바꿀 때 확인합니다.

```sh
gcloud projects get-ancestors-iam-policy <프로젝트> --format='table(id, type, policy.bindings)'
```

확인 기준: 프로젝트 위에 폴더가 없고, 조직 정책의 바인딩은 사람 소유자뿐입니다(2026-11-26 확인). 5절의 감시 역할이나 커스텀 역할이 조직 또는 폴더 단위로 서비스 계정, 그룹, 다른 사람에게 붙어 있으면 거두거나 그 까닭을 #1321 후속으로 남깁니다.

**deployer는 `server-ops` 계정을 쓸 수 있습니다.** bootstrap이 deployer에 프로젝트 단위 `roles/iam.serviceAccountUser`(모든 서비스와 Job을 각자의 계정으로 배포하는 actAs)를 주므로, 배포 브랜치(staging은 `staging`, prod는 `main`)의 코드가 `server-ops` 계정으로 실행될 수 있습니다. deployer는 그 밖에도 `run.admin`, `cloudsql.admin`, `secretmanager.admin`, `iam.serviceAccountAdmin`, `resourcemanager.projectIamAdmin`을 가져 배포 코드가 운영 경로를 바꿀 수 있습니다(배포 검사는 이 중 `cloudsql.admin`, `iam.serviceAccountAdmin`, `resourcemanager.projectIamAdmin`을 deployer에게만 허용합니다). 이것을 막는 것은 브랜치 보호, PR 리뷰, prod 배포 승인(environment `prod`)입니다. deployer의 `serviceAccountUser`를 서비스 계정 단위 부여로 좁히는 bootstrap 변경은 #1321에 제안으로 남깁니다.

**예상 밖 로그인 사용자가 생기면 배포와 운영 API 기동이 멈춥니다.** migrate가 배포마다, `server-ops`가 인스턴스를 띄울 때마다 두 가지를 확인합니다(S170 개정 ③, ⑨). 환경마다 기본 `postgres` 사용자는 지웠고(S172), 다시 생기면 이 검사가 잡습니다. load만은 측정 회차마다 인스턴스를 새로 만들어 Cloud SQL이 `postgres`를 다시 두므로, 배포 workflow가 migrate 직전에 지웁니다.

* 역할 분리: `myungli_ops` 구성원이 `DB_OPS_USER` 하나인지, 런타임이 `myungli_ops`에, `server-ops`가 `myungli_app`에 속하지 않는지
* 로그인 가능한 role 전체: migrator, `DB_RUNTIME_USER`, `DB_OPS_USER`, Cloud SQL 시스템 role(이름이 정확히 같은 것만) 밖의 로그인 role이 없는지

`gcloud sql users create`로 만든 사용자(`cloudsqlsuperuser`에 속해 `myungli_ops` 없이 표를 읽음)는 `myungli_ops`에 넣지 않아도 다음 migrate가 실패하고, 이미 떠 있는 `server-ops` 인스턴스는 그대로지만 새 인스턴스는 뜨지 않습니다. 오류에는 이름 없이 분류된 개수만 나옵니다(`예상 밖의 로그인 가능한 DB role이 있습니다: N개(cloudsql로 시작하는 이름 A개, 그 밖 B개)`).

진단 절차:

1. **cloudsql로 시작하는 이름(A)이 있으면** 문서에 없는 Cloud SQL 시스템 role일 수 있습니다. Cloud SQL 공식 문서 "About PostgreSQL users and roles"(https://docs.cloud.google.com/sql/docs/postgres/users)의 System roles, System users 목록을 다시 확인하고, 거기에 있으면 `server/internal/platform/postgres/opsrole.go`의 `cloudSQLSystemRoles`에 출처(문서와 확인 날짜)와 함께 이름을 더하는 PR을 만들어 배포합니다. 문서에 없으면 접두만 같은 사용자 계정으로 보고 2번으로 갑니다. 접두로 통째로 허용하지 않습니다.
2. **그 밖(B)이면** 사람 계정으로 봅니다. 먼저 `gcloud sql users list --instance=myungli-pg --project <프로젝트>`로 `postgres`가 다시 생겼는지 확인합니다(시스템 role은 이 목록에 없습니다). 만든 사람과 경위를 확인한 뒤 `gcloud sql users delete`로 지우고 다시 배포합니다.

다만 검사는 배포와 기동 시점에만 하므로 그 사이에 만든 사용자의 접근은 막지 못합니다. 사용자 만들기와 변경(`cloudsql.users.create`, `cloudsql.users.update`)은 관리 활동이 아니라 데이터 접근(`cloudsql.googleapis.com` `DATA_WRITE`) 감사 로그이며, bootstrap `audit.tf`가 켜 두어(위 표, S172) 남습니다. 인스턴스에 승인된 네트워크가 없고 직접 접속은 거부되므로(`sql.tf`, connector enforcement) 그 사용자는 Cloud SQL connector나 Auth Proxy로 붙어야 하고, 그 연결(`cloudsql.instances.connect`)과 승인된 네트워크 추가(`cloudsql.instances.update`)는 관리 활동이라 항상 남습니다. 서비스 계정 밖 주체의 연결 기록과 사용자 변경 기록을 함께 봅니다.

**로컬 자격 파일은 평문입니다.** `ops-oauth.json`에는 refresh token과 데스크톱 클라이언트 secret이 평문으로 있습니다. CLI는 파일 권한 600, 소유자, 폴더 권한을 검사하지만 암호화하지 않으므로(macOS Keychain은 쓰지 않음, 지휘 2차 감사 L4) 운영자 컴퓨터의 디스크 암호화(macOS FileVault)를 전제로 합니다. 노트북을 잃어버리면 `gcloud`가 아니라 아래로 토큰을 무효로 합니다.

1. 그 운영자를 2절 "운영자 빼기"로 뺍니다(IAP 바인딩과 허용 목록).
2. 운영자가 다른 기기에서 Google 계정의 연결된 앱 페이지(https://myaccount.google.com/linkedapps)를 열고, 데스크톱 클라이언트의 앱을 골라 "See details", "Remove access"로 접근을 삭제합니다(Google 계정 도움말 "Manage connections between your Google Account and third-parties"). 사용자가 앱 접근을 거두면 그 refresh token은 더 쓸 수 없습니다(Google OAuth 2.0 문서 "Refresh token expiration").
3. 운영자가 그렇게 할 수 없으면 프로젝트 소유자가 데스크톱 OAuth 클라이언트를 바꿉니다. Google Cloud 콘솔의 클라이언트 화면에서 "Add Secret"으로 새 secret을 만들고 옛 secret을 "Disable"한 뒤 지우거나(사용 중지한 secret은 OAuth 흐름에서 거절됨), 클라이언트를 지우고 새로 만듭니다(지운 클라이언트의 refresh token은 실패함, Google Cloud 도움말 "Manage OAuth clients"). 어느 쪽이든 남은 운영자는 새 클라이언트 JSON을 받아 1절 ⑧로 다시 로그인하고, 클라이언트를 새로 만들었으면 1절 ③ 4번의 `programmatic_clients`도 바꿉니다.

**대량 열람은 상한으로만 늦춥니다.** 콘텐츠 열람은 운영자마다 1분에 30건까지입니다(4절 429). `ops_audit` 열람 건수 급증에 대한 로그 기반 알림은 deployer에 logging 설정 권한이 없어 두지 않았고, 정기적으로 `server ops audit list --since`로 봅니다.

## 7. 감사 기록

* 표 `ops_audit`에 언제(`at`, DB 시각), 누가(`actor`, 운영 API가 검증한 IAP 메일, `actor_sub`, IAP `sub`), 어떤 경로로(`channel` `ops_api`), 무엇을(`action` `account_show`, `grant`, `revoke`, `content_view`, `audit_list`, `stats`, `denied`와 `target`), 왜(`reason`, 열람은 `purpose`) 했는지, 부여와 회수는 전후 값(`before`, `after`)이 남습니다.
* `denied`는 IAP 검증은 통과했지만 허용 목록 밖이라 403으로 거절한 요청입니다. 실행자 메일, `sub`, 경로(`target`의 `route`)만 남고 대상 계정, 목적, 전후 값은 없으며, 본문을 읽지 않으므로 사유는 고정 문구 "허용 목록 밖 운영자의 요청(자동 기록)"입니다. 기록에 실패해도 응답은 403 그대로이고 로그에는 kind만 남습니다. 계정 조건으로는 보이지 않으므로 `server ops audit list --since <날짜>`로 봅니다. `denied`가 한 계정에서 몰리면 그 계정의 IAP 바인딩(2절 "운영자 빼기" 1번)부터 거둡니다.
* `stats`의 `target`에는 조회 조건(`weeks`, `timeZone`)만 남고 결과 숫자는 남지 않습니다.
* 열람 기록에는 본문이 아니라 계정 id와 연 항목 id, 개수만 남습니다.
* 조회와 열람도 기록합니다. 기록에 실패하면 결과가 오지 않습니다. 입력 오류, 인증 실패(401), 브라우저 요청 차단(CSRF 403), 열람 상한(429), 거절된 부여와 회수는 감사 행을 남기지 않습니다(신원이 없거나 형식 문제).
* `at`은 trigger가 DB `now()`로 정하고, `channel`은 `ops_api` 말고는 trigger가 거절합니다. 실행자는 CLI가 보내지 않고 서버가 IAP 서명 헤더에서 정합니다.
* 행은 고칠 수 없고, 2년이 지난 행만 지울 수 있습니다(trigger). `job retention`이 2년 지난 감사 행과 끝난 지 2년 지난 운영자 부여 행을 지웁니다. `migrate down`도 표를 지우지 않습니다.
* 운영 API의 요청 로그에는 메서드, 경로(route), 상태, 지연 시간만 남고 본문, 사유, 목적, 메일은 남지 않습니다. 운영자 목록 읽기 실패와 거절 기록 실패는 오류 종류(kind)만 남깁니다.

## 8. 범위 밖

요청 로그는 계정 id를 남기지 않고 앱 버전은 저장하지 않으므로, 계정별 접속 기록은 `last_active_at`과 기기의 `last_seen_at`까지만 보입니다.
