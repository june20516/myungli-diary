# 배포 뒤 조합 확인 (D147, S169)

server나 엔진을 배포하면 workflow 끝에서 두 가지를 확인합니다. 스크립트는 `server/deploy/compose-check.sh`입니다.

| 단계 | 무엇을 보나 | 실패하면 |
| --- | --- | --- |
| 판 맞춤 확인 | 그 환경의 server, 엔진 이미지 commit을 요약에 적고, 배포한 commit의 `server/`, `core/` 내용과 다른지 봅니다 | 경고만 합니다. `deploy-server`는 엔진이 뒤처졌으면 같은 실행에서 엔진을 배포합니다(`staging-engine`, `prod-engine` job, prod는 승인 필요) |
| 조합 확인 | Job `server-smoke`(`server job smoke`)가 고정된 시험 출생 정보로 오늘(순환 변주 전부), 달력, 나의 사주 화면을 세 언어와 근거 잠김, 열림으로 조립합니다. 계정, 선택 기록, 결과 캐시를 만들지 않고 엔진을 실제로 부릅니다 | workflow가 실패합니다. 자동으로 되돌리지 않습니다 |

한쪽이 뒤처졌으면 조합 확인을 미룹니다. 옛 판과의 조합을 확인해도 의미가 없기 때문입니다. 미룬 확인은 뒤처진 쪽 배포가 끝난 뒤 그 workflow가 돌립니다.

## 조합 확인이 실패했을 때

1. 실패한 workflow 요약의 "조합 확인 실패"를 엽니다. 실패 칸(슬롯, 문장 키, 변주, 언어, 원인)은 Job 로그에 있습니다.

   ```sh
   gcloud logging read 'resource.type="cloud_run_job" AND resource.labels.job_name="server-smoke" AND severity>=ERROR' \
     --project <프로젝트> --freshness 1h --limit 50 --format='value(timestamp,jsonPayload.message,jsonPayload.slot,jsonPayload.key,jsonPayload.variant,jsonPayload.lang,jsonPayload.error)'
   ```

2. 원인이 판 차이(엔진이나 server가 뒤처짐)면 뒤처진 쪽을 배포합니다. 요약의 "판 맞춤 확인" 표에 두 commit이 있습니다.
   * 엔진: `deploy-engine`을 그 환경의 브랜치(staging은 `staging`, prod는 `main`)에서 `workflow_dispatch`로 돌립니다.
   * server: `deploy-server`를 같은 방식으로 돌립니다.
3. 원인이 원고 누락이나 렌더 오류면 사용자 화면에서도 그 문장이 빠집니다. 바로 되돌릴지 정한 뒤 고치는 PR을 냅니다.
4. 되돌리기(server): 이전 리비전으로 트래픽을 옮깁니다. migrate가 이미 돌았으므로, 이전 server가 새 스키마와 함께 도는지 먼저 확인합니다.

   ```sh
   gcloud run revisions list --service server --region asia-northeast3 --project <프로젝트> --limit 3
   gcloud run services update-traffic server --to-revisions <이전 리비전>=100 --region asia-northeast3 --project <프로젝트>
   ```

   엔진은 상태가 없어 같은 명령(`--service engine`, `update-traffic engine`)으로 되돌릴 수 있습니다. 다음 배포는 트래픽을 최신으로 다시 돌립니다.

## 손으로 돌리기

```sh
gcloud run jobs execute server-smoke --wait --region asia-northeast3 --project <프로젝트>
```

## Q1 뒤처리 사용자 작업 (S171, S172, #1253)

환경(staging, prod, load)마다 같은 순서입니다. `<프로젝트>`는 환경의 프로젝트입니다. **Secret 틀은 병합 뒤 첫 `deploy-server` 실행(env apply)이 만들므로, 그 전에 값을 넣으면 NOT_FOUND입니다.**

| 때 | 작업 |
| --- | --- |
| 병합 전(prod는 승격 PR 전, load는 다음 부하 측정 배포 전) | (가) `postgres` 사용자 삭제(migrate 전에 필요, load는 배포 workflow가 migrate 직전에 지우므로 할 일 없음). bootstrap apply(감사 로그, load는 기본 Compute 계정 정리)도 이때 합니다 |
| 병합 뒤 첫 배포(prod는 승격 뒤, load는 부하 측정 배포) | (나) 첫 `deploy-server` 실행이 Secret 틀을 만들고 server 배포는 값이 없어 건너뜁니다(기존 revision이 계속 서비스하는 안전한 기본 동작) |
| (나) 뒤 | (다) `RATE_LIMIT_HASH_KEY` 값 넣기 |
| (다) 뒤 | (라) `deploy-server`를 다시 실행해 새 revision이 값을 읽게 합니다 |
| 아무 때나 | 조직 정책 `iam.disableServiceAccountKeyCreation`(지휘 요청 Issue로 안내) |

```sh
# (가) 병합 전
gcloud sql users delete postgres --instance=myungli-pg --project=<프로젝트>
# (다) 첫 배포가 Secret 틀을 만든 뒤
openssl rand -base64 48 | gcloud secrets versions add RATE_LIMIT_HASH_KEY --data-file=- --project=<프로젝트>
```

* **순서를 어기면 배포가 멈춥니다.** 그 환경의 `postgres`가 남아 있으면 migrate와 `ops-serve` 기동 검사(`CheckLoginRoles`)가 실패합니다(기존 revision은 계속 돌아 서비스는 유지). `RATE_LIMIT_HASH_KEY` 값이 없으면 workflow가 server 배포를 건너뜁니다.
* load는 측정 회차마다 Cloud SQL을 새로 만들고, Cloud SQL은 새 인스턴스에 기본 `postgres` 사용자를 자동으로 둡니다. 그래서 `deploy-server-env.yml`이 load에서만 migrate 직전에 `postgres`를 지웁니다(S172 ①). staging과 prod는 인스턴스를 유지하므로 다시 생기면 검사에서 멈추게 둡니다.
* `postgres` 삭제가 그 사용자 소유 객체 때문에 거부되면 아무것도 바뀌지 않습니다. staging에서 먼저 하고 결과를 spec과 이 문서에 적습니다.
* **비상 DB 접속:** 사람 DB 계정은 두지 않습니다(S170). 꼭 필요하면 `cloudsql.admin`을 가진 주체로 임시 사용자를 만들고, 쓰고 나서 바로 지웁니다. 남아 있는 사용자는 다음 migrate와 `ops-serve` 기동 검사에서 잡히고, 사용자 변경은 bootstrap `audit.tf`의 Cloud SQL `DATA_WRITE` 로그로 추적합니다.

## govulncheck 실패

govulncheck가 새 표준 라이브러리 취약점으로 실패하면 `go.mod`의 `toolchain`과 `Dockerfile`의 golang digest를 함께 올리는 것이 대응입니다. CI가 둘의 Go 버전 일치를 검사합니다.

## 비밀 교체 주기

| 비밀 | 주기 | 그 밖에 바꾸는 때 |
| --- | --- | --- |
| staging `TEST_LOGIN_SECRET` | 90일 | T1 테스터 구성이 바뀔 때, 유출이 의심될 때 |
| RevenueCat 연동 서비스 계정 키 | 1년 | 유출이 의심될 때 |

**staging `TEST_LOGIN_SECRET` 교체 (server-Q1-11):**
1. Secret Manager에 새 버전을 추가합니다.
2. staging을 다시 배포합니다(환경 변수는 인스턴스 시작 때 정해집니다).
3. 로컬 원본(`$MYUNGLI_LOCAL_DIR/server/staging/`)과 E2E relay, load 값을 새 값으로 바꿉니다.
4. 옛 버전을 끕니다.

접근 추적은 bootstrap `audit.tf`의 Secret Manager 읽기 로그로 합니다.

**RevenueCat 연동 키 교체 (server-Q1-9, INFRA-2):** RevenueCat의 Google Play 구매 검증과 실시간 알림 전용이며, 권한(프로젝트 단위 Pub/Sub Editor, Monitoring Viewer)은 RevenueCat 요구라 그대로 둡니다(S172).
1. 서비스 계정의 새 키를 만듭니다.
2. RevenueCat에 올립니다.
3. 콘솔에서 유효한지 확인합니다(반영에 최대 36시간).
4. 옛 키를 지웁니다.
5. 내려받은 키 파일을 지웁니다.

조직 정책 `iam.disableServiceAccountKeyCreation`을 켜 두었다면 교체 때만 잠시 풉니다.
