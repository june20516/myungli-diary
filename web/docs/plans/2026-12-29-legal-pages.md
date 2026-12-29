# 약관, 처리방침, 지원 페이지를 랜딩 사이트에서 내기 (#1871)

**목표:** server가 내던 약관, 처리방침, 지원 페이지를 랜딩 사이트의 정적 페이지 9개와 언어 없는 주소 3개로 냅니다(D162).

**근거:** #1871, D162, design 명세 `docs/identity/design/web/legal/README.md`(V145), server `server/legal/convert`, `server/internal/httpapi/{page,support}.go`.

## 확인한 사실
| 사실 | 출처 |
| --- | --- |
| Secret `LEGAL_BUSINESS_INFO`는 server env Terraform이 만들고, 언어마다 다섯 값의 JSON | `server/deploy/terraform/env/main.tf`, `server/deploy/terraform/README.md` |
| `web-deployer`에는 Secret 값을 읽을 권한이 없음 | `web/deploy/terraform/main.tf` |
| drift 규칙의 web 항목에는 `docs/legal/<언어>/`가 이미 있음. `deploy-web.yml` `paths`에는 없음 | `tools/drift/units.sh`, `deploy-web.yml` |
| `generated/web/<언어>.json`에 모르는 슬롯이 있으면 랜딩 빌드가 멈춤 | `site/src/copy/load.ts` |

## 설계
* **변환** `site/src/legal/convert.ts`: markdown-it 15.0.3. 제목 `{#id}`, 표 칸 `data-label`, 주소와 메일 자동 링크를 server 변환기와 같게 냅니다. raw HTML, 모르는 빈자리, id 밖의 제목 속성은 오류입니다(server는 raw HTML을 걸러 내기만 함).
* **사업자 정보** `site/src/legal/business.ts`: 배포 빌드는 환경 변수 `LEGAL_BUSINESS_INFO_FILE`(파일 경로)로 받습니다. 값이 아니라 경로라 CI 로그의 `env` 목록에 값이 나오지 않습니다. 없을 때 로컬 origin이면 가짜 값, 아니면 오류입니다. 오류 글에 값을 담지 않고, D93 글자가 든 값도 여기서 막습니다(빌드 뒤 D93 검사는 걸린 글을 로그에 내므로).
* **글자** `site/src/copy/support.ts`: writing 생성물 `generated/web/support/<언어>.json`(#1872).
* **틀** `site/src/layouts/Legal.astro`: `legal.css`를 그대로 `<style>`에 넣습니다. 랜딩 `Base`(글꼴, 토큰)는 쓰지 않습니다.
* **언어 없는 주소**: `?lang=`, 브라우저 언어 목록, en 순(`/get`과 같음). 지원하지 않는 `?lang=`은 다음 차례로 넘깁니다. `#` 조각을 이어 붙입니다.
* **헤더**: 언어 페이지에 server와 같은 CSP(파비콘만 더 허용)와 `nosniff`를 냅니다.
* **권한**: web Terraform이 `web-deployer`에 그 Secret 하나의 `roles/secretmanager.secretAccessor`를 줍니다.

## 순서
1. 변환, 사업자 정보, 언어 고르기(단위 시험 먼저)
2. 틀과 페이지 12개, 랜딩 아래쪽 링크, 빌드 뒤 검사, e2e
3. Terraform, `deploy-web.yml`, 문서
4. server `legal.json`과 본문 대조(한 번. server가 그 파일을 지울 예정이라 시험으로 남기지 않음)
5. **병합 전에** 사용자가 staging과 prod에 Terraform apply. 권한 없이 병합하면 랜딩 배포가 멈춥니다.

## 함께 한 일: 바뀐 사이트만 검사
랜딩만 고쳐도 셀프 테스트까지 돌던 것을 나눴습니다(사용자 요청). 판별은 `scripts/scope.ts` 한 곳이고, 로컬 `pnpm test:changed`, `build:changed`, `e2e:changed`와 `web.yml`이 함께 씁니다. `web/` 안에서 분류하지 못한 파일은 전체입니다. PR에서만 줄이고 staging push, 수동 실행, `gate`는 전체를 돌립니다.
