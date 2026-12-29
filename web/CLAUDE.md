# web — 랜딩, social, 어드민

이 디렉터리에서 시작한 세션은 **web 세션**입니다. 루트 [`CLAUDE.md`](../CLAUDE.md)와 [`docs/workflow.md`](../docs/workflow.md)의 공통 규약을 함께 따릅니다. 서브 프로젝트 세션과 같은 규칙입니다.

## 범위
명리일기의 웹 표면을 만듭니다(D144).

| 표면 | 주소 | 마일스톤 |
| --- | --- | --- |
| 랜딩 | `myungli-diary.app` (staging `staging.myungli-diary.app`) | WB1 |
| 바이럴 셀프 테스트 | `social.myungli-diary.app` | WB2 |
| 신년 리포트 토스판 | 토스 미니앱(콘솔 등록 전) | D164 |
| 어드민 | 별도 주소와 인증 경계 | WB3 |

* 스택: TypeScript, pnpm workspace. 공개 사이트는 Astro(정적 생성, SSR 없음), 어드민은 React(D144 ⑤).
* 이용약관, 개인정보 처리방침, 지원 페이지도 랜딩 사이트가 냅니다(D162). 주소는 `site/src/config/legal.ts`입니다.
* 사용자에게 보이는 글은 D93(긴 대시, 범위 대시, 가운뎃점 금지)을 지킵니다. 문구는 writing 원고(D66)로 받습니다.

## 고칠 수 있는 곳
`web/`, `.github/workflows/web.yml`, `.github/workflows/deploy-web.yml`, GitHub Issues(요청과 보고 작성, `gh issue list --label to:web`). 그 밖은 읽기만 합니다. `ci-gate.yml`과 `.github/dependabot.yml`은 지휘 몫이라 필요하면 요청합니다. 세션을 끝낼 때는 `docs/workflow.md` §3의 마무리 체크리스트를 따릅니다.

## 계약
| 계약 | 역할 | 상대 |
| --- | --- | --- |
| 웹 화면 목록 (IA, `docs/ia/site.json`, D146) | **사용** | 지휘 |
| 디자인 토큰 (`docs/identity/design/tokens/`) | **사용** | design |
| 웹 원고 생성물 (`docs/identity/writing/generated/web/<언어>.json`, #1329) | **사용** | writing |
| 웹 화면 명세와 화면 사진 (`docs/identity/design/web/`, V137) | **사용** | design |
| 셀프 테스트 화면 명세, 결과 목록과 그림 (`docs/identity/design/web/quiz/<테스트>/`, V139, V140) | **사용** | design |
| social 원고 생성물 (`docs/identity/writing/generated/social/<테스트>/ko.json`, W87) | **사용** | writing |
| 만세력 대조 정답 (`core/manseryeok_cases.json`, 계산 기준 `core/docs/manseryeok-cases.md`, #1413) | **사용** | core |
| 이용약관과 개인정보 처리방침 원문 (`docs/legal/<언어>/`, D162) | **사용** | 지휘 |
| 법적 문서와 지원 페이지 스타일 (`docs/identity/design/web/legal/`, V145) | **사용** | design |
| 지원 페이지 원고 생성물 (`docs/identity/writing/generated/web/support/<언어>.json`, #1872) | **사용** | writing |
| 스토어 등록정보 문구 (`docs/identity/writing/generated/store/listing.json`, OG 앱 이름) | **사용** | writing |
| 토스판 화면 목록과 명세 (`docs/ia/toss.json`, `docs/identity/design/web/toss/`) | **사용** | 지휘, design |
| 콘텐츠와 리포트 REST (`server/api/openapi.yaml`의 `/v1/content/`) | **사용** | server |
| 셀프 테스트 결과 허용 목록 (`web/social/contracts/quiz-results.json`, #1503) | **제공** | server |

계약 버전과 상태는 [`docs/contracts/README.md`](../docs/contracts/README.md)를 봅니다. 이 파일에는 버전을 적지 않습니다.

## 현재 상태
진행 중인 일만 적고, 병합하면 지웁니다(`docs/workflow.md` §3 마무리 2번).

* **신년 리포트 토스판(#1919, AUDESQ AQ8, Ledger #1927):** spec [`docs/specs/2026-12-29-toss-new-year-report-design.md`](docs/specs/2026-12-29-toss-new-year-report-design.md), plan [`docs/plans/2026-12-29-toss-new-year-report.md`](docs/plans/2026-12-29-toss-new-year-report.md). 뼈대, 구매와 이어 주기(Task 1~5)를 PR로 올립니다. 다음은 staging 시험 주소, 이어서 화면입니다.
* **배포:** E25(#1332)가 끝나 `WEB_DEPLOY_ENABLED=true`입니다. social은 Terraform apply와 DNS 뒤 `WEB_SOCIAL_DEPLOY_ENABLED=true`(절차 `deploy/README.md`).

## 기준 문서와 도구
* 랜딩 화면 기준: design 명세 [`docs/identity/design/web/README.md`](../docs/identity/design/web/README.md)(V137). design 원본(로고, 화면 사진)은 복사하지 않고 별칭 `@design/`으로 그 자리에서 읽습니다.
* 글꼴: 원본 주소와 sha256은 `packages/site-kit/src/fonts/source.ts`(design `tools/fonts.py`와 같은 주소), 부분 집합 만들기는 `packages/site-kit/src/fonts/subset.ts`, 랜딩 언어별 글꼴 묶음은 `site/src/fonts/web.ts`. 원본은 `web/.cache/fonts/`에 받습니다. 첫 화면 글꼴 preload는 `Base.astro`의 `preloadFonts`(랜딩 `FIRST_SCREEN_FACES`, social `FIRST_SCREEN_FONTS`), 대체 글꼴 크기 보정은 `packages/site-kit/src/fonts/fallback.ts`(시스템 글꼴 표 `fallback-system.ts`는 macOS에서 `pnpm --filter @myungli/site-kit measure-fallback`로 다시 잼, `font-display`은 랜딩 fallback, social swap), 검사는 빌드 뒤 검사와 `e2e/fonts.ts`(#1576).
* 사주 계산: `packages/saju`(`@myungli/saju`). 라이브러리 `@fullstackfamily/manseryeok`는 `src/calendar.ts`에서만 부릅니다(12절 시각, 한국 음력). 서울 법정 시각과 경도 보정, 간지, 오행 분포는 모듈이 직접 셉니다. 엔진 정답 대조는 `test/conformance.test.ts`이고 어긋난 사례는 `test/known-differences.json`(지금 없음). 받는 출생일은 1912~2050년(#1414).
* social(WB2): `social/`. 테스트마다 대응표 `src/tests/<테스트>/mapping.ts`(지휘 메모 표가 원본이고 테스트가 메모 표를 직접 읽어 대조), 보정값 `calibration.ts`(`pnpm --filter social calibrate`로 다시 맞춤), 허용 목록 계약 파일은 `pnpm --filter social gen-quiz-results`로 다시 만듦(테스트가 대조), 화면은 `src/pages/test/<테스트>/`. 두 테스트 모두 v1과 v2(AQ1)가 같은 페이지 본문(`components/resolution/`, `components/hobby/`의 `QuizPage.astro`, `ResultPage.astro`)을 쓰고 페이지 파일은 `testId`만 넘깁니다. 변형 목록과 점수표 고르기는 테스트마다 `variants.ts`, v2 점수표는 v1에서 고른 번호 목록 `mapping-v2.ts`(고르기 규칙 `src/tests/pick.ts`, writing v2 원고 `map`과 테스트로 대조). 신년 취미 v2는 사주 가점과 보정값이 따로입니다(`calibration-v2.ts`, `pnpm --filter social calibrate new-year-hobby-v2`). 점수표를 바꾸면 결과 분포를 앞뒤로 잽니다(`pnpm --filter social distribution <테스트 id> --out 앞.json`, 바꾼 뒤 `--before 앞.json`으로 표와 기준 AQ6-CR3 판정, 신년 목표는 보정값이 없어 측정만이고 `--from-source`로 writing 원고 yaml `map`을 바로 잼). v2 점수표에 v1에 없는 점수는 `pick.ts`의 자체 점수(`own`)로 둡니다(AQ6-CR1). v2 결과지의 하단 앱 막대는 `components/AppBar.astro`와 `scripts/app-bar.ts`(design `quiz/app-button.md`). 판정과 궁합, 보정은 `packages/quiz`. 생년월일은 페이지 메모리에만(`src/scripts/session.ts`), 탭 sessionStorage에는 결과 id와 답, 참여 셈 표시만. 참여 집계(D148)는 `src/scripts/quiz-stats.ts` 하나가 두 테스트를 맡습니다(자기 결과를 처음 볼 때 탭마다 테스트별 한 번 쓰기, 시작 화면과 결과지에서 읽기, 2초 넘거나 실패하거나 server `displayThreshold` 미만이면 칸을 그리지 않음). 문구 틀은 빌드가 칸의 `data-template`에 싣습니다. 테스트 목록은 `social/src/tests/registry.ts`. OG 이모지는 `social/src/og/emoji.ts`가 Noto Emoji 고정 commit과 sha256으로 받아 `web/.cache/emoji`에 두고, 표에 없는 이모지는 테스트가 막습니다.
* 문장 검토 도구(D153 ⑥): 본판은 claude.ai artifact(주소, slug, DB 컬렉션, 다시 게시 절차, writing과 지휘가 요청을 읽는 `db_query` 예는 [`docs/review-artifact.md`](docs/review-artifact.md)). 빌드 `pnpm --filter social build:review-artifact`, 산출물 `web/.local/review-artifact/`.
* WB2-1 plan: [`docs/plans/2026-11-30-wb2-new-year-hobby-1.md`](docs/plans/2026-11-30-wb2-new-year-hobby-1.md)
* WB2-2 plan: [`docs/plans/2026-12-08-wb2-new-year-resolution.md`](docs/plans/2026-12-08-wb2-new-year-resolution.md)
* 파비콘: `packages/site-kit/src/icons.ts`(두 사이트 공용). 48px 이하는 design `logo/icon-small.png`, 그보다 크면 `icon-large.png`(design visual-identity "앱 아이콘").
* 앱 받기 한 주소 `/get`(D150): 랜딩 `site/src/pages/get/`, 판별과 주소 만들기는 순수 함수 `site/src/get/target.ts`(iPhone, iPad와 Macintosh UA에 터치 점 둘 이상은 App Store, Android는 Google Play, 그 밖과 출시 전, 스크립트 꺼짐은 랜딩 `/`). 캠페인 값 `c`는 `[a-z0-9-]` 30자 이하만 받아 App Store `pt`(`site.ts` provider token), `ct`, `mt=8`과 Play `referrer`의 `utm_campaign`으로 옮깁니다. App Store 주소는 언어의 국가 경로를 붙입니다(대응표 `site/src/config/app-store.ts`, 랜딩 배지는 페이지 언어, `/get`은 `lang` 쿼리, `navigator.language`, `en` 순, #1752). social 앱 버튼은 `appLink(테스트 id, SOCIAL_LANG)`가 `/get?c=<테스트 id>&lang=ko`를 냅니다.
* 법적 문서와 지원 페이지(D162): 원문 변환 `site/src/legal/convert.ts`(raw HTML, 모르는 빈자리는 빌드 오류), 사업자 정보 `site/src/legal/business.ts`(배포 빌드는 `LEGAL_BUSINESS_INFO_FILE` 필수, 로컬 주소 빌드는 가짜 값), 틀 `site/src/layouts/Legal.astro`(`legal.css` 그대로, 스크립트 없음), 언어 없는 주소 `site/src/i18n/entry.ts`(`?lang=`, 브라우저 언어, en 순). 시험은 `e2e/legal.spec.ts`.
* 토스판(`toss/`, React): 토스 SDK는 `src/toss/real.ts`에서만, 구매 순서는 `src/purchase/`(화면과 SDK를 모름), 가짜는 `src/toss/fake.ts`와 `src/api/fake.ts`. 문구는 `src/copy/ko.ts` 한 곳(지금은 임시, 진짜 앱 이름으로 묶으면 검사가 거절). import 방향은 eslint, 올리는 묶음에 가짜와 우리 웹 주소가 없는지는 `src/check/dist.ts`가 봅니다. TDS는 쓰지 않습니다. 앱 이름은 `TOSS_APP_NAME`(없으면 로컬 이름). 시험 주소는 `<social 주소>/toss/`(`preview/`, `pnpm --filter toss build:preview`, 가짜 결제와 상황 고르기)이고 staging과 로컬에만 만듭니다. 시험은 `e2e/toss.spec.ts`.
* 스토어 배지: `site/src/assets/badges/`. Apple은 `toolbox.marketingtools.apple.com` 검은 배지 SVG 그대로, Google은 `play.google.com/intl/en_us/badges/` PNG의 바깥 투명 여백만 잘라 냄. 바꾸면 `site/src/assets/badges.ts` 크기 표도 고칩니다(테스트가 대조).
* WB1 준비 메모: [`docs/specs/2026-11-25-web-landing-design.md`](../docs/specs/2026-11-25-web-landing-design.md)
* 지휘 plan: [`docs/plans/2026-11-25-web-landing.md`](../docs/plans/2026-11-25-web-landing.md)(web 몫은 Task 3 Step 3)
* web 자기 spec과 plan은 `web/docs/specs/`, `web/docs/plans/`에 둡니다. WB1 뼈대 plan: [`docs/plans/2026-11-25-wb1-skeleton.md`](docs/plans/2026-11-25-wb1-skeleton.md)
* 배포 절차와 환경 표: [`deploy/README.md`](deploy/README.md)

## 검사 방법
`web/`에서 실행합니다. Node와 pnpm 준비는 [`README.md`](README.md)입니다.

| 명령 | 하는 일 |
| --- | --- |
| `pnpm install --frozen-lockfile` | 설치(lockfile 고정) |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | 패키지마다 타입 검사(`astro check` 포함) |
| `pnpm test` | Vitest 단위 테스트 전체 |
| `pnpm build` | 두 사이트(site, social) 빌드와 빌드 뒤 검사 |
| `pnpm test:changed`, `build:changed`, `e2e:changed` | `origin/staging`과 비교해 바뀐 사이트만(판별 `scripts/scope.ts`, 공용 코드가 바뀌면 전체). 고정하려면 `:site`, `:social`, `:toss` |
| `pnpm build:toss` | 토스 묶음(`.ait`)과 묶음 검사. `pnpm build`에는 들어 있지 않음 |
| `pnpm e2e` | `e2e:build` 뒤 `e2e:run` 전체(랜딩 47291, social 47296) |
| `pnpm e2e:build` | e2e용 주소(`WEB_ORIGIN`, `SOCIAL_ORIGIN`)로 두 사이트 빌드. 다른 주소로 만든 빌드면 og:image 검사가 어긋남 |
| `pnpm e2e:run [playwright 인자]` | 빌드 없이 Hosting 에뮬레이터 위 Playwright만. 예: `pnpm e2e:run --project social -g "참여 숫자"`, `pnpm e2e:run e2e/landing.spec.ts` |
| `pnpm exec vitest run <파일>` | 단위 테스트 일부만 |
| `pnpm --filter social preview --port 4322` | social 빌드 결과를 로컬에서 보기 |

**작업 중 검사(속도):** 고치는 동안에는 바뀐 곳의 단위 테스트 파일과 `pnpm e2e:run -g`로 그 화면 테스트만 돌립니다. 빌드는 화면 코드가 바뀔 때만 `pnpm e2e:build`로 다시 합니다. PR 직전에 한 번 lint, typecheck, `pnpm test:changed`, `pnpm e2e:changed`를 돌립니다. CI도 PR에서는 같은 범위만, staging push에서는 전체를 돌립니다. 측정이 필요한 일은 조건을 끝나는 조건이 요구하는 만큼만 잡습니다(화면 폭 둘, 네트워크 하나, 각 1~3회).
* social 결과 공유 그림(OG)은 한 장 약 1.6초라 `web/.cache/og`에 입력 sha256으로 캐시합니다(`social/src/og/cache.ts`, 끄기 `OG_CACHE=off`). 캐시가 있으면 social 빌드 약 109초 → 6초. CI와 배포는 캐시 없이 새로 그립니다.
* e2e는 `fullyParallel`, worker `75%`(8코어 6개)로 103개 약 1.4분입니다. 테스트끼리 상태를 나누지 않게 씁니다(`beforeAll`, serial 금지).

## 다음 할 일
1. **신년 목표 staging 확인:** #1472 병합 뒤 `social.staging.myungli-diary.app/test/new-year-resolution/`을 끝까지 확인합니다. 참여 숫자(#1503)는 병합 뒤 staging 개발자 도구에서 쓰기 한 번(본문 `resultId`만)과 읽기를 보고, 표시 기준 미만이면 칸이 없는지 봅니다.
2. **staging 배포 확인:** `deploy-web`이 staging에서 돈 뒤 `https://staging.myungli-diary.app/`(세 언어, `app-ads.txt`, OG, 글꼴, 언어별 404, 파비콘, 출시 뒤 두 스토어 배지와 상표 고지 줄, `/get`이 기기별 스토어로, #1571)를 확인합니다. 404는 `Accept-Language`를 바꿔 봅니다. 에뮬레이터는 첫 언어가 지원 밖이면(`de,ko;q=0.5`) 둘째 언어 대신 en을 냈는데, 문서는 품질 값 순서대로 찾는다고 해 실제 Hosting 동작을 확인합니다. 절차는 [`deploy/README.md`](deploy/README.md). prod 승격(지휘) 뒤 `myungli-diary.app`이 열리면 #1331의 끝나는 조건입니다.
3. **원어민 검수(E18):** writing이 en, ja 원고를 바꾸면 같은 경로라 빌드만 다시 하면 됩니다. 줄 수가 크게 바뀌면 390, 1280 폭 화면을 다시 봅니다.
