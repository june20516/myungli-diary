# app-rn: 모바일 앱 (React Native, Expo)

Flutter 앱(`app/`)을 옮기는 자리입니다(D161). 이 디렉터리에서 시작한 세션은 **app 세션**입니다. 루트 `CLAUDE.md`와 [`docs/workflow.md`](../docs/workflow.md)를 함께 따릅니다. 할 일과 순서는 [이전 계획](../docs/plans/2026-12-15-rn-migration.md)에 있습니다.

## 범위

- **1:1로 옮깁니다(M3).** 기능, 문구, 모양을 더하거나 빼지 않습니다. 제품 범위와 동작의 기준은 Flutter 앱과 [`app/CLAUDE.md`](../app/CLAUDE.md)입니다.
- `app/`은 동결입니다. 고치지 않고 읽기만 합니다.
- 결정은 [`app/docs/decisions.md`](../app/docs/decisions.md)에 `A<n>`으로 이어 적습니다.

## 고칠 수 있는 곳

`app-rn/`, `.github/workflows/app-rn.yml`, `app/docs/decisions.md`, GitHub Issues. 비밀과 환경 파일은 `$MYUNGLI_LOCAL_DIR/app/<환경>/`에 있고 경로로만 다룹니다(D98). `.local/`에는 버려도 되는 산출물만 둡니다.

## 구조

| 위치                                   | 내용                                                                                                        |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `src/app/`                             | 라우트(expo-router). 화면을 조립만 함                                                                       |
| `src/core/`                            | API, 저장소, 다국어, 시간, 플랫폼 연결                                                                      |
| `src/design/`                          | 토큰, 컴포넌트, 움직임                                                                                      |
| `src/dev/`                             | 개발 번들에만 들어가는 시나리오 앱(fake 모드, staging 시험)과 시나리오 고르기                               |
| `src/shell/`                           | 앱 뿌리, 진입 갈래, 화면 쌓기, 탭, 자리 표시 화면, 화면 명세(`screen-specs.ts`)                             |
| `src/features/<기능>/`                 | `model`, `data`, `application`, `presentation`. 다른 기능의 `data`와 `presentation`은 가져오지 않음(ESLint) |
| `modules/`                             | 로컬 네이티브 모듈(Expo Modules API)                                                                        |
| `storybook/`                           | 컴포넌트 카탈로그. 컴포넌트마다 상태 이야기가 있고 이름은 Widgetbook과 같음. 출시 번들에는 없음             |
| `plugins/`, `config/`, `app.config.ts` | 네이티브 설정. `ios/`와 `android/`는 prebuild가 만들고 커밋하지 않음                                        |
| `fixtures/`                            | fake 모드의 시나리오와 응답. 안내는 `fixtures/README.md`                                                    |
| `test/`                                | Jest 시험. 폴더는 `src/`를 따름                                                                             |
| `tool/`                                | 생성기와 검사 스크립트. Flutter 기준 그림은 `tool/baseline/`, fixture 도구는 `tool/fixtures/`               |

## 검사

시점마다 돌리는 것은 계획의 "시험 실행 규칙"을 따릅니다. CI는 `npm run check`, 생성 코드 차이, Jest를 봅니다(A206). **빌드, Maestro, 그림 비교는 로컬 결과가 병합 판단의 근거**이므로 커밋, 기기, 통과와 건너뜀 수, 시간을 작업 Issue에 남깁니다.

| 명령                                      | 하는 일                                                                                                          |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `npm run check`                           | Prettier, ESLint, tsc(CI와 같음)                                                                                 |
| `npx jest <파일>`                         | 고치는 중: 고친 것과 직접 관련된 시험만                                                                          |
| `npx jest --findRelatedTests <바꾼 파일>` | PR 올리기 직전. 화면을 바꿔도 흐름 시험은 고르지 못하므로 `test:flows`에서 따로 고름                             |
| `npm run test:unit`, `test:flows`         | 흐름 시험을 뺀 모두, 흐름 시험만. CI는 흐름 시험을 결과가 바뀔 수 있는 PR에서만 돌림(`tool/ci/affects-flows.sh`) |
| `npm run test:contract`                   | 계약 파일(`docs/`, `server/`)을 읽는 시험만                                                                      |
| `npm run gen:check`                       | 계약에서 만든 코드(`gen/`)가 최신인지. CI도 돌림                                                                 |
| `npm run storybook`                       | 개발용 앱에 앱 대신 컴포넌트 카탈로그를 띄움(네이티브 빌드 없음)                                                 |
| `npm run check:fixtures`                  | fixture가 계약 스키마와 맞는지(uv 필요)                                                                          |
| `npm run check:e2e-coverage`              | 흐름이 덮는 IA 경로, 상태, 결정이 기준선보다 줄지 않았는지                                                       |
| `npm run check:prod-bundle`               | prod 산출물에 staging과 fake 모드 표지가 없는지                                                                  |

- **종료 코드:** 출력을 `| tail`이나 `| grep`으로 줄이면 실패가 가려집니다. `set -o pipefail`을 켜거나 종료 코드를 따로 봅니다(#1696).
- **시간 초과:** 기계가 바쁠 때 난 시간 초과는 변경 탓으로 단정하지 않고, 그 파일만 다시 돌려 가립니다(#1696).
- **계약을 읽는 시험**은 이름을 `*.contract.test.ts(x)`로 짓고 `test/support/contract-files.ts`로 읽습니다.
- **구현 전인 시험**은 `checkOrPending`으로 감싸고 `test/support/pending-checks.ts`에 이유를 적습니다. 구현하는 PR이 목록에서 지웁니다.
- **화면을 옮기면** 라우트의 `PlaceholderScreen`을 바꾸고 `src/shell/screen-specs.ts`에 상태와 출구를 등록합니다. 앱 바 제목은 화면 시험에서 `expectAppBarTitle`로 확인합니다. 둘 다 계약 시험이 요구합니다.
- 시험은 네트워크에 나가지 않습니다(`jest.setup.ts`).

## E2E(Maestro)

| 명령                                            | 하는 일                                                                     |
| ----------------------------------------------- | --------------------------------------------------------------------------- |
| `tool/e2e/run.sh <ios\|android> [흐름 파일...]` | fake 모드로 `.maestro/flows`를 돌림. 개발 빌드가 깔려 있으면 됨             |
| `tool/e2e/run.sh <ios\|android> --staging`      | `staging` 태그가 붙은 흐름을 staging server에 대고 돌림(gcloud 로그인 필요) |

- 흐름은 `support/start-scenario.yaml`로 시작하고, 화면 도착은 `support/expect-screen.yaml`로 봅니다. 그림 이름은 `<화면>__<상태>-<흐름>.png`라 흐름 이름을 겹치지 않게 짓습니다.
- **덮는 범위:** 흐름이 거치는 IA 경로, 상태, 결정을 Maestro 흐름은 `# covers: {"exits": ["launch>welcome"]}` 주석으로, `test/flows`의 Jest 흐름은 `covers({ … })`로 적고, 늘었으면 `npm run check:e2e-coverage -- --update`로 기준선을 올립니다.
- **업데이트 시험:** `tool/update/run.sh <ios|android>`가 Flutter 앱에서 값을 만들고 이 앱을 덮어 설치해, 초안과 온보딩 입력이 그대로인지 봅니다. `tool/update/session.sh <ios|android>`는 staging에 로그인한 원래 앱에서 업데이트해, 로그인과 폐기하지 못한 세션, 새 설치를 봅니다. 둘 다 `E2E_DEVICE`로 다른 기기에서 돌립니다.
- **그림 등록:** `npm run screenshots:register -- .local/e2e/ios/screenshots`가 `docs/artifacts/`에 올립니다(`docs/workflow.md` §7).
- 날짜는 박지 않고 `support/dates.js`에서 받습니다. staging은 실제 오늘로 돕니다.
- staging 로그인은 Mac의 relay(`tool/e2e/staging/`)가 대신하고, 끝나면 테스트 계정을 지웁니다. 비밀은 relay만 들고 있습니다.
- 결과는 `.local/e2e/<기기>/`에 남고, 다시 돌리면 지워집니다. 종료 코드는 스크립트 머리말에 있습니다.

## 빌드

- `npx expo prebuild --clean` 뒤 `npm run ios`, `npm run android`(개발 빌드, dev client)로 설치하고, `npm start`로 Metro를 따로 띄웁니다. 코드만 고쳤으면 Metro만 있으면 됩니다. 포트는 다른 프로젝트의 8081과 겹치지 않게 47391입니다. 네이티브 설정은 `ios/`, `android/`가 아니라 `app.config.ts`와 `plugins/`에서 고칩니다.
- **fake 모드:** `npm run start:fake`(처음 시나리오는 `SCENARIO=<id>`, 생략하면 `new-user`)로 띄우면 server 없이 `fixtures/`로 답합니다. 시나리오는 Expo 개발 메뉴의 "시나리오 바꾸기"나 링크 `exp+myungli-diary://scenario/<id>`로 바꿉니다. 링크에 `?hold=GET:/v1/chart`처럼 붙이면 불러오는 중, 실패, 언어 같은 상태도 만듭니다(`src/dev/session-change.ts`). 코드는 `src/core/api/fake/`와 `src/dev/`이고, `src/dev/`는 `__DEV__` 안에서만 불러와 출시 번들에서 뺍니다. 설정을 바꾸면 Metro를 다시 띄웁니다.
- 환경 값: `FIREBASE_ENV`(staging, prod)를 주면 server 주소도 `config/env/`에서 그 환경으로 정해집니다. 주지 않으면 staging Firebase와 로컬 server이고, release(`BUILD_MODE=release`)는 꼭 주어야 합니다. server 주소만 바꿀 때는 `API_BASE_URL`입니다. App Check debug 토큰은 `npm start`(`BUILD_MODE=debug`)만 넣습니다. 네이티브 빌드에는 이 값을 주지 않습니다.
- `app.config.ts`는 읽을 때마다 저장소 밖 Firebase 파일을 요구합니다. 이 설정을 읽는 도구를 CI에 올리려면 파일을 넣을 방법을 먼저 정합니다(계획 5-9의 입력).
- iOS와 Android를 동시에 빌드하지 않습니다. `adb kill-server`를 하지 않습니다.
- 계약에서 만든 코드(`src/**/gen/`)는 손으로 고치지 않고 `npm run gen:api`, `gen:tokens`, `gen:ia`, `gen:messages`로 다시 만듭니다.
- 라이브러리를 더할 때는 Expo SDK가 정한 버전을 쓰고(`npx expo install`), `npm audit`이 0건인지 봅니다.

## 출시와 OTA

빌드 대장은 [`app/README.md`](../app/README.md)의 "스토어 빌드 대장" 하나입니다(계획 0-5). 스토어 트랙 업로드(내부 트랙 포함)와 prod OTA 게시는 실행 직전에 지휘를 거쳐 사용자 확인을 받습니다.

1. `app.config.ts`의 `BUILD_NUMBER`를 대장의 다음 번호로 올려 commit합니다. 네이티브 코드가 바뀐 출시는 `version`도 올립니다(OTA가 앱 버전으로 갈립니다).
2. `tool/build_release.sh <staging|prod> <android|ios>`: 빌드, 서명 확인, source map 보관. 한 번에 한 플랫폼만 돌립니다.
3. 기기에서 release 빌드를 한 번 실행합니다.
4. `tool/upload_crashlytics_symbols.sh <staging|prod> <android|ios>`: 다시 빌드하기 전에.
5. `tool/upload_play.sh .local/release/android.aab [트랙] [상태]`, `tool/upload_testflight.sh`. staging 빌드는 Play의 `internal` 트랙만 받습니다. TestFlight는 파일을 보낸 뒤 처리 단계에서 거부될 수 있으니, App Store Connect에서 처리가 끝났는지 보고 대장에 적습니다. 대장에 적습니다.

- **OTA:** `tool/ota.sh publish <staging|prod> "<설명>"`, `list`, `rollback`. 긴급 수정에만 씁니다. 앱을 켤 때 받아 두고 다음에 켤 때 바뀝니다. 마지막 스토어 빌드 뒤에 네이티브 입력이 바뀌었으면 게시하지 않습니다.
- **출시 guard**(`tool/common/release-guard.sh`)는 산출물 안의 server 주소와 OTA 채널로 환경을 가립니다. prod는 main의 승격 커밋(D141)이고 staging 표지가 없어야 합니다. 개발용 화면을 만들면 `tool/common/staging-markers.sh`에 표지를 더합니다.
- **호출 기록 풀기:** Crashlytics 보고의 `updateId`가 `embedded`이면 `버전+빌드`로, 아니면 그 id로 `tool/source-map.sh symbolicate`를 부릅니다.
- **Expo로 가는 값:** 업데이트 요청에 계정 id나 다른 값을 더 붙이지 않습니다(`setExtraParamAsync`를 쓰지 않음, M17).
