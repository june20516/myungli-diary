# WB2-2 신년 목표 테스트 Implementation Plan

> **agentic worker에게:** 이 plan을 task 단위로 구현하려면 suberpower:subagent-driven-development(권장) 또는 suberpower:executing-plans를 사용하세요. Step은 checkbox(`- [ ]`) 문법을 사용합니다.

**Goal:** 신년 목표 테스트(시작, 생년월일, 20문항, 주 목표와 곁 목표 판정, 결과 대기, 결과지 상태 셋, 이미지 저장, 결과 49개 정적 페이지와 OG)를 writing과 design 생성물로 `social` staging까지 올립니다(#1472).

**Architecture:** 신년 취미가 만든 공용 부분(사주 모듈, site-kit, 생년월일 칸, 세션, 결과지 상태, 공유)을 테스트 id로 갈라 다시 씁니다. 판정은 신년 취미의 `score.ts`와 맞지 않아(복합 점수, 최대 점수로 나누기, 곁 목표) `packages/self-test/src/goal.ts`를 새로 둡니다. 점수표와 십성 대응은 web 데이터 파일, 문장은 writing 생성물, 결과 id와 그림과 소품은 design 폴더에서 읽고 테스트로 셋을 맞춥니다. 결과 페이지는 JS 없이 주 결과를 보이고, 응답과 생년월일에서 나온 칸만 브라우저에서 그립니다.

**Tech Stack:** Astro 7(정적, ClientRouter), TypeScript, Vitest, Playwright, satori와 sharp(OG), canvas(저장 그림).

**Spec:** 메모 `docs/specs/2026-12-01-wb2-new-year-resolution-design.md`(1~4절), 틀 메모 `docs/specs/2026-11-30-wb2-new-year-hobby-design.md`, 공통 메모 `docs/specs/2026-11-30-wb2-self-test-program-design.md`, design 명세 `docs/identity/design/web/self-test/new-year-resolution/README.md`(V142, V143, V144), 시안 `docs/identity/design/artifacts/2026-12-02-wb2-resolution/b1.html`, `share.html`, writing 생성물 `docs/identity/writing/generated/social/new-year-resolution/ko.json`(W90), 요청 #1472와 그 코멘트 둘

## PR
| PR | Task | 닫는 것 |
| --- | --- | --- |
| 하나 | 1~7 | `Closes #1472`. 요청 일부만 끝나면 draft로 둠 |

## 확인한 사실
| 사실 | 출처 |
| --- | --- |
| 의존 일 끝남: core #1469(십성 표 그대로), writing #1470(PR #1508), design #1471, #1509(결과지 실측, 그림 49장 다시 그림) | `gh issue view` 2026-12-08 |
| writing 생성물: `targets[7]{id,name}`, `ways[7]{id,name,style}`, `results[49]{id,target,way,name,scene,first,mates[2]}`, `weave[42]{main,side,line}`, `match{<대상>}`, `why{answer,luck,match}`(`{answer:으로}`, `{luck:도}`, `{goal:으로}` 등), `year{<병음>{stem,ding,ji,text}}`(`ding`, `ji`는 "겁재" 같은 한글 십성), `questions[20]{text,options[]{text}}`(점수 `map` 없음), `ui` 48키 | 생성물 |
| 생성물 `ui`에 생년월일 장 키가 `birthIntro`, `progressBirthLabel`뿐. 신년 취미 장의 나머지 14키는 writing에 요청함 | #1528 |
| 참여 숫자 문구는 writing #1504, API는 server #1502. 붙이는 일은 web #1503 | 이슈 |
| design 결과: `results.json`(대상 7 × 결과 7, 그림 경로), `results/<id>.webp` 720×960 49장 | `results.json` |
| 소품 webp 17장은 지금 시안 폴더 `artifacts/2026-12-02-wb2-resolution/props/`에만 있음. 계약 폴더 `self-test/new-year-resolution/props/`로 옮기기를 design에 요청함 | #1527 |
| 조사 규칙(시안 `josa()`): 받침이 있으면 앞 형태, ㄹ 받침의 으로는 로, 없으면 뒤 형태. 짝 표는 으로/로, 을/를, 이/가, 은/는, 과/와. 목록 밖 조사(도, 에)는 그대로 붙임. `/`는 줄바꿈 | 시안 318~330행 |
| 글꼴: Gaegu 700(손글씨), 고운돋움 400(본문). Gaegu-Bold 원본 `google/fonts@16680f8688ffcd467d2eb2146a9ce0343404581d/ofl/gaegu/Gaegu-Bold.ttf` sha256 `cc38a4af9506a45254d1ce07c589ec473d9e5f0be319e5a77b17c214903f8c1c`. 고운돋움은 site-kit에 이미 있음 | 명세 공통, 2026-12-08 내려받아 확인 |
| `tenGod(of, other)`는 `TEN_GODS` 값(`BIGYEON`, `GEOPJAE` 등)을 돌려줌 | `packages/saju/src` |
| 신년 취미 구조: 주소 `config/routes.ts`, 탭 기록 키 `scripts/session.ts`, 페이지 데이터 `scripts/client-data.ts`, 빌드 검사 `check/dist.ts`, `scripts/check-dist.ts`, 글꼴 `fonts.ts`가 신년 취미 한 테스트에 묶여 있음 | 코드 |
| social `/`는 신년 취미 시작으로 감(e2e "첫 화면은 테스트 시작으로") | `e2e/social.spec.ts` |

## 정한 것
| 항목 | 값 | 이유 |
| --- | --- | --- |
| 공용 부분 가르기 | `routes`, 탭 기록 키, 페이지 데이터 읽기, 빌드 검사, 글꼴 글자 모음을 테스트 id를 받게 바꿈. 신년 취미 동작과 산출물은 그대로 | 두 테스트, 이후 테스트도 같은 틀 |
| 판정 코드 자리 | `packages/self-test/src/goal.ts`(의존성 없음, 브라우저와 빌드 테스트가 같이 씀) | 신년 취미 `judge`와 같은 자리, 다른 모델 |
| 최대 점수 | 점수표에서 문항마다 값별 최고 점수를 더해 셈. 테스트가 메모 표(몸 22 ~ 걍생 27)와 같은지 봄 | 표를 손으로 옮기지 않음 |
| 점수표 원본 | `mapping.ts`. 데이터 테스트가 메모 2절 문항 표 20개를 읽어 같은지 봄 | 신년 취미 대응표 테스트와 같은 방식 |
| 동점 | 그 값이 처음 점수를 받은 문항(고른 답 기준)이 앞인 값. 아무 문항에서도 점수를 받지 않은 값끼리는 메모 1절 표 순서이고, 점수를 받은 값 뒤 | 메모 판정 2, 3. 0점 값 순서는 메모가 말하지 않아 표 순서로 |
| 생년월일 없음의 곁 목표 | 답 2위(같은 동점 규칙, 1위 뺌) | 메모 판정 5 |
| 지키는 방식 근거 답 | 그 방식에 점수를 준 답을 점수 내림차순, 같으면 문항 순서로 최대 3개. 0점 답은 빼므로 1~3개 | 메모 3절 6 |
| 사주 막대 값 | 정규화 점수(0~1)를 그대로 폭 비율로, 사주 가점 0.1은 운 대상 막대 끝에 빗금 조각으로 | 명세 7칸 |
| 판정 세 경우 이름 | `match`, `answer`(답이 주), `luck`(운이 주), 생년월일 없으면 `none` | writing `why` 키와 같음 |
| 결과 페이지 JS 없이 | 1 결과, 5 1월 첫 주, 6 실천 스타일(`styleTitleOther`, 근거 답 없음), 8 메이트, 나도 해 보기 | 명세 "기본" 상태 |
| 공유 링크 | 결과 주소 + 공유 표시만(친구 id 없음, 친구와 나 칸 없음) | 메모 3절 |
| 9칸 쪽지 | 순수 함수 `nineSliceRects`가 아홉 조각의 원본, 대상 사각형을 계산하고 저장 그림(canvas)과 OG(sharp composite)가 함께 씀. 화면은 CSS `border-image` | 세 곳이 같은 쪽지 |
| 참여 숫자 자리 | 시작 화면 버튼 아래 1.5em 빈 줄만 둠(명세가 늘 비워 두라고 함). 스티커와 나도 해 보기 줄은 #1503에서 | 숫자는 #1503 |
| 소품과 생년월일 키 | 계약 폴더와 생성물에서만 읽음. #1527, #1528이 병합되기 전에는 Task 1~3만 진행 | 계약 밖 경로를 읽지 않음 |
| social `/` | 그대로 신년 취미 시작 | 이 요청 밖 |
| 탭 기록 키 | `myungli-social:<테스트 id>` | 두 테스트 기록이 섞이지 않음 |

## Global Constraints
* 생년월일과 사주 값(일간, 운 대상, 곁 목표, 판정 경우)은 서버, 분석, 로그(`console` 포함), 주소, localStorage, sessionStorage, IndexedDB, 쿠키에 넣지 않음. sessionStorage에는 `{resultId, answers}`만
* 공유 링크, OG, 저장 그림에는 주 결과(그림, 이름, 한 줄)만. 곁 목표, 같이 하기 줄, 근거 답, 사주 칸은 넣지 않음
* 사용자에게 보이는 글에 U+2014, U+2013, U+00B7 없음(D93). 문장은 writing 생성물만, web이 짓지 않음. 화면에 "결심", 대상 × 방식 조합 태그를 쓰지 않음
* 점수, 최대 점수, 사주 가점 0.1, 십성 → 대상 표는 메모 2절 그대로. 보정값 없음
* `packages/self-test`는 Node API를 쓰지 않음
* 라이트 고정, 폭 최대 430, 안쪽 18, 390×844 첫 화면에 사진과 이름 쪽지가 다 들어옴
* 쪽지 위 접착띠와 오른쪽 아래 말린 귀퉁이에 글과 버튼을 두지 않음
* `prefers-reduced-motion`이면 움직임 없이 바로 보임
* 신년 취미 단위 테스트와 e2e는 바뀌지 않고 통과
* any 금지

## Review Focus
1. 생년월일 있음에서 운 대상 둘의 답 점수가 같고 그중 정(丁) 쪽이 내 대상이 아닌 경우 → 운 대상은 정 쪽, 가점으로 견줘 주와 곁을 정함(일치로 보지 않음)
2. 대상 점수가 모두 0(대상 없는 선택지만 고름) → 내 대상은 표 순서 첫 값(몸), 곁은 둘째(돈), 판정이 throw하지 않음
3. 이긴 방식에 점수를 준 답이 1개나 2개뿐 → 근거 답 카드도 그 수만큼만, 빈 카드 없음
4. 결과 페이지를 새로 고침(메모리 비고 탭 기록 같음) → 내 결과, 사주 칸은 잠긴 칸, 잠긴 칸에 생년월일을 넣으면 남은 답으로 다시 판정하고 결과가 바뀌면 새 주소로
5. 탭 기록의 답 길이가 20이 아니거나 선택지 번호가 범위 밖(배포로 문항이 바뀐 뒤) → 탭 기록 없음으로 보고 기본 상태

---

### Task 1: 공용 부분을 테스트 id로 가르기, Gaegu 글꼴

**Files:**
- Modify: `social/src/config/routes.ts`, `social/src/scripts/session.ts`, `social/src/scripts/client-data.ts`, `social/src/check/dist.ts`, `social/scripts/check-dist.ts`, `social/src/fonts.ts`, 신년 취미 쓰는 곳(`scripts/quiz.ts`, `scripts/result.ts`, 페이지, `tests/new-year-hobby/client-data.ts`), `packages/site-kit/src/fonts/source.ts`
- Create: `social/src/tests/registry.ts`, `social/src/text/josa.ts`
- Test: `social/test/{routes,josa,check-dist,session}.test.ts`

**Interfaces:**
- Produces:
  - `testRoutes(testId: string): { testPath; resultPath(id); ogPath(id); sharedResultPath(id, friendId?: string | null); startPath(friendId?: string | null) }`, `hasShareMark(search)`, `SHARE_PARAM`, `SHARE_VALUE`는 그대로
  - `saveTabRecord(testId, record, storage?)`, `readTabRecord(testId, isValidAnswers, storage?)`
  - `readClientData<T>(elementId: string): T`
  - `TESTS: readonly { id: string; resultIds: readonly string[]; texts(): string[] }[]`(registry, 빌드 검사와 글꼴이 돎)
  - `checkSocialDist(distDir, origin, tests: readonly { id; resultIds }[]): string[]`
  - `fillCopy(template: string, values: Readonly<Record<string, string | number>>): string`(`{name}`과 `{name:조사}`), `slashLines(text: string): string[]`
  - site-kit `FONTS.gaeguBold`

- [ ] 실패하는 테스트: `testRoutes("new-year-resolution").resultPath("body-proof")`가 `/test/new-year-resolution/result/body-proof/`, `sharedResultPath`가 `?from=share`. 탭 기록이 테스트마다 따로(한쪽을 써도 다른 쪽은 null). `fillCopy("{a:으로} {b:으로} {c:으로} {d:도} {e:를}", {a:"건강", b:"성취", c:"서울", d:"여행", e:"마음"})`가 `"건강으로 성취로 서울로 여행도 마음을"`. 없는 자리표시자는 throw. `slashLines("가/나")`가 `["가","나"]`. `checkSocialDist`가 두 테스트의 결과 페이지와 og.png 누락을 각각 알림(fixture)
- [ ] 구현. 신년 취미 호출부는 `testRoutes("new-year-hobby")`와 키 `myungli-social:new-year-hobby`(지금 키와 같음)로
- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm build`, `social/dist` 파일 목록이 바꾸기 전과 같음, `pnpm e2e --project social` 통과
- [ ] Commit `refactor(web): social 공용 부분을 테스트 id로 가름`

### Task 2: 목표 판정 `goal.ts`

**Files:**
- Create: `packages/self-test/src/goal.ts`, `packages/self-test/test/goal.test.ts`
- Modify: `packages/self-test/src/index.ts`

**Interfaces:**
- Produces:
  - `interface GoalChoice { readonly targets: Partial<Record<string, number>>; readonly ways: Partial<Record<string, number>> }`
  - `interface GoalModel { readonly targets: readonly string[]; readonly ways: readonly string[]; readonly questions: readonly (readonly GoalChoice[])[]; readonly luckBonus: number }`
  - `type GoalCase = "match" | "answer" | "luck" | "none"`
  - `interface GoalJudgement { resultId: string; way: string; main: string; side: string | null; mine: string; luck: string | null; goalCase: GoalCase; targetScores: Readonly<Record<string, number>>; wayScores: Readonly<Record<string, number>> }`(점수는 최대 점수로 나눈 값)
  - `goalMaxScores(model): { targets: Record<string, number>; ways: Record<string, number> }`
  - `judgeGoal(model, answers: readonly number[], luckTargets: readonly [ding: string, ji: string] | null): GoalJudgement`
  - `wayEvidence(model, answers, way: string, limit = 3): readonly { question: number; option: number; points: number }[]`

판정(메모 2절): 점수 = 고른 선택지 값 합 ÷ 최대 점수. 방식과 내 대상은 최고값(동점은 "정한 것" 동점 규칙). 운 대상 = 두 운 대상 중 점수 높은 쪽, 같으면 `ding`. 운 = 내 대상이면 `match`(곁 null). 다르면 운 + `luckBonus` > 내 대상이면 `luck`(주 운, 곁 내 대상), 아니면 `answer`(같으면 내 대상이 주). 생년월일 없으면 `none`, 곁은 답 2위. 결과 id `<주>-<방식>`.

- [ ] 실패하는 테스트(작은 모델): 동점 순서(처음 점수 받은 문항, 0점 값은 표 순서), 세 경우와 `none`, 가점 경계(운 + 0.1 = 내 대상이면 `answer`), Review Focus 1, 2, `wayEvidence` 순서와 1~2개만 있는 경우(Review Focus 3), 답 길이나 번호가 틀리면 throw
- [ ] 구현, 통과
- [ ] Commit `feat(web): 신년 목표 판정(주 목표, 곁 목표)`

### Task 3: 신년 목표 데이터와 도달 테스트

**Files:**
- Create: `social/src/tests/new-year-resolution/{mapping.ts,luck.ts,model.ts,load.ts,images.ts,client-data.ts,page-data.ts}`, `social/test/{new-year-resolution-data,new-year-resolution-reach}.test.ts`
- Modify: `social/src/config/paths.ts`(메모 경로), `social/src/tests/registry.ts`

**Interfaces:**
- Consumes: Task 2 전부, saju `tenGod`, `Stem`, `TenGod`, `STEM_PINYIN`
- Produces:
  - `TARGETS`, `WAYS`(메모 1절 순서 id), `QUESTIONS: readonly (readonly GoalChoice[])[]`, `MODEL: GoalModel`(`luckBonus: 0.1`)
  - `TEN_GOD_TARGET: Readonly<Record<TenGod, string>>`, `TEN_GOD_LABEL: Readonly<Record<TenGod, string>>`(비견 ~ 정인), `yearLuck(dayStem: Stem): { ding: TenGod; ji: TenGod; targets: readonly [string, string] }`(정 丁, 기 己)
  - `loadNewYearResolution(): ResolutionContent`(writing 생성물 + design `results.json`. 모양이 다르거나 `UI_KEYS`가 하나라도 없으면 throw), `ResolutionContent { ui; targets: {id,name}[]; ways: {id,name,style}[]; results: {id,target,way,name,scene,first,mates:[string,string],imagePath}[]; weave: Record<"<main>|<side>", string>; match: Record<target, string>; why: Record<"answer"|"luck"|"match", string>; year: Record<StemPinyin, {stem,ding,ji,text}>; questions: {text, options: string[]}[] }`
  - `resultImage(id)`, `propImage(name)`(design `props/*.webp`), `RESOLUTION_DATA_ID`, `resolutionClientData(pageResultId: string | null)`

- [ ] 실패하는 데이터 테스트: 메모 2절 문항 표 20개를 읽어 `QUESTIONS`와 같음(대상, 방식 이름을 id로, "없음"은 빈 값). `goalMaxScores`가 메모 표(몸 22, 돈 17, 일 16, 공부 20, 여행 16, 관계 27, 마음 20, 갓생 15, 루틴 19, 인증 17, 기록 22, 모임 15, 작심삼일 19, 걍생 27). 문항 수 20과 문항별 선택지 수가 writing과 같음. 결과 id와 순서, 대상, 방식, 이름이 writing과 design에서 같고 그림 49장이 있음. `mates`가 아는 id 둘이고 같은 방식이며 대상이 메모 3절 짝 목표. `weave`가 서로 다른 대상의 순서 있는 쌍 42개를 빠짐없이. `match` 7, `why` 셋의 자리표시자가 `answer`, `luck`, `goal`만. 일간 10개마다 `yearLuck`이 메모 2절 일간 표와 같고 writing `year.<병음>.ding`, `ji`가 `TEN_GOD_LABEL`과 같음. 모든 문장 D93 없음
- [ ] 실패하는 도달 테스트(`mulberry32(20261208)`, 무작위 답 2만 회, 생년월일 없음과 일간 10개 고르게 각각): 49개 결과 모두 나옴, 생년월일 있음에서 `match`, `answer`, `luck`이 모두 나옴, 같은 seed 같은 결과
- [ ] 구현, 통과. `load.ts`의 생년월일 장 키는 #1528 병합 뒤 `UI_KEYS`에 넣음(그 전에는 이 테스트 파일만 통과해도 됨)
- [ ] Commit `feat(web): 신년 목표 점수표, 십성 대응, 데이터 테스트`

### Task 4: 결과 정적 페이지 49개와 OG

**Files:**
- Create: `social/src/pages/test/new-year-resolution/result/[result]/{index.astro,og.png.ts}`, `social/src/components/resolution/{Note.astro,Polaroid.astro,Tape.astro,ResultCard.astro,FirstStep.astro,StyleCard.astro,Mates.astro,MeToo.astro}`, `social/src/styles/resolution.css`, `social/src/og/resolution.ts`, `social/src/draw/nine-slice.ts`
- Test: `social/test/{nine-slice,resolution-og}.test.ts`, `social/test/check-dist.test.ts` 보탬
- Modify: `social/src/fonts.ts`(Gaegu 700 face와 신년 목표 글자)

**Interfaces:**
- Consumes: Task 1 `testRoutes`, `slashLines`, Task 3 `loadNewYearResolution`, `resultImage`, `propImage`
- Produces: `nineSliceRects(src: {w;h}, slice: number, dst: {x;y;w;h}, border: number): readonly { sx; sy; sw; sh; dx; dy; dw; dh }[]`(9개), `renderResolutionOg(result, saveHeader): Promise<Uint8Array>`

- [ ] 실패하는 테스트: `nineSliceRects`가 모서리 넷은 늘리지 않고 아홉 조각이 대상 사각형을 빈틈과 겹침 없이 덮음. OG가 1200×630 PNG이고 그린 글이 `saveHeader`, 이름, 장면, "명리일기"뿐
- [ ] 페이지(JS 없이): 머리 `title`, 1 결과(폴라로이드와 이름 쪽지, 명세 수치), 5 1월 첫 주, 6 실천 스타일(`styleTitleOther`), 8 메이트(두 결과 링크, 공유 표시 없음), 나도 해 보기(→ 시작). `og:*`, canonical. 상태별 칸은 `hidden` 자리만(Task 6)
- [ ] 390, 1280 폭 스크린샷을 시안 `b1.html#result-basic.<id>`와 나란히 봄(쪽지 접착띠, 귀퉁이에 글 없음)
- [ ] `pnpm build`가 두 테스트를 검사하고 통과
- [ ] Commit `feat(web): 신년 목표 결과 정적 페이지 49개와 OG`

### Task 5: 시작, 생년월일, 문항, 결과 대기

**Files:**
- Create: `social/src/pages/test/new-year-resolution/index.astro`, `social/src/components/resolution/{StartScreen.astro,QuestionScreen.astro,WaitScreen.astro}`, `social/src/scripts/resolution/quiz.ts`
- Modify: `social/src/components/BirthFields.astro`(문구를 props로 받음, 신년 취미 호출부 맞춤)

**Interfaces:**
- Consumes: Task 1 세션과 주소, Task 2 `judgeGoal`, Task 3 `MODEL`, `yearLuck`, 생년월일 `readBirth`
- Produces: 세션 `{ answers, chart, resultId }`(chart는 메모리만), 탭 기록 `{ resultId, answers }`

- [ ] 화면: 시작(쪽지 네 장, `startYear`, `startTitle` 두 줄, `startDesc`, `startMeta`, `startButton`, 그 아래 1.5em 빈 줄), 생년월일 장(신년 취미와 같은 칸과 규칙, `birthIntro`), 문항(진행 동그라미 `progressBirthLabel` + 칸 20, 지금 칸 1.35배와 동그라미, `progress`, 선택지 색종이, 고르면 밑줄과 하트 뒤 0.65초에 다음, `back`), 결과 대기(`waitText`, 약 1초). 끝나면 `judgeGoal` 결과의 공유 표시 주소로 ClientRouter 이동. `<noscript>` 안내
- [ ] 신년 취미 e2e 그대로 통과
- [ ] Commit `feat(web): 신년 목표 시작, 생년월일, 문항, 결과 대기`

### Task 6: 결과지 내 결과, 친구가 보냄, 이미지 저장

**Files:**
- Create: `social/src/components/resolution/{Goals.astro,Weave.astro,Evidence.astro,Luck.astro,Locked.astro,SharedBand.astro}`, `social/src/scripts/resolution/{result.ts,save-image.ts}`
- Test: `social/test/{resolution-result,resolution-save-image}.test.ts`

**Interfaces:**
- Consumes: Task 1 `resolveResultState`, 탭 기록, `fillCopy`, Task 2 `judgeGoal`, `wayEvidence`, Task 3 `yearLuck`, `TEN_GOD_LABEL`, Task 4 `nineSliceRects`
- Produces: `resolutionView(judgement: GoalJudgement, content): { goals: {kind:"match"; target} | {kind:"pair"; first:{target; luck: boolean}; second:{target; luck: boolean}}; weaveLine: string | null; whyLine: string | null; bars: {target; answer: number; bonus: number}[] }`(순수 함수), `drawResolutionSaveImage(result, ui): Promise<Blob>`

- [ ] 실패하는 테스트: `resolutionView` 네 경우(`match`는 카드 하나와 `match` 줄, 같이 하기 없음, 막대 하나 / `answer`는 2위 카드에 사주 표시와 `why.answer` / `luck`은 1위 카드에 사주 표시와 `why.luck` / `none`은 사주 표시 없음, `whyLine` null, 같이 하기는 1위 main 2위 side 줄). `why` 조사 채움(성취로, 건강으로). 저장 그림 1080×1920이고 그린 글이 `saveHeader`, 이름, 장면, `imageSource`뿐(canvas mock)
- [ ] 상태: 내 결과(머리 `saveImage`, 3 추천 목표 또는 원픽, 4 같이 하기, 6 `styleTitleMine`과 `answersTitle` 근거 답, 7 사주 칸(`yearTitle`, 일간 `dayLabel`, 정과 기 두 칸 십성과 대상, `year.text` 두 줄, 막대와 `barLegend`, `why`, `sajuNotice`, `appButton`) 또는 잠긴 칸(`lockTitle`, 생년월일 칸, `lockButton` → 다시 판정, 바뀌면 새 주소), 8 `shareButton`과 알림, 9 `retry`), 친구가 보냄(맨 위 `sharedBand`), 기본(정적 그대로). 새로 고침은 내 결과 + 잠긴 칸(Review Focus 4)
- [ ] 저장: 글꼴과 그림, 소품 로드 뒤 canvas, Web Share 파일, 안 되면 내려받기, `savedNotice`, `saveFailed`. 링크: `shareText`와 공유 표시 주소, 안 되면 복사 `linkCopiedNotice`, 실패 `linkFailed`
- [ ] 움직임: 쪽지 떨어져 붙음, 테이프, 도장 톡, 칸이 화면에 들어올 때 차례로. reduced-motion이면 없음
- [ ] 390×844에서 사진과 이름 쪽지가 첫 화면에 다 들어옴, 시안 `sheet.html`과 네 경우 나란히 봄
- [ ] Commit `feat(web): 신년 목표 결과지 상태, 사주 칸, 이미지 저장`

### Task 7: e2e, 문서

**Files:**
- Create: `e2e/social-resolution.spec.ts`
- Modify: `e2e/playwright.config.ts`(social project `testMatch: /social.*\.spec\.ts/`), `web/CLAUDE.md`(현재 상태, 다음 할 일)

- [ ] e2e: 생년월일 없이 첫 선택지로 끝까지 → 결과 id가 `judgeGoal(MODEL, 답, null)`과 같음, 사주 칸 잠김, 잠긴 칸에 생년월일을 넣어 다시 판정. 생년월일(양력, 시각)로 끝까지 → 일간 칸과 운 표시가 `yearLuck` 값. 그 흐름 내내 요청 주소와 본문, `location`에 생년월일 숫자가 없고, 끝난 뒤 저장소에 생년월일과 사주 값이 없음(sessionStorage는 결과 id와 답만). 새로 고침은 내 결과와 잠긴 칸. 공유 표시 주소는 띠, 표시 없는 같은 주소(새 탭)는 기본. JS 끈 context에서 결과 이름, 장면, 1월 첫 주, 메이트, `og:image` 200 PNG 1200×630. 이미지 저장이 1080×1920 PNG 내려받기. 탭 기록 답이 20개가 아니면 기본(Review Focus 5). 신년 취미 e2e 그대로
- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm e2e` 로컬 통과
- [ ] Commit, push, PR 본문 `Closes #1472`, 처리한 Issue: 없음. staging 배포 뒤 `social.staging.myungli-diary.app/test/new-year-resolution/`에서 끝까지 확인하고 #1472에 보고
