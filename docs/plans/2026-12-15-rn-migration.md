# 명리일기 앱 Flutter → React Native(Expo) 마이그레이션 계획

## 용어
| 용어 | 뜻 |
| --- | --- |
| 계획 결정 M# | 이 계획에서 사용자가 정한 것. 루트 결정 로그에는 D 번호 하나로 기록. app 결정은 "app A#"으로 씀 |
| Flutter 앱 | 지금 `app/`의 앱 |
| RN 앱 | 옮기는 동안 `app-rn/`에서 만드는 앱 |
| 동결 | Flutter 앱에 새 기능을 넣지 않고 긴급 수정만 받는 상태 |
| 출시 전환 | RN 앱을 스토어에 단계적으로 내보내는 6단계 |
| 되돌리기 기간 | RN 앱 첫 단계 출시부터 100% 출시 뒤 1주 안정까지 |
| 전환 완료 | 되돌리기 기간이 끝난 시점. 이때부터 Flutter를 끊고(강제 업데이트) 지움(7단계) |
| 공통 데이터 층 | 여러 화면이 함께 기대는 저장소, provider, 사전(4-0) |

## A. 정한 것 (계획 결정, 2026-12-15)
- M1. 앱을 Flutter에서 React Native + Expo 프레임워크로 옮긴다. 이유: OTA, 로컬 환경 통일, Flutter 전용 로컬 용량(약 14G).
- M2. 동결은 1단계 진행 판정 통과 뒤부터.
- M3. 사용자에게 보이는 모습과 동작은 1:1. 지금 앱에 없는 기능도 더하지 않는다. 보이는 변경은 전환 완료 뒤. 코드 내부 구조는 RN 방식으로 새로 짠다.
- M4. iOS 최소 16.4(지금 15.0), Android 7(같음). 옛 기기 면제 없음. 강제 업데이트 최소 버전은 필요할 때 그대로 올린다(D154 ② "받을 빌드 없이 막지 않음"을 이 경우에 한해 개정).
- M5. RN 앱은 `app-rn/`에서 만들고 전환 완료 때 PR 하나로 Flutter `app/`을 지우고 `app-rn/`을 `app/`으로. app 단위가 둘 다 맡고, RN 작업은 worktree `../myungli-diary-app-rn`.
- M6. 되돌리기 기간 동안 Flutter `app/`을 빌드할 수 있게 둔다. 기간이 끝나면 강제 업데이트(server `AppConfig.minimumVersion`)로 Flutter 앱을 끊는다.
- M7. D1은 개정 표시만, 상세는 새 결정에.
- M8. Expo 프레임워크(dev client, prebuild). EAS Build, Submit은 안 씀. 출시 빌드와 업로드는 지금 방식(로컬, `upload_play.sh`, `upload_testflight.sh`, 출시 guard)을 RN용으로 옮겨 유지(app A94, A103). OTA는 EAS Update 무료 플랜으로 시작.
- M9. 기술과 버전: 채택률이 높고 알려진 보안 위험이 없는 것. 이 기준으로 정해지는 것은 묻지 않는다.
- M10. 시험: 기존 시험 시나리오를 먼저 옮기고 구현. 실기기 E2E 환경은 나중에, 안 되면 로컬.
- M11. 동결 중 앱 화면에 보이는 계약 변경은 전환 완료 뒤로, 보이지 않는 API 추가만 RN이 따라잡음(운영 규칙).
- M12. 되돌리기를 하면 사용자가 다시 로그인하는 것을 받아들임(운영 규칙).

## 0. 결정과 기준
- 0-1 결정 기록(지휘 root PR, 1단계 전): 새 D 하나에 M1~M12, 0-2~0-7, 운영 규칙, "1단계 진행 판정 실패 시 중단". 개정 표시:
  - D1(앱 기술)
  - D154 ②(M4)
  - D155 ①⑤⑧: PR 관문에 Maestro 그림 비교를 더하고 GitHub 에뮬레이터, 시뮬레이터 실행을 다시 씀(1-11 결과로 확정). 실기기 E2E 환경은 나중, 안 되면 로컬.
  - D84 ②③: 조사 인자 누락을 TS 타입 오류로 잡음(3-3).
  - D99 ①: 실행, 빌드 명령 표현.
  0-3 기술 선택은 잠정으로 기록하고 1-13 통과 때 확정 행을 더함. app 결정 개정(app A93, A105, A80, A158 등)은 1단계 결과로 app이 기록. 로드맵에 마일스톤 추가, 이 계획을 `docs/plans/`에.
- 0-2 동등성 기준: (a) IA 화면 전체와 상태 (b) 옮긴 시험 시나리오 통과 (c) 기준 그림 비교(허용 오차는 1-11로 정함) (d) 기기 데이터 이어받기 (e) 접근성 의미 표시 (f) 시작 시간이 Flutter 앱(1-1에서 잰 값)보다 나쁘지 않음 (g) 로컬 데이터 보호 유지: iOS DB 백업 제외, Android `allowBackup=false`와 data extraction 규칙, 보안 저장소 this-device-only(지금 `first_unlock_this_device`) (h) Flutter 기본 딥링크를 끈 동작 유지(#1254) (i) staging 전용 경로와 fake 모드가 prod 바이너리와 prod OTA 번들에 없음(D101 ②).
- 0-3 기술 선택(잠정, M9): Expo SDK 58(RN 0.88), expo-router, TanStack Query 5, Zustand 5, react-intl, openapi-typescript + openapi-fetch(열린 enum 처리 필요, 3-3), expo-sqlite, expo-secure-store, phosphor-react-native(대안 Phosphor 웹 폰트), react-hook-form + zod(>=4.6.6), `@react-native-kakao/core`·`/user`, `@xmartlabs/react-native-line`, expo-apple-authentication, `@react-native-google-signin/google-signin`, expo-web-browser, react-native-google-mobile-ads, react-native-purchases, `@react-native-firebase/*`, expo-notifications(+ expo-intent-launcher), expo-device, expo-application, expo-sharing, expo-localization, jest-expo, Testing Library, Storybook RN 11(storybook >=11.0.5), Maestro. 아직 고르지 않은 것(1단계에서 M9로 고름): 애니메이션(reanimated), 제스처(gesture-handler), 바텀시트, 화면 밖 그리기(공유 카드 이미지), 오픈소스 라이선스 목록 생성.
- 0-4 시험 전략: 기능마다 Flutter 시험 시나리오를 먼저 옮긴 뒤 구현. 그림 비교 기준은 같은 시뮬레이터, 에뮬레이터에서 Maestro로 찍은 Flutter 앱 화면(렌더 환경을 같게). 컴포넌트는 Flutter Widgetbook 화면을 같은 방식으로 찍어 기준으로 씀. Flutter Linux 골든 75장과 `screens_test.dart` 렌더는 눈 대조용 보조. react-native-web 렌더는 배치 확인 보조. 업데이트 시험(Flutter 빌드 → 데이터 생성 → RN 빌드 덮어 설치)은 debug 서명을 맞춘 빌드끼리 CI와 로컬에서(3-1), 출시 서명 빌드끼리는 6-3 내부 트랙에서.
- 0-5 버전과 빌드 번호: RN 앱은 주 버전을 올려 시작(예: 2.0.0). 빌드 번호 N은 두 앱이 대장 하나(app A104 대장)를 함께 쓰고 계속 증가. 되돌리기 Flutter 빌드는 그때 RN 최신보다 큰 버전과 N으로 냄. 전환 완료 때 최소 버전은 "그 시점 RN 최신 출시 버전"으로 올림(되돌리기 Flutter 빌드보다 항상 큼).
- 0-6 OTA 운영(EAS Update): 채널은 환경마다(staging, prod). prod OTA는 main 승격 커밋에서만(D141), 출시 guard 적용. prod 번들에서 staging 전용 경로, fake 모드 fixture, 개발 메뉴를 빌드 단계에서 빼고 출시 guard가 확인(0-2 i, 1-9). runtime version은 네이티브가 바뀌면 바뀌는 정책(fingerprint 계열, 1-9에서 확정). OTA도 빌드 대장에 커밋과 함께 기록(app A104). 업데이트마다 Crashlytics에 source map 올림. 쓰는 범위는 긴급 수정.
- 0-7 동결 중 계약과 Issue 운영(아래 "운영 규칙").

## 1. 위험 검증 (spike)
버리는 spike 브랜치에서 한다. 저장소 구조와 기존 CI는 바꾸지 않고, GitHub Actions 실험(1-11)은 spike 브랜치 전용 workflow로만.
1. Flutter 앱 시작 시간을 기준 기기(iOS, Android 각 1대)에서 잰다(0-2 f).
2. iOS 링크 방식: 갈래 A(dynamic, RNFirebase 27, RevenueCat 11 CocoaPods 우선, 안 되면 12)와 갈래 B(CocoaPods static, RNFirebase 26, RevenueCat 11, LINE static)를 prebuild, pod install, release 빌드, 실행까지. GoogleUtilities 중복 확인.
3. Firebase 환경 고르기와 App Check: RNFirebase가 요구하는 네이티브 설정 파일을 staging, prod 두 프로젝트에서 빌드 환경 값으로 고르는 방법(config plugin). Crashlytics Gradle 플러그인과 google-services 사용 여부. App Check(Play Integrity, DeviceCheck, debug provider는 debug이고 staging일 때만, app A95). app A93, A105를 어떻게 개정할지 정함.
4. 기기 데이터 이어받기 모듈(Expo Modules API): 옮길 것은 drift 파일 `myungli_diary.sqlite`(iOS `Application Support/Database/`, Android `app_flutter/`, schemaVersion 4)와 보안 저장소의 `auth.refresh`, `auth.pendingRevoke`. 실행 순서는 재설치 판정(`app.installed`)보다 먼저(그러지 않으면 RN 첫 실행이 재설치로 보고 Keychain을 지움). 옮긴 DB 위치도 백업 제외, 옮긴 보안 값도 this-device-only. debug 서명을 맞춘 Flutter 빌드 → RN 빌드 덮어 설치로 시험.
5. 로그인 4종: 카카오(앱 전환, 취소, nonce idToken, server 교환), LINE, Apple, Google. 제공자 허가 취소(D82 ⑤: LINE, Google, 떼기와 계정 삭제 직전). Android Apple 로그인은 Auth Tab을 쓸 방법을 먼저 찾음(app A80, M3). 없으면 사용자에게 M3 예외로 여쭘.
6. 알림: expo-notifications와 RNFirebase messaging 함께 쓸 때 iOS 충돌, 권한 상태 읽기, Android 알림 설정 열기, iOS 어디까지 열리는지, 알림 채널 이름을 앱 언어로(W46).
7. 광고: UMP → ATT 순서(app A101), 배너, 보상형 SSV `userId`, staging 모의 광고와 보상 전달 경로(D101).
8. Crashlytics 심볼과 source map 업로드.
9. EAS Update: 흐름, runtime version 정책, 무료 플랜 한도 초과 때 동작, prod 번들에서 staging 코드와 fixture를 빼는 방법과 그 확인(0-2 i, app A158 근거 다시 봄).
10. 화면 기술: 한자 글꼴 섞어 그리기, 문장 끝 아이콘 줄바꿈, 스플래시와 열림 애니메이션(V151), 시트, 공유 카드 화면 밖 그리기, 아이콘 두 방식 비교. 0-3에서 미정인 라이브러리를 M9로 고름.
11. Maestro를 GitHub Actions의 에뮬레이터와 시뮬레이터에서 돌림: 스크린샷이 반복해서 같은지, 권한 창 문제(D155 ⑤) 재현 여부, Flutter 앱과 RN 앱 같은 화면 표본 비교로 허용 오차(0-2 c)를 정함. CI에서 안정적이지 않으면 그림 비교는 로컬 실행으로 하고 D155 ①⑤는 개정하지 않음.
12. server 확인: 되돌린 Flutter가 옛 refresh token을 보내 family가 폐기될 때 그 기기 알림 등록과 기기별 알림 설정이 어떻게 되는지(D157 ④, S8, S20). 설정이 사라지면 M12를 사용자에게 다시 여쭘. 이어받기 성공을 세는 방법(server 인증 기록에서 RN 버전 첫 갱신 성공과 새 로그인 비율 등, D64 범위 안)도 정함.
13. 진행 판정: 2~10, 12 중 하나라도 막히고 대안이 없으면 중단. 11은 막혀도 로컬 실행으로 대신. 통과하면 0-3 확정 행 기록, 동결 시작(M2).

## 2. 계약, 저장소, 다른 단위 정리
1단계 통과 뒤 시작. 단위마다 `kind:request` Issue.
- 2-1 지휘, 저장소(3단계보다 먼저):
  - ci-gate가 `app-rn/` 변경을 app 단위로 보고 `app-rn.yml`을 부르게(`ci-gate.yml` app job, `tools/drift/units.sh` 경로와 drift 경로, 이를 읽는 `tools/drift/test_units.sh`, `tools/audesq/consumers.sh`).
  - M11의 drift 운영: 보이지 않는 API 계약 drift는 `app-rn`만 받음. Flutter `app.yml`의 생성 코드 차이 검사(`gen_api.sh`, `gen_ia.dart`)는 긴급 PR에서 다시 생성해 커밋하는 것만 허용(하위 호환 추가라 화면 동작은 그대로).
  - `docs/workflow.md` §2 소유 경로 표와 worktree 표, 루트 CLAUDE.md "나는 어떤 세션인가", `app-rn/CLAUDE.md`(#1696의 로컬 확인 종료 코드, 로컬 시험 범위, 시간 초과 가리기 기준 포함).
  - `tools/docs-check/docs_check.py` 처음 읽는 문서 목록에 `app-rn/CLAUDE.md`(D160).
  - `tools/product-map/build_map_data.py` 경로 대응에 `app-rn/`.
  - 계약 목록의 app 소비 설명(전환 완료 전에는 app과 app-rn).
- 2-2 design(3-5보다 먼저): 컴포넌트 명세 "구현 힌트(Flutter)" 절(`feedback`, `frame`, `input`, `sentence`)과 `interaction.md`의 Flutter 구현 메모에 RN 대응 더함(Flutter 절은 전환 완료까지 남김). `elements.json` 아이콘 세트에 RN 패키지 필드 더함, design 검사 고침. `visual-identity.md` 스플래시 절과 아이콘 줄(236행), `tokens/README.md`(논리 픽셀, 곡선, 생성 대상 표현), design `CLAUDE.md`("구현(Flutter)")를 플랫폼 중립으로. 토큰 값은 그대로.
- 2-3 writing: ARB 형식과 생성 그대로. ui 슬롯 키 규칙 문구("Flutter gen-l10n getter 이름" → "앱 메시지 키", 패턴 유지), `check-arb` 근거 문구.
- 2-4 스토어 이미지: 지금 이미지는 M3로 전환 완료 뒤에도 유효. 생성과 업로드 방식 교체는 7-1(7-2보다 먼저). 그 전에 새로 만들어야 하면 Flutter 생성 명령.
- 2-5 server, core, web: 없음(1-12 확인은 질문 Issue로).

## 3. 기반 구축 (`app-rn/`)
- 3-1 Expo 프로젝트: SDK 58, TypeScript strict, `any` 금지. bundle id, package name 그대로(`app.myungli.diary`), 출시 서명 그대로. debug 서명 키를 Flutter와 같은 키로 맞춤(업데이트 시험용, 0-4). 버전과 N은 0-5. 환경 축은 D99. 백업 제외와 this-device-only config(0-2 g), 딥링크 기본 끔(0-2 h).
- 3-2 CI(`app-rn.yml`): Prettier, ESLint(지금 analyzer plugin 규칙을 ESLint 규칙으로), `tsc`, 생성 코드 차이, Jest(`contract` 시험 묶음과 D81 `own`, `drift`, `gate` 범위 나누기 포함), fixture 스키마 검증, E2E 커버리지 ratchet, ARB 검사(`mlw check-arb`), Android, iOS 빌드, 그림 비교 job(1-11 결과가 안정일 때만, 아니면 로컬).
- 3-3 생성기: OpenAPI → TS(열린 enum 처리, app A66 `mark_open_enums` 대응), 인증 필요 경로 표(`gen_api_routes` 대응), 토큰 → TS, IA → 화면 목록, ARB → 키마다 매개변수 타입이 있는 메시지 함수(조사 인자 누락이 타입 오류, D84 ③), 네이티브 문구(홈 화면 앱 이름, ATT 문구, app A101 `gen_native_strings`), 네이티브 설정(`auth.json`, 환경 파일, app A81, A97 `gen_native_config`), 앱 아이콘(`gen_app_icons`, design 로고 계약).
- 3-4 데이터 이어받기 모듈을 제품 품질로: 비파괴 복사(옛 파일, 옛 키를 지우지 않음). 재이전 규칙: Flutter DB가 RN 쪽보다 새로우면(되돌리기 뒤 다시 RN으로 올 때) 다시 옮김. refresh token은 운영 규칙의 되돌리기 항목(M12)대로.
- 3-5 디자인 시스템: 글꼴(고운돋움, Pretendard, 한자 글꼴), 토큰 테마, 컴포넌트 전부(배너 광고 자리 포함), Storybook, 컴포넌트 그림 비교, 접근성 의미 표시(2-2).
- 3-6 라우팅 기반: 탭 shell, 시트 registry, 진입 전 딥링크와 알림 목적지를 기억했다가 여는 동작(app A17 중 D157 ②로 대체되지 않은 부분), 탭 재선택, 아직 이식하지 않은 목적지는 placeholder 화면(Flutter `placeholder_screen.dart`와 같은 방식).
- 3-7 공통 기반: API 클라이언트(인증 갱신, 오류 처리, 오류 요약 D64), App Check, Crashlytics, 로컬 캐시(expo-sqlite, Query persister), 다국어와 `josaClass` TS 이식(writing `rules/josa.yaml` examples 대조, D84), 시간대, 네이티브 연결 세 가지(알림 설정, 스토어 열기, ATT 상태)와 TestFlight 판별(#1258).
- 3-8 푸시 기반: FCM 토큰과 기기 등록(D157 ③, 설치 id), 알림 채널 `morning`을 앱 언어 이름으로(W46), 알림을 눌러 이동(IA `system-push`), 포그라운드 수신, 로그아웃 때 기기 해제(`push.deviceId`).
- 3-9 시험 기반: Jest, Testing Library, fixture와 그 Python 생성기, `validate_fixtures.py`, `coverage_baseline.json`, `decision_targets.json`을 `app-rn/`으로 복사(경로 참조 금지, 7-2 뒤에도 동작), REST operation 개수 시험은 계약에서 읽어 셈(#1696 ②), Maestro와 fake server 모드, debug fake 모드 개발 메뉴(scenario picker), staging 시험 로그인(`e2e_staging` relay 대응), 시뮬레이터 스크립트, 업데이트 시험 틀, 스크린샷 artifacts 등록(`register_screenshots`, `docs/workflow.md` §7).

## 4. 기능 이식
4-0을 먼저 하고, 4-1부터는 화면 단위로 옮김. 기능마다: 시험 시나리오 이식 → 구현 → 그림 비교 → IA 동등성 표 갱신. 앞 화면이 기대는 목적지가 아직 없으면 placeholder(3-6). 화면 이름은 IA id로 씀.
- 4-0 공통 데이터 층: 지금 기능 사이 import가 서로 얽혀(onboarding과 profile, today와 diary, depth와 calendar 등) 화면 순서로는 풀리지 않으므로, profile, 사주 원국(chart), 계산 기준, calendar, diary와 그 통계, schedule, 용어 사전, 잠금 해제의 저장소와 provider를 화면보다 먼저 옮김.
- 4-1 시작 흐름: 스플래시와 launch, 실행 확인(D157), `force-update`와 권장 업데이트 대화창(D154, 스토어 열기와 TestFlight 판별), welcome, preview(첫 풀이, D50), 로그인 4종, 약관 동의와 legal 화면, 부를 말, 사주 입력과 birthplace(D29), `calc-basis`(로그인 전에도 열림, D71), 기기 준비(notify-ask, UMP, ATT), 데이터 이어받기 연결.
- 4-2 결제와 광고: RevenueCat, 광고 제거권 entitlement, ad-free 화면과 구매 내역, 배너 광고(탭 끝 배너), 보상형 광고와 SSV, staging 모의 광고와 보상 전달 경로(D101).
- 4-3 today와 깊이(explain-sheet, tag-sheet, evidence-sheet, 잠금 해제). 오늘 일정, 오늘 쓴 일기 표시는 4-0 데이터로.
- 4-4 일기와 일정(tag-diary 포함).
- 4-5 달력과 day-sheet.
- 4-6 나 탭: `my-saju`, `saju-chart`, 계정(합치기, 삭제와 허가 취소), 프로필, 설정(기기별 알림 D157 ⑥), 문의, 오픈소스 고지(라이선스 목록 생성 + 글꼴 OFL, GeoNames CC BY 고지).
- 4-7 공유(공유 카드, share-preview).

## 5. 동등성 검증
- 5-1 IA 화면별 동등성 표 전체(0-2 a~i).
- 5-2 그림 비교 전체, 차이는 눈으로 확인해 기록.
- 5-3 업데이트 시험: debug 서명을 맞춘 Flutter 빌드 → RN 빌드(CI와 실기기).
- 5-4 staging 실기기 점검: 로그인 4종과 허가 취소, 결제(D99 debug + staging), 광고, 알림, 공유, 백업 제외.
- 5-5 접근성(VoiceOver, TalkBack), 시작 시간(1-1 값과 비교).
- 5-6 이식 기간 Flutter 긴급 수정이 RN에 다 들어갔는지 대조.
- 5-7 iOS 16.4 미만 기기가 전환 완료 뒤 보게 될 Flutter `force-update` 화면(문구는 앱에 박힌 ARB)이 이 경우에도 맞는지 확인. 고칠 것이 있으면 마지막 Flutter 출시에 넣음.

## 6. 출시 전환
- 6-1 개인정보 처리방침과 스토어 개인정보 양식: 새 SDK(Expo, EAS Update)가 수집 항목을 바꾸는지 점검(지휘, ko, en, ja).
- 6-2 출시 빌드와 업로드: 로컬 방식(M8)을 RN용으로 옮긴 스크립트와 출시 guard(Hermes 번들 대상, D141)로.
- 6-3 내부 테스트 트랙, TestFlight. 스토어 출시 Flutter 빌드 위에 RN 출시 빌드를 덮는 업데이트 시험을 여기서.
- 6-4 단계적 출시(Play 단계 출시, App Store 단계별 출시).
- 6-5 지표: 비정상 종료율, 이어받기 성공(1-12에서 정한 방법), 알림 등록.
- 6-6 되돌리기(M6): 되돌리기 기간 안(단계 출시 중 포함) 문제가 생기면 Flutter 빌드를 0-5 규칙의 버전으로 냄. 다시 RN으로 올 때는 3-4 재이전 규칙, 로그인은 M12.
- 6-7 전환 완료: 100% 뒤 1주 안정 → `AppConfig.minimumVersion`을 RN 최신 출시 버전으로(0-5). iOS 16.4 미만 기기는 강제 업데이트 화면에 머묾(M4, 5-7).

## 7. 정리 (전환 완료 뒤)
- 7-1 스토어 이미지 생성과 업로드, 대역 도구(`upload_play_images.sh`, `upload_appstore_images.py`, `store_fixtures.*`, `store_user_data.json`)를 RN으로 옮기고 design `store.py`, `test_store.py` 연결과 스크린샷 글 상한 계약 검사를 RN 쪽으로(7-2보다 먼저, 같은 PR이어도 됨).
- 7-2 `app/`(Flutter) 삭제, `app-rn/` → `app/`(PR 하나), `app.yml` 정리, ci-gate와 `units.sh`, 2-1에서 고친 도구 경로 원복.
- 7-3 다음 RN 출시에서 옛 Flutter 데이터 파일과 옛 보안 저장소 항목 지우기.
- 7-4 문서와 결정: 계약 목록, workflow, app `CLAUDE.md`와 app 결정 로그, design 명세의 Flutter 절, `elements.json` `flutter` 필드, `elements.md`, `components/README.md`, `phosphor_names.txt` 출처, 제품 지도와 audesq 도구.
- 7-5 로컬: Flutter SDK, pub cache, Flutter 빌드 산출물 제거.
- 7-6 되돌리기 기간에 낸 Flutter 수정이 RN에 다 들어갔는지 대조.

## 운영 규칙 (전 단계)
- 긴급 수정: 동결 뒤 Flutter 긴급 수정은 이식이 끝난 기능이면 같은 PR이나 바로 다음 RN PR에 반영.
- 보이는 변경 요청(M3)은 받되 "전환 완료 뒤" 묶음에 쌓음.
- 동결 중 app이 받는 계약(M11): 앱 화면에 보이는 계약 변경(ARB 문구, 컴포넌트, 토큰, IA)은 전환 완료 뒤로 미룬다. 긴급한 것만 예외로 Flutter와 RN 둘 다 반영. 보이지 않는 변경(server API 하위 호환 추가 등)은 계속하고 RN만 따라잡는다. Flutter 쪽은 생성 코드만 다시 만들고 기능은 따라잡지 않는다(2-1). 마이그레이션 기간 design, writing의 앱 화면 작업은 사실상 멈춤.
- 되돌리기와 로그인(M12): RN이 옮긴 refresh token을 한 번 쓰면 Flutter 쪽 옛 토큰은 재사용으로 판정돼(server refresh 회전) 되돌린 Flutter 빌드는 다시 로그인해야 한다. 이를 받아들이고, Flutter 쪽 저장 위치에 새 토큰을 같이 적는 일은 하지 않는다. 일기와 사주 같은 server 기록은 그대로. 기기 알림 등록에 미치는 영향은 1-12에서 확인.
- 열린 Issue:
  - #1651(Test Lab 이행)과 딸린 #1656(server bootstrap에 Test Lab API 추가)은 D155 개정 기록 때 닫음.
  - #1696(AQ4 교훈)은 ①③④를 `app-rn/CLAUDE.md`(2-1)에, ②를 3-9에 넣고 그 PR에서 닫음.
  - #1751(app CLAUDE.md 줄이기)은 Flutter 쪽은 그대로 진행(작음).
  - app 다음 할 일의 Flutter 3.50 올리기(app A144)는 취소.
