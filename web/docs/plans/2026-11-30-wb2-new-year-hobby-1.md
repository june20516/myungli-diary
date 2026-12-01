# WB2-1 신년 취미 테스트 Implementation Plan

> **agentic worker에게:** 이 plan을 task 단위로 구현하려면 suberpower:executing-plans를 사용하세요. Step은 checkbox(`- [ ]`) 문법을 사용합니다.

**Goal:** 공용 사주 모듈을 만들어 엔진 정답과 대조하고(#1414), 그 위에 신년 취미 테스트(시작, 생년월일, 문항, 사주를 섞은 판정, 결과 대기, 결과지 상태 넷, 이미지 저장, 결과 49개 정적 페이지와 OG, 친구 링크)를 writing과 design 생성물로 `social` staging까지 올립니다(#1418).

**Architecture:** 두 사이트가 같이 쓰는 빌드 도구는 `packages/site-kit`, 사주 계산은 `packages/saju`(라이브러리는 이 안에서만 부르고 밖에는 자기 타입만 냄), 판정과 친구 링크 해석은 `packages/self-test`(의존성 없음)에 둡니다. 신년 취미의 대응(점수, 신호, 축, 오행)은 web 데이터 파일, 문장은 writing 생성물, 결과 id와 그림은 design `results.json`에서 읽고 셋을 테스트로 맞춥니다. `social/`은 ko 한정 Astro 정적 사이트입니다. 결과 페이지는 JS 없이 열리고, 생년월일과 답에 달린 칸만 브라우저에서 그립니다.

**Tech Stack:** Astro 7(정적, ClientRouter), TypeScript, Vitest, Playwright, Firebase Hosting 다중 사이트(target `landing`, `social`), Terraform(google-beta), 사주 라이브러리 1개(Task 1에서 고름).

**Spec:** 통합 메모 `docs/specs/2026-11-30-wb2-self-test-program-design.md`, 신년 취미 메모 `docs/specs/2026-11-30-wb2-new-year-hobby-design.md`, design 명세 `docs/identity/design/web/self-test/new-year-hobby/README.md`(V139, 친구 칸 V140), 친구 쌍 브리프 `docs/specs/2026-11-30-wb2-new-year-hobby-friend-pair-brief.md`, writing 생성물 `docs/identity/writing/generated/social/new-year-hobby/ko.json`(W87), core 계산 기준 `core/docs/manseryeok-cases.md`(C47), 요청 #1418 #1414

## PR
| PR | Task | 닫는 것 |
| --- | --- | --- |
| A | 1 | `Closes #1414`(라이브러리 확인과 대조 보고, 대조 테스트 CI) |
| B | 2~8 | `Closes #1418` |

## 확인한 사실
| 사실 | 출처 |
| --- | --- |
| 엔진 정답: 출생 631건(무작위 250, 입춘 경계 142, 12절 경계 60, 자시 60, 서머타임 4, 시각 모름 40, 음력 50, 윤달 25), 세운 21, 일진 77, 십성 100 | `core/manseryeok_cases.json`, #1420 |
| 엔진 기준: `Asia/Seoul` 법정 시각과 서머타임, 일주와 시주는 보정 시각 UTC+8:30, 진태양시 없음, 자시 통합, 연주와 월주는 절입 절대 시각 비교, 절기 lunar-python 1.4.8, 한국 음력, 시각 모름은 현지 정오 | 계산 기준 1~11 |
| `element_weights`: 일간 제외, 천간 1.0, 지지 1.5(월지 3.0)를 지장간 1.0 / 0.7, 0.3 / 0.6, 0.3, 0.1로 나눔. 시각 알면 합 10.5 | 셈법 절, design 명세 7칸 |
| 후보 다섯 개 모두 MIT, 런타임 의존성 없음: manseryeok 2.0.0, @fullstackfamily/manseryeok 1.3.0, ssaju 0.2.0, lunar-javascript 1.7.8(엔진 절기 출처와 같은 저자 6tail), lunar-typescript 1.8.7 | `npm view` 2026-11-30 |
| writing 생성물 키: `results[]`(`id`, `category`, `name`, `scene`, `why[]`, `step`, `friends[]{with,line}`), `questions[]{text, options[]{text}}`, `saju.why/filled/stronger.<오행>`, `saju.year.<일간 병음>{stem, ten_god, text}`, `ui.*`(자리표시자 `{n}`, `{hobby}`) | 생성물, #1418 코멘트 2026-11-30 06:28, 06:39 |
| design: 결과 id와 그림 `results.json`(대분류 7 × 7), `results/<id>.webp` 720x1290 49장. 결과 id에 `photography`, `transcribing` | `results.json` |
| 결과지 칸 8개, 상태 넷(내 결과, 친구 링크로 와서 마침, 생년월일 건너뜀, 공유로 열어 봄), 49개 둘러보기 없음, 이미지 저장 1080x1920은 브라우저에서 그림, OG 1200x630 배치 | 메모 3절, design 명세 |
| `--type-caption-md`(design 명세가 씀)는 web `tokens.css`에 이미 있음 | `tokens.css` 198행 |
| writing `ui`에 윤달 이름표가 없음(#1438 요청됨) | 생성물 |
| 친구 칸: 생성물 `pairs[]{a,b,case,line}` 1,225개(1절 순서로 정렬된 `a`, `b`), `ui.pairTitle`, `pairFriendName`, `pairMyName`(`{hobby}`), `pairLabel`, `pairPercent`(`{n}`), 척도 `pairScale{Top,High,Mid,Low}`와 `...Emoji` | 생성물(#1434) |
| 덤 취미: 후보는 모자란 기운 취미(결과 자신 뺌, 대분류 무관), 거리는 판정 3단계 거리에서 보정값과 가점을 뺀 것, 같으면 그 취미 대분류의 1단계 원점수가 높은 쪽, 그래도 같으면 1절 순서. 49개 모두 덤으로 나오는지 분포 테스트 | 메모 4절(#1435, #1436) |
| writing 생성물은 ci-gate의 web 계약 경로에 들어 있음(바뀌면 web 검사가 돔) | #1427 |
| 랜딩 배포: Terraform `web/deploy/terraform`, `deploy-web.yml --only hosting:landing`. `web-deployer` 역할은 프로젝트 단위 | `main.tf` |

## 정한 것
| 항목 | 값 | 이유 |
| --- | --- | --- |
| 라이브러리 고르는 기준 | 631건 네 기둥 유형별 일치율, 번들 크기(gzip), 유지보수, 음력과 윤달 지원. 오행 분포는 모듈이 `element_basis` 셈법으로 직접 셈 | 도장과 판정이 엔진과 같은 값 |
| 시간대와 경도 보정 | 모듈이 서울 오프셋 표로 직접 | 브라우저 tzdata와 라이브러리 차이를 없앰 |
| 어긋남 | 어긋난 사례 id를 `packages/saju/test/known-differences.json`에 두고 대조 테스트는 그 목록과 같아야 통과 | 라이브러리나 정답이 바뀌면 드러남 |
| 데이터 세 곳 맞추기 | 결과 id, 순서, 대분류, 이름이 web 대응표, writing, design 셋에서 같아야 함(테스트). 문항 수와 선택지 수가 대응표와 writing에서 같아야 함 | 출처가 셋 |
| 생년월일과 답이 사는 곳 | `social/src/scripts/session.ts` 모듈 변수. 시작부터 결과지까지 Astro `<ClientRouter />`로 옮겨 문서를 새로 읽지 않음 | "페이지 메모리에만" |
| 생년월일 건너뜀 → "사주 더해서 다시 보기" | 메모리의 답으로 다시 판정하고 결과가 바뀌면 새 결과 주소로 이동 | 메모 3절 |
| 궁합 퍼센트 | 빌드 때 1,225쌍 표를 만들지 않고 브라우저에서 계산(원점수 49개 결과 축만 있으면 됨, `packages/self-test`). 빌드 테스트가 1,225쌍 전부를 같은 함수로 셈 | 표 파일이 필요 없음 |
| 이미지 저장 | canvas 1080x1920, 글꼴과 그림을 다 불러온 뒤, Web Share(파일) 안 되면 내려받기 | design 명세 |
| 사이트 폴더, 주소 | `web/social`. `/`, `/test/new-year-hobby/`, `/test/new-year-hobby/result/<id>/`, `.../og.png` | 메모 3절 |
| 도메인, 사이트 id | staging `social.staging.myungli-diary.app`(`myungli-diary-staging-social`), prod `social.myungli-diary.app`(`myungli-diary-social`) | 랜딩 규칙 |
| social 배포 켜기 | repo 변수 `WEB_SOCIAL_DEPLOY_ENABLED == 'true'`일 때만 | Terraform과 DNS 전에 병합해도 랜딩 배포가 깨지지 않음 |
| 글꼴 | 사이트 전체 글자 한 벌로 woff2 하나씩(canvas 저장 글자도 덮음) | 페이지 50여 개 |
| 앱 유도 | 출시 전이라 랜딩 `https://myungli-diary.app/ko/` | 스토어 주소 없음 |

## 지휘 답(#1418 2026-11-30 15:53, 메모 2절)
| 항목 | 정한 것 |
| --- | --- |
| 새로 고침과 공유로 열어 봄 | 테스트를 마치면 이 탭 sessionStorage에 `{resultId, answers}`만 둠(생년월일과 사주 값은 넣지 않음). 결과 주소를 열 때 메모리가 비었으면, sessionStorage 결과 id가 주소와 같으면 새로 고침(띠 없이 내 결과, 사주 칸은 건너뜀과 같은 입력 권유, "사주 섞어 다시 보기"는 남은 답으로 다시 판정), 없거나 다르면 공유로 열어 봄. 공유 링크 추적 값은 상태 판단에 쓰지 않음 |
| 윤달 | writing `ui.leapMonth` 요청(#1438). 키가 오기 전에는 음력 평달만, 공개 전에는 윤달 체크가 있어야 함 |

## Global Constraints
* 생년월일과 계산 결과는 서버, 분석 이벤트, 로그(`console` 포함), 주소, localStorage, sessionStorage, IndexedDB, 쿠키 어디에도 넣지 않음. 계산은 네트워크 요청 없이. sessionStorage에는 `{resultId, answers}`만(지휘 답)
* 저장 이미지와 OG에 사주와 생년월일을 넣지 않음
* 사용자에게 보이는 글에 U+2014, U+2013, U+00B7 없음(D93). 문장은 writing 생성물만, web이 지어 넣지 않음
* 판정 대응(점수, 신호)은 메모 2절 표 그대로
* `packages/self-test`, `packages/saju`는 Node API를 쓰지 않음(브라우저 번들)
* 테스트 쪽 코드는 사주 라이브러리 이름을 import하지 않음
* 다크 없음(`color-scheme: light`), 종이 최대 폭 480
* 포트: 에뮬레이터 landing 47291, social 47296(에뮬레이터가 hub 47292, logging 47293을 피해 고름, 출력으로 확인)
* any 금지

## Review Focus
1. 서머타임 시작에 없는 시각과 끝의 겹친 시각, 그해에 없는 음력 날짜, `1998.3.5`나 `19980315`처럼 다른 꼴의 생년월일 → 앞의 둘은 기준 문서 1번대로 해석, 없는 날짜는 입력 칸 오류(throw 아님), 다른 꼴은 받아들이거나 오류 중 하나로 일관
2. 결과 페이지 새로 고침과 공유로 열어 봄 → 위 "지휘 답"대로. sessionStorage가 막힌 브라우저(사생활 모드 예외)면 공유로 열어 봄으로 봄
3. `?with=`에 모르는 id, 빈 값, 같은 키 여러 개, 자기 결과와 같은 id → 모르는 값은 무시하고 친구와 나 칸 숨김, 여러 개면 첫 값, 같은 id면 그대로
4. 가장 적은 오행이 여럿, 오행 하나가 0 → 목, 화, 토, 금, 수 순서로 하나
5. 문항 중 이전으로 가서 답을 바꿈, 생년월일을 넣었다 지우고 다음 → 바꾼 답과 "생년월일 없음"으로 판정

---

### Task 1: 라이브러리 확인, 공용 사주 모듈, 대조 (PR A)

**Files:**
- Create: `packages/saju/{package.json,tsconfig.json,vitest.config.ts}`, `packages/saju/src/{types.ts,ganji.ts,seoul-time.ts,elements.ts,ten-gods.ts,chart.ts,index.ts}`, `packages/saju/test/{cases.ts,conformance.test.ts,seoul-time.test.ts,elements.test.ts,known-differences.json}`
- Modify: `vitest.config.ts`(projects), `.github/workflows/web.yml`(대조 테스트를 drift, gate 모드에서도. ci-gate web 계약 경로에 `core/manseryeok_cases.json`, `writing/generated/social/`, `design/web/`이 이미 있음, `ci-gate.yml` 142행)
- Scratch(저장소 밖): 후보 비교 스크립트

**Interfaces:**
- Produces(`@myungli/saju`):
  - `type Stem`(甲~癸), `type Branch`(子~亥), `type Element = "wood" | "fire" | "earth" | "metal" | "water"`, `interface Pillar { stem; branch }`, `type TenGod`(정답 `ten_god` 10값)
  - `interface BirthInput { calendar: "solar" | "lunar"; year; month; day; isLeapMonth: boolean; time: { hour; minute } | null }`
  - `type BirthError = "INVALID_DATE" | "NO_SUCH_LUNAR_DATE" | "OUT_OF_RANGE"`
  - `interface Chart { year; month; day; hour: Pillar | null; dayStem: Stem; elements: Readonly<Record<Element, number>> }`
  - `computeChart(input): { ok: true; chart: Chart } | { ok: false; error: BirthError }`
  - `yearPillar(year): Pillar`, `dayPillar(year, month, day): Pillar`, `tenGod(of: Stem, other: Stem): TenGod`, `weakestElement(elements): Element`, `STEM_PINYIN: Record<Stem, "jia" | ... | "gui">`

- [ ] scratch에서 후보 다섯 개로 631건 네 기둥을 유형별 대조(시간대와 경도 보정은 모듈 쪽 것을 같게 넣음), 번들 크기, 시각 모름, 음력(한국인지), 윤달 지원 표
- [ ] 1위(동률이면 작은 것)를 고정 버전으로 설치
- [ ] 실패하는 테스트: 631건 기둥과 `element_weights`(소수 6자리), 세운 21, 일진 77, 십성 100, 어긋난 id가 `known-differences.json`과 같음. 서울 오프셋 경계일 앞뒤, 서머타임 없는 시각과 겹친 시각(Review Focus 1). `weakestElement` 동률과 0(Review Focus 4)
- [ ] 구현, 통과. `pnpm lint && pnpm typecheck && pnpm test`
- [ ] #1414 보고 코멘트: 후보 표, 고른 것과 이유, 유형별 일치율과 어긋난 건, 안내로 덮을 만한지, 대조 테스트 위치
- [ ] Commit, PR A

### Task 2: 공용 빌드 도구 `packages/site-kit`

**Files:**
- Create: `packages/site-kit/{package.json,tsconfig.json,vitest.config.ts}`, `packages/site-kit/src/{d93.ts,fonts/source.ts,fonts/subset.ts,icons.ts,png.ts,index.ts}`, 옮긴 테스트
- Modify: `site/src/fonts/web.ts`, `site/src/og/render.ts`, `site/src/check/dist.ts`, 쓰는 페이지와 `Base.astro`, `.github/workflows/web.yml`(글꼴 캐시 키 경로). 지움: `site/src/icons/favicon.ts`, `site/src/text/d93.ts`

**Interfaces:**
- Produces(`@myungli/site-kit`): `findD93`, `FONTS`, `ensureFonts`, `FontSource`, `WebFace`, `WebFont`, `glyphText`, `buildWebFonts(faces, texts, filePrefix, load?)`, `fontFaceCss`, `FONT_URL_DIR`, `FAVICON_ICO_SIZES`, `PNG_ICONS`, `iconSourceName`, `renderIconPng`, `encodeIco`, `renderFaviconIco`, `svgToPng(svg, width)`

- [ ] 옮기고 import를 바꿈. 랜딩 `WEB_FACES`는 site에 남음
- [ ] 네이티브 의존성(`@resvg/resvg-js`, `sharp`, `subset-font`)은 site-kit peerDependencies, 쓰는 사이트가 직접 설치(Vite가 사이트 자신의 의존성만 external)
- [ ] 전체 검사 통과, `site/dist` 파일 목록이 옮기기 전과 같음
- [ ] Commit `refactor(web): 두 사이트가 같이 쓰는 빌드 도구를 site-kit으로`

### Task 3: 판정 틀 `packages/self-test`

**Files:**
- Create: `packages/self-test/src/{types.ts,score.ts,friend.ts,random.ts,index.ts}`, `packages/self-test/test/{score,friend,random}.test.ts`

**Interfaces:**
- Consumes: `Element`(타입만)
- Produces:
  - `type Axis = "together" | "outdoor" | "cost" | "prep"`
  - `interface ChoiceMapping { groups: Partial<Record<string, number>>; axes: Partial<Record<Axis, number>>; gains: readonly string[] }`, `interface QuestionMapping { choices: readonly ChoiceMapping[] }`
  - `interface ResultProfile { id; group; axes: Record<Axis, number>; gain: string; element: Element }`
  - `interface ScoringModel { groups: readonly string[]; questions: readonly QuestionMapping[]; results: readonly ResultProfile[]; gainWeight: number; sajuBonus: { group: number; result: number }; calibration: { groupBias: Record<string, number>; resultBias: Record<string, number> } }`
  - `interface Judgement { resultId: string; answerOnlyId: string; lacking: Element | null }`
  - `judge(model, answers: readonly number[], lacking: Element | null): Judgement`
  - `bonusHobby(model, answers, lacking: Element, excludeId: string): string`(덤 취미, 메모 4절)
  - `parseFriend(search: string, knownIds: ReadonlySet<string>): string | null`
  - `compatibility(results: readonly ResultProfile[], a: string, b: string): number`(1~99), `rawCompatibility(a, b): number`, `fnv1a32(text): number`, `compatibilityBand(percent): 0 | 1 | 2 | 3`(1~24, 25~49, 50~74, 75~99)
  - `mulberry32(seed): () => number`, `simulate(model, runs, seed, withSaju): { counts: Map<string, number>; changedRate: number; lackingHitRate: number; bonusCounts: Map<string, number> }`(bonusCounts는 결과가 모자란 기운 취미가 아닐 때의 덤)

궁합(메모 3-1절): 원점수 = 1 − (네 축 차 합 + 얻는 것 다르면 1) / 5. 1,225쌍(같은 결과 49쌍 포함, 순서 없음) 원점수를 오름차순으로 놓고 같은 원점수의 자리 번호(0부터) 평균 ÷ 1,224 = p, round(8 + 90p) + (두 id를 결과 표 순서로 정렬해 `a|b`로 이은 문자열 FNV-1a 32비트 mod 7 − 3), 1~99로 자름.

판정(메모 2절): 대분류 점수 − groupBias + (lacking이 있으면 그 대분류 7개 중 lacking 취미 수 ÷ 7 × sajuBonus.group) 최대(동률은 `groups` 순서). 축 평균(없으면 0.5). 거리 = 네 축 차이 합 + gainWeight × (1 − 고른 횟수[gain] ÷ 최대 횟수, 최대 0이면 비율 0) + resultBias − (element가 lacking이면 sajuBonus.result) 최소(동률은 `results` 순서). 시뮬레이션 lacking은 다섯 오행 고르게.

- [ ] 실패하는 테스트: 작은 모델로 답만 판정, lacking이 대분류와 취미를 뒤집는 경우와 못 뒤집는 경우, `answerOnlyId`, 동률 순서, 얻는 것 신호 없음에서 유한, 답 길이나 번호가 틀리면 throw, `bonusHobby`(결과 자신 뺌, 거리 동점이면 대분류 원점수, 그래도 같으면 표 순서, 보정값이 순서를 바꾸지 않음), `parseFriend`(Review Focus 3), `mulberry32(1)` 첫 세 값, `simulate` 같은 seed 같은 결과, `fnv1a32("")`=2166136261과 `fnv1a32("a")`=3826002220
- [ ] 구현, 통과
- [ ] Commit `feat(web): 셀프 테스트 판정 틀과 사주 기울기`

### Task 4: 신년 취미 데이터, 보정값, 시뮬레이션 테스트

**Files:**
- Create: `social/{package.json,tsconfig.json,vitest.config.ts}`, `social/src/config/paths.ts`(writing 생성물, design 폴더), `social/src/tests/types.ts`, `social/src/tests/new-year-hobby/{mapping.ts,calibration.ts,load.ts,index.ts}`, `social/scripts/calibrate.ts`, `social/test/{new-year-hobby-data,new-year-hobby-simulation}.test.ts`
- Modify: `vitest.config.ts`, `pnpm-workspace.yaml`

**Interfaces:**
- Consumes: Task 3 타입과 `simulate`, Task 1 `Stem`, `Element`
- Produces: `loadNewYearHobby(): SelfTestDefinition`(writing 생성물, design `results.json`, `mapping.ts`를 합침). `SelfTestDefinition { id; ui: Record<string, string>; model: ScoringModel; questions: readonly { text; options: readonly string[] }[]; groups: readonly { id; name }[]; results: readonly ResultPage[]; saju: { why; filled; stronger: Record<Element, string>; year: Record<Stem, string> } }`, `ResultPage { id; group; name; scene; why: readonly string[]; step; friends: readonly { with: string; line: string }[]; image: string }`

- [ ] 실패하는 데이터 테스트: 결과 49개, 대분류마다 7개, 결과 id와 순서, 대분류, 이름이 `mapping.ts`, writing, design 셋에서 같음, 축 값과 오행이 메모 1절 표와 같음(49줄 fixture), 문항 13개와 선택지 수(7, 4, 5, 5, 6, 5, 3, 3, 2, 5, 2, 2, 7)가 대응표와 writing에서 같음, 표본 대응 셋(1-1 `{leisure:2}` 밖 1, 6-2 `{food:1, social:1}` 비용 0.5 경험, 3-5 신호 없음), `friends[].with`가 아는 id이고 자기 아님, `saju.year` 10개와 `ten_god`이 `tenGod(stem, 丁)`과 같음, 그림 49장이 있음, `pairs`가 1,225개이고 49개 결과의 순서 없는 쌍(같은 결과 포함)을 하나씩 빠짐없이 덮으며 `a`가 1절 순서로 `b`보다 앞이거나 같음, 모든 문장 D93 없음. 궁합: 흔들림 전 예시 여섯 쌍(뜨개질과 뜨개질 96, 러닝과 등산 92, 코딩과 베이킹 81, 보드게임과 필사 39, 와인과 요리 26, 스키와 뜨개질 9), 흔들림 뒤 1,225쌍 구간 수 220, 305, 393, 307(1~24부터), 순서를 바꿔도 같은 값
- [ ] 실패하는 시뮬레이션 테스트(seed 20261130, 20만 회, 사주 없음과 있음 각각): 49개 모두 나옴, 대분류 13.3%~15.3%, 결과 1.5%~2.6%. 사주 있음 `changedRate` 30%~40%, `bonusCounts`에 49개 모두 나옴
- [ ] `calibrate.ts`: 두 경우 분포를 함께 목표(1/7, 1/49)로 bias 반복 조정, 이어서 `changedRate`가 범위 안이 되게 가점 조정(2, 0.8에서 시작). seed 1로 확인. 소수 셋째 자리로 `calibration.ts`에
- [ ] 테스트 통과(10초를 넘으면 회수를 줄이지 말고 판정 함수를 살핌)
- [ ] Commit `feat(web): 신년 취미 데이터, 보정값, 시뮬레이션 테스트`

### Task 5: social 사이트 뼈대와 정적 결과 페이지

**Files:**
- Create: `social/astro.config.mjs`, `social/src/config/site.ts`(prod origin `https://social.myungli-diary.app`만 indexable), `social/src/layouts/{Base.astro,Paper.astro}`(종이, 줄, 머리, ClientRouter), `social/src/components/{Polaroid.astro,Tape.astro,PillButton.astro}`, `social/src/pages/{index.astro,404.astro,robots.txt.ts,favicon.ico.ts,[icon].png.ts,fonts/[file].ts}`, `social/src/pages/test/[test]/result/[result]/{index.astro,og.png.ts}`, `social/src/og/render.ts`, `social/src/check/dist.ts`, `social/scripts/check-dist.ts`, `social/src/tests/registry.ts`, `social/test/{site-config,check-dist,og}.test.ts`
- Modify: `package.json`(build가 두 사이트)

**Interfaces:**
- Consumes: Task 2, Task 4 `loadNewYearHobby`
- Produces: `TESTS`, `renderResultOg(result, groupName): Promise<Uint8Array>`(design OG 배치), `checkSocialDist(distDir, tests): string[]`

- [ ] 실패하는 테스트: `checkSocialDist`가 테스트 페이지, 결과 49개 페이지와 og.png, 404, favicon, robots 누락, HTML의 D93, 깨진 내부 링크, `og:image` 불일치를 알려 줌(fixture). OG가 1200x630 PNG
- [ ] 결과 페이지 정적 부분(JS 없이 보임): 머리 `resultHeader`, 큰 폴라로이드(그림, 대분류, 이름, `scene`), 왜 너인지, 이번 주 첫걸음, 같이 할 친구(두 폴라로이드 링크와 `shareButton`), 7칸 자리, 다시 하기. 저장 줄과 상태별 칸은 Task 7. `og:*`, canonical
- [ ] 390, 1280 폭 스크린샷을 design 시안 `a-diary.html#result`와 나란히 봄
- [ ] Commit `feat(web): social 사이트와 결과 정적 페이지 49개, OG`

### Task 6: 시작, 먼저 나에 대해, 문항, 결과 대기

**Files:**
- Create: `social/src/pages/test/[test]/index.astro`, `social/src/components/{StartScreen.astro,AboutScreen.astro,QuestionScreen.astro,WaitScreen.astro,BirthFields.astro}`, `social/src/scripts/{session.ts,birth-input.ts,quiz.ts}`, `social/test/birth-input.test.ts`

**Interfaces:**
- Consumes: Task 1 `computeChart`, `weakestElement`, Task 3 `judge`, `parseFriend`
- Produces: `session.ts` `setSession({ answers, chart, judgement, friend })`, `getSession()`, `clearSession()`, `saveTabRecord(resultId, answers)`, `readTabRecord(): { resultId; answers } | null`(sessionStorage, 생년월일 없음). `parseBirthText(text: string): { year; month; day } | null`, `readBirthFields(root: HTMLElement): BirthInput | null | BirthError`

- [ ] 실패하는 테스트(jsdom): `parseBirthText` 꼴(Review Focus 1), 빈 칸이면 null(건너뛰기), 시각 모름, 음력, 없는 날짜 오류
- [ ] 화면: 시작(사진 세 장, 제목, `startDesc`, `startButton`), 먼저 나에 대해(생년월일, 양력과 음력, 시각과 모름, 칸 바로 아래 `birthPrivacy`를 `aria-describedby`로, `aboutNext`, `aboutSkip`), 문항(진행 네모 13, `aria-live` `progress`, 고르면 형광펜 0.3초 뒤 0.32초에 다음, 이전), 결과 대기(떨어져 붙는 사진, `waitText`, 약 1초, `prefers-reduced-motion`). 끝나면 `judge` 결과로 ClientRouter 이동(`?with=` 넘김). `<noscript>` 안내
- [ ] Commit `feat(web): 신년 취미 시작, 생년월일, 문항, 결과 대기`

### Task 7: 결과지 상태와 사주 칸, 이미지 저장

**Files:**
- Create: `social/src/components/{SajuAdded.astro,SharedBand.astro,FriendAndMe.astro,SaveRow.astro}`, `social/src/tests/new-year-hobby/pairs.ts`(writing `pairs`), `social/src/scripts/{result-state.ts,saju-added.ts,save-image.ts,share.ts}`, `social/test/{result-state,save-image}.test.ts`

**Interfaces:**
- Consumes: Task 1 `tenGod`, `STEM_PINYIN`, Task 3 `judge`, `nearestWithElement`, `parseFriend`, Task 6 `getSession`
- Produces: `resolveResultState(session, tabRecord, search, pageResultId): "mine" | "friend-done" | "skipped" | "refreshed" | "visitor"`(refreshed는 띠 없이 내 결과, 사주 칸은 건너뜀과 같은 입력 권유), `drawSaveImage(result, groupName): Promise<Blob>`

- [ ] 실패하는 테스트: `resolveResultState` 다섯 상태(탭 기록 같음, 다름, 없음), `?with=` 경우(Review Focus 2, 3). 저장 그림 크기 1080x1920과 사주 글자가 없음(canvas mock으로 그린 글 목록 확인)
- [ ] 상태별: 내 결과(저장 줄, 4칸 사주 한 줄 `saju.why`, 7칸 도장 다섯 소수 한 자리와 모자란 기운 동그라미, `filled` 또는 `stronger`와 덤 취미 `bonusChip`, 정미년 `saju.year`, `sajuNotice`, `appButton`), 친구와 마침(3칸: 두 폴라로이드 친구 왼쪽, "우리 궁합", 64px 퍼센트와 척도 스티커, 줄을 넘으면 1px씩 13px까지, 화면 읽기 "우리 궁합 81% 찰떡 궁합!", 쌍 한 줄 `pairs`), 덤 취미 `bonusHobby` + `bonusChip`, 건너뜀(7칸 `noBirth`, 생년월일 칸, `birthPrivacy`, `noBirthButton`로 다시 판정), 공유로 열어 봄(맨 위 `sharedBand`, 7칸 `sharedVisitor`, `birthPrivacy`, `sharedVisitorButton`, 저장 줄과 다시 하기 숨김)
- [ ] 저장: canvas, 글꼴과 그림 로드 뒤, `navigator.share({ files })` 안 되면 내려받기, `savedNotice`, `saveFailed`. 링크 보내기와 친구 공유는 `shareText`, 안 되면 복사 `linkCopiedNotice`
- [ ] Commit `feat(web): 결과지 상태 넷, 사주가 보탠 것, 이미지 저장`

### Task 8: 배포 자리, e2e, 문서

**Files:**
- Modify: `firebase.json`(hosting 배열, target `landing`, `social`), `.firebaserc`, `deploy/terraform/*`(social 사이트와 도메인), `deploy/README.md`, `.github/workflows/deploy-web.yml`(`vars.WEB_SOCIAL_DEPLOY_ENABLED`), `e2e/playwright.config.ts`(project `social`, 47296), `site/test/hosting.test.ts`, `web/CLAUDE.md`(범위, 계약 표에 writing social 생성물, design self-test 명세, core C47, 현재 상태, 다음 할 일)
- Create: `e2e/social.spec.ts`

- [ ] 에뮬레이터가 두 사이트를 띄우는 포트를 출력으로 확인해 고정(사실 표에)
- [ ] e2e: 건너뛰기로 첫 선택지만 골라 끝까지 → `judge` 결과 페이지(건너뜀 상태), "사주 더해서 다시 보기"로 다시 판정. 생년월일(양력, 시각)로 끝까지 → 도장 값이 `computeChart` 값의 소수 한 자리. 그 흐름 내내 모든 요청의 주소와 본문, `location`에 생년월일 숫자가 없고 결과 문서를 다시 받지 않으며, 끝난 뒤 localStorage, sessionStorage, 쿠키, IndexedDB에 생년월일 없음(sessionStorage는 결과 id와 답만). 결과 페이지 새로 고침이 refreshed 상태. 오프라인에서 7칸 계산. JS 끈 context에서 결과 페이지 이름과 한 줄, `og:image` 200 PNG 1200x630. `?with=` 친구와 나, 모르는 값이면 없음. 공유로 열어 봄 상태. 이미지 저장이 1080x1920 PNG 내려받기. 랜딩 e2e 그대로
- [ ] `terraform fmt -check`, `terraform validate`, actionlint, `pnpm e2e`
- [ ] #1332 사용자 준비물 코멘트(Terraform apply 두 환경, Cloudflare DNS 두 기록, `WEB_SOCIAL_DEPLOY_ENABLED=true`)
- [ ] Commit, PR B 본문 `Closes #1418`, `참고 #1332`
