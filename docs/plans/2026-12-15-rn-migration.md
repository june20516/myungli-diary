# 명리일기 앱 Flutter → React Native(Expo) 마이그레이션 계획

## 진행 상태
| 단계 | 상태 |
| --- | --- |
| 0-1 결정 기록 | 끝남(D161, #1755, 2026-12-15) |
| 1 위험 검증 | 통과(2026-12-16, 1-13 사용자 판정, #1756, #1757). 결과는 "1단계 결과" |
| 동결(M2) | 시작(2026-12-16) |
| 2-1 지휘 | 끝남(2026-12-16, CI 단위 `app-rn`, 자리 workflow, 동결 중 app 계약에서 openapi 뺌) |
| 2-2, 2-3 | 끝남(2026-12-22~23, #1766, #1767, #1799) |
| 3, 4 | 끝남(2026-12-24, AUDESQ AQ7, #1770) |
| 5-1, 5-2, 5-3 | 시뮬레이터와 에뮬레이터 몫 끝남(2026-12-24, #1859). 결과는 `app-rn/docs/parity.md` |
| 5-9 | 끝남(2026-12-25, #1860, #1862) |
| 다음 | 6-4 심사 결과 기다림(빌드 22, 2026-12-29 두 스토어 제출) → 6-5 |

## 용어
| 용어 | 뜻 |
| --- | --- |
| 계획 결정 M# | 이 계획에서 사용자가 정한 것. 루트 결정 로그에는 D161 하나로 기록. app 결정은 "app A#"으로 씀 |
| Flutter 앱 | 지금 `app/`의 앱 |
| RN 앱 | 옮기는 동안 `app-rn/`에서 만드는 앱 |
| 동결 | Flutter 앱에 새 기능을 넣지 않고 긴급 수정만 받는 상태 |
| 출시 전환 | RN 앱을 스토어에 단계적으로 내보내는 6단계 |
| 되돌리기 기간 | RN 앱 첫 단계 출시부터 100% 출시 뒤 1주 안정까지 |
| 전환 완료 | 되돌리기 기간이 끝난 시점. 이때부터 Flutter를 끊고(강제 업데이트) 지움(7단계) |
| 공통 데이터 층 | 여러 화면이 함께 기대는 저장소, provider, 사전(4-0) |
| 세부 단계 | 중간 단계(예: 3-4) 아래 번호(예: 3-4-2) |
| 1단계 결과 칸 | spike 결과로만 정해지는 칸. 어느 1단계 항목이 정하는지 적고, 진행 판정 때 이 문서에 채움 |

중간 단계마다 **담당**과 **완료**를 적는다. 따로 적지 않은 세부 단계의 담당은 그 중간 단계의 담당이다.

## A. 정한 것 (계획 결정, 2026-12-15)
- M1. 앱을 Flutter에서 React Native + Expo 프레임워크로 옮긴다. 이유: OTA, 로컬 환경 통일, Flutter 전용 로컬 용량(약 14G).
- M2. 동결은 1단계 진행 판정 통과 뒤부터.
- M3. 사용자에게 보이는 모습과 동작은 1:1. 지금 앱에 없는 기능도 더하지 않는다. 보이는 변경은 전환 완료 뒤. 예외: 화면 전환 움직임(원래 앱은 결함으로 움직임이 없었고 RN은 V67대로 움직임, AQ7-R7). 코드 내부 구조는 RN 방식으로 새로 짠다.
- M4. iOS 최소 16.4(지금 15.0), Android 7(같음). 옛 기기 면제 없음. 강제 업데이트 최소 버전은 필요할 때 그대로 올린다(D154 ② 개정).
- M5. RN 앱은 `app-rn/`에서 만들고 전환 완료 뒤 PR 하나로 Flutter `app/`을 지우고 `app-rn/`을 `app/`으로(7-2-2). app 단위가 둘 다 맡고, RN 작업은 worktree `../myungli-diary-app-rn`.
- M6. 되돌리기 기간 동안 Flutter `app/`을 빌드할 수 있게 둔다. 기간이 끝나면 강제 업데이트(server `AppConfig.minimumVersion`)로 Flutter 앱을 끊는다.
- M7. D1은 개정 표시만, 상세는 새 결정에.
- M8. Expo 프레임워크(dev client, prebuild). EAS Build, Submit은 안 씀. 출시 빌드와 업로드는 지금 방식(로컬 스크립트, 출시 guard)을 RN용으로 옮겨 유지(app A94, A103). OTA는 EAS Update 무료 플랜으로 시작.
- M9. 기술과 버전: 채택률이 높고 알려진 보안 위험이 없는 것. 이 기준으로 정해지는 것은 묻지 않는다.
- M10. 시험: 기존 시험 시나리오를 먼저 옮기고 구현. 실기기 E2E 환경은 나중에, 안 되면 로컬.
- M11. 동결 중 앱 화면에 보이는 계약 변경은 전환 완료 뒤로(긴급만 예외로 Flutter와 RN 둘 다), 보이지 않는 API 추가만 RN이 따라잡음.
- M12. 되돌리기를 하면 사용자가 다시 로그인하는 것을 받아들임.
- M13. 데이터 이어받기 모듈은 강제 업데이트일부터 1개월 남긴 뒤 지움. 그 뒤 늦게 올라오는 사용자의 재로그인과 기기 데이터 손실을 받아들임.
- M14(2026-12-22). 로컬 먼저, CI는 나중. 전환 작업 중 PR CI는 최소 검사(3-2)만 돌리고, 시험은 "시험 실행 규칙"대로 로컬에서 판정한다. 로컬 동등성 기준을 충족한 뒤 CI를 능률적으로 구성한다(5-9). 이유: CI 기계가 로컬보다 훨씬 느려 로컬에서 통과한 시험이 CI에서 실패해 진척이 막히고, 규모와 무관한 전체 시험 반복으로 작업이 늘어진다.
- M15(2026-12-22). 그림 차이는 글꼴 렌더링과 OS 기본 요소 차이만 허용한다. 배치, 색, 크기, 문구 차이는 모두 고친다.
- M16(2026-12-29). 실기기 확인은 debug 빌드로 따로 하지 않고 6-3 내부 트랙에서 출시 빌드로 한 번에 한다(5-3 실기기, 5-4, 5-5). 6-1과 6-2를 먼저 하고, 5-8 판정은 6-3 뒤, 6-4 앞에 둔다. 6-3의 확인은 건너뛰지 않는다(→ 2026-12-29 바뀜: 확인 없이 사용자 결정으로 통과. 확인한 것은 iPhone에서 스토어 1.0.1 위에 빌드 22를 덮어 설치해 로그인이 유지된 것, Android에서 1.0.1을 2.0.0으로 업데이트해 정상인 것 둘). 이유: 스토어 앱 위에는 스토어 서명 빌드만 덮어 설치할 수 있어(Android), 사용자가 겪는 업데이트를 그대로 시험하는 자리가 내부 트랙이다.
- M17(2026-12-29). OTA(EAS Update)를 넣고, 처리방침의 위탁(6항)과 국외 이전(7항)에 Expo(650 Industries, Inc.)를 더한다. 개정은 6-4 전에 시행한다.
- M18(2026-12-29). Flutter 앱은 다시 출시하지 않는다. iOS 16.4 미만 기기의 다운로드가 없음을 스토어 지표로 확인했다. 6-7에서 최소 버전을 올리기 전에 iOS 버전 분포를 다시 본다.

## 0. 결정과 기준
- 0-1 결정 기록: 끝남(D161, #1755). 1-13 판정은 D161 ⑪.
- 0-2 동등성 기준: (a) IA 화면 전체와 상태 (b) 옮긴 시험 시나리오 통과 (c) 기준 그림 비교(허용하는 차이는 M15, 수치는 3-5-5) (d) 기기 데이터 이어받기 (e) 접근성 의미 표시 (f) 시작 시간이 Flutter 앱(1-1에서 잰 값)보다 나쁘지 않음 (g) 로컬 데이터 보호 유지: iOS DB 백업 제외, Android `allowBackup=false`와 data extraction 규칙, 보안 저장소 this-device-only(지금 `first_unlock_this_device`, RN에서도 같은 등급을 명시) (h) Flutter 기본 딥링크를 끈 동작 유지(#1254) (i) staging 전용 경로와 fake 모드가 prod 바이너리와 prod OTA 번들에 없음(D101 ②) (j) 4-8에서 E2E 커버리지가 Flutter 기준선(`coverage_baseline.json`: 경로, 상태, 결정 수) 이상. 진행 중에는 RN 자체 기준선(3-9-4).
- 0-3 기술 선택(확정 2026-12-16, 1-13, M9. 버전과 근거는 "1단계 결과"): Expo SDK 58(RN 0.88), expo-router, TanStack Query 5, Zustand 5, 문구는 ARB를 빌드 때 TypeScript 함수로 만듦(react-intl은 뺌, AQ7-R4), openapi-typescript + openapi-fetch, expo-sqlite, expo-secure-store, phosphor-react-native(대안 Phosphor 웹 폰트), react-hook-form + zod(>=4.6.6), `@react-native-kakao/core`·`/user`, LINE 로컬 모듈(LINE 공식 SDK 직접), expo-apple-authentication, Google 로컬 모듈 `google-id`(Credential Manager, GoogleSignIn), Android Apple 로컬 모듈 `auth-tab`, expo-web-browser, react-native-google-mobile-ads, expo-tracking-transparency, react-native-purchases(11.1.1 고정), `@react-native-firebase/*`, expo-notifications(+ expo-intent-launcher), expo-device, expo-application, expo-sharing, expo-localization, jest-expo, Testing Library, Storybook RN 11(storybook >=11.0.5), Maestro, expo-build-properties. 1-10 결과: 애니메이션, 제스처, 바텀시트, 화면 밖 그리기, 라이선스 목록 생성은 "1단계 결과" 표.
- 0-4 시험 전략: 기능마다 Flutter 시험 시나리오를 먼저 옮긴 뒤 구현(배정은 "시험 배정 규칙"). 그림 비교 기준은 같은 시뮬레이터, 에뮬레이터에서 Maestro로 찍은 Flutter 앱 화면. 컴포넌트는 Flutter Widgetbook 화면을 같은 방식으로 찍어 기준으로 씀. Flutter Linux 골든과 `screens_test.dart` 렌더는 눈 대조 보조. 업데이트 시험은 debug 서명을 맞춘 빌드끼리(3-1-3 서명, 3-9-6 틀), 출시 서명 빌드끼리는 6-3에서.
- 0-5 버전과 빌드 번호: RN 앱은 주 버전을 올려 시작(2.0.0). 빌드 번호 N은 두 앱이 대장 하나(app A104, `app/README.md`)를 함께 쓰고 계속 증가. 되돌리기 Flutter 빌드는 그때 RN 최신보다 큰 버전과 N으로 냄. 전환 완료 때 최소 버전은 그 시점 RN 최신 출시 버전.
- 0-6 OTA 운영: 채널은 staging, prod. prod OTA는 main 승격 커밋에서만(D141), 출시 guard 적용. prod 번들에서 staging 전용 경로, fake fixture, 개발 메뉴를 빼고 guard가 확인. runtime version 정책은 `appVersion`(1-9). OTA도 빌드 대장에 기록. 업데이트마다 source map 보관(1-8). 쓰는 범위는 긴급 수정.
- 0-7 동결 중 운영(아래 "운영 규칙").

## 1. 위험 검증 (spike, #1756)
담당: app(1-1~1-11), 지휘와 server(1-12), 지휘와 사용자(1-13).
버리는 spike 브랜치에서 한다. 저장소 구조와 기존 CI는 바꾸지 않고, GitHub Actions 실험은 spike 브랜치 전용 workflow로만. spike 앱은 실제 package id와 debug 서명으로 로컬 기기에만 설치(데이터 이어받기 시험에 같은 id가 필요).
- 1-1~1-11: #1756 본문과 같음(시작 시간, iOS 링크, Firebase와 App Check, 이어받기, 로그인 4종, 알림, 광고, Crashlytics, EAS Update, 화면 기술, Maestro).
- 1-12 server 확인(#1757): 되돌리기 때 기기 알림, 이어받기 집계 방법.
- 1-13 진행 판정. 기준: 1-2~1-10, 1-12 중 하나라도 막히고 대안이 없으면 중단. 1-11은 막혀도 로컬 실행으로 대신.
  - 1-13-1 app이 #1756에 항목별 표(통과, 대안으로 통과, 막힘, 근거, 고른 라이브러리와 버전)를 보고.
  - 1-13-2 지휘가 표를 계획과 대조해 1단계 결과 칸을 채우고, 막힌 항목과 M3 예외 후보(Auth Tab 등)를 사용자에게 하나씩 여쭘.
  - 1-13-3 사용자 판정 → 지휘 root PR: D161 확정 행, 이 문서의 결과 칸, 로드맵 RN1 상태. 중단이면 D161에 중단 행, `app/` 계속.
  - 1-13-4 통과면 같은 PR에서 동결 시작 기록(M2). app 착수 안내(현재 상태, 다음 할 일 초안)를 Issue로.
  - 완료: 1-13-3 PR 병합.

### 1단계 결과 (2026-12-16 판정: 통과)
환경: Expo SDK 58.1.3(RN 0.88.2), Android API 34, 36 에뮬레이터, iPhone 17 Pro 시뮬레이터(iOS 26.5), staging release. 근거 원문은 #1756 보고 코멘트와 기록 원문 코멘트.

| 항목 | 판정 | 결과 칸 (이 문서의 해당 단계가 따름) |
| --- | --- | --- |
| 1-1 시작 시간 | 뒤로 | 기준값은 5-5 전에 같은 실기기(iPhone, Android 각 1대)로 잼. 동결 뒤 Flutter 앱은 바뀌지 않으므로 늦게 재도 같음 |
| 1-2 iOS 링크 | 통과 | 갈래 A: RNFirebase SPM(`useFrameworks: dynamic`)과 CocoaPods 혼용. 갈래 B는 버림(CocoaPods trunk 읽기 전용, 2026-12-02부터 새 버전을 못 받음). 3-1-4 |
| 1-3 Firebase, App Check | 통과 | prebuild가 `FIREBASE_ENV`로 저장소 밖 환경 설정 파일을 골라 넣음(app A93 개정). App Check는 debug이고 staging이며 debug 토큰이 있을 때만 debug provider, 그 밖은 Play Integrity, DeviceCheck. prod release 번들에 debug 토큰 없음. 3-1-4, 3-7-3 |
| 1-4 이어받기 | 통과 | 로컬 모듈(Expo Modules API). iOS는 Flutter와 같은 팀 `appleTeamId`로 서명해야 Keychain을 읽음(3-1-2 필수). Android는 Flutter debug 키를 같이 씀(3-1-3). 3-4 |
| 1-5 로그인 4종 | 대안으로 통과 | Google: 로컬 모듈 `google-id`(무료 google-signin은 nonce를 못 넘김). LINE: 로컬 모듈(아래 "3-1에 넣을 것"). 카카오 3.2.0. Apple: iOS expo-apple-authentication, Android 로컬 모듈 `auth-tab`(Auth Tab, Chrome 137 미만은 Custom Tab과 App Link 복귀). M3 예외 없음. 실계정 성공, server nonce 검사, 허가 취소, Auth Tab 실경로(Chrome 137 이상)는 5-4(AQ7-R6) |
| 1-6 알림 | 통과 | expo-notifications(권한, 채널, 표시) + RNFirebase messaging(FCM 토큰, 수신), expo-localization(알림 설정은 `Linking.sendIntent`로 열어 expo-intent-launcher는 뺌, 3-7-6). iOS 원격 수신은 3-8 완료 조건의 실기기 확인 |
| 1-7 광고 | 통과 | react-native-google-mobile-ads 17.6.0, expo-tracking-transparency. UMP → ATT → 배너, 보상형. staging 보상 경로(D101 ④)는 4-2 |
| 1-8 Crashlytics | 대안으로 통과 | 네이티브 심볼은 지금 방식(app A105). JS는 출시 빌드와 OTA마다 source map을 보관하고 `metro-symbolicate`로 풂(A105 개정). Crashlytics source map 업로드는 웹 앱 전용 Preview라 쓰지 않음. 3-7-3, 6-2 |
| 1-9 EAS Update | 일부 뒤로 | runtime version 정책 `appVersion`. prod 번들에서 staging 코드와 fixture가 빠짐(app A158 개정 근거, 0-2 i). 실제 게시, 받기, 되돌리기는 Expo 계정(E30, #1759) 뒤 6-2 |
| 1-10 화면 기술 | 통과 | reanimated 4.7.1 + worklets 0.13.0, gesture-handler 3.3, 시트는 gesture-handler와 reanimated로 직접 만듦(@gorhom/bottom-sheet는 뺌, AQ7-A13), react-native-view-shot 6.4.1(결과 크기를 `sizeUnit`으로 픽셀에 맞춤, AQ7-A28), react-native-svg 15.16.0, phosphor-react-native 3.0.6, expo-font, license-checker-rseidelsohn 5.0.1. 한자 보조 글꼴은 구간 감싸기(구간 목록은 빌드 때 cmap에서), 어절 줄바꿈과 문장 끝 아이콘은 WORD JOINER. 3-5-1, 4-7 |
| 1-11 Maestro CI | 통과 | Maestro 2.14.0. GitHub Actions Android 에뮬레이터, iOS 시뮬레이터에서 12/12, 실행 사이 그림 차이 0(상태 줄 제외), CI 에뮬레이터 알림 권한 창도 누름. 그림 비교를 CI에 둘지는 5-9에서 정함(M14). Flutter 기준 그림과의 허용 오차 수치는 3-5-5(M15) |
| 1-12 server | 통과 | 되돌리기 때 기기는 꺼짐 표시만 되고 알림 설정은 남아, 같은 계정과 같은 설치 id로 다시 로그인하면 되살아남(30일 안). M12 그대로. 이어받기 집계는 계약 변경 없이: RN은 이어받기 실패를 오류 요약(D64)으로 남기고, server는 새 로그인과 refresh 재사용 판정 건수를 출시 전후로 비교(6-5) |

3-1에 넣을 것(app 결정으로 기록):
- `react-native-purchases` 11.1.1 고정(12.x는 CocoaPods에 없음. RevenueCat이 SPM으로 옮기면 올림).
- Google, LINE은 로컬 모듈. LINE은 `@xmartlabs/react-native-line`을 쓰지 않음: 7개월째 새 버전이 없고 PR이 2~3달 리뷰 없이 쌓이며, RN 0.87 이상 컴파일 오류, SDK 58 config plugin 실패, nonce 미지원을 모두 우리가 메워야 함. 로컬 모듈이 지나치게 무거우면 app이 근거와 함께 다시 올림.
- 카카오 Maven 저장소(`expo-build-properties`), 카카오와 LINE URL 처리는 우리 config plugin 한 곳으로.
- iOS `appleTeamId`, Android 공용 debug 키 plugin, versionCode는 Flutter보다 크게(0-5).
- `androidx.work:work-runtime` 2.12.0 직접 의존(play-services-ads가 끌어오는 2.7.0은 R8 release에서 시작 즉시 crash).
- `overrides`: `@grpc/grpc-js`, `@expo/fingerprint` 아래 `minimatch`, `css-what`(`npm audit --omit=dev` 0건 유지).
- iOS 프로젝트 이름을 명리일기로(로그인 확인 창이 `CFBundleName`을 보여 줌).
- prod 번들 guard: prod export에 staging 표지 문자열이 없음을 검사(0-2 i, 6-2).

## 2. 계약, 저장소, 다른 단위 정리
1-13 통과 뒤 시작. 2-1은 3-1보다, 2-2는 3-5보다 먼저 병합.
- 2-1 지휘 root PR(하나). 담당: 지휘.
  - 2-1-1 자리 workflow `.github/workflows/app-rn.yml`: `mode` 입력(D81)을 받고, `app-rn/package.json`이 없으면 통과하는 job 하나. 지휘가 만들고 7-2-3에서 지움(소유 표 예외, 2-1-4). 3-2에서 app이 내용을 채운 뒤에는 app 소유.
  - 2-1-2 CI 단위 `app-rn`을 따로 둠(사람 쪽 단위는 app 하나, Issue 라벨은 `to:app`): `tools/drift/units.sh`에 `app-rn`(own `^app-rn/|^\.github/workflows/app-rn\.yml$`, contract는 지금 app과 같음), `unit_own app`은 그대로 `^app/`. `ci-gate.yml` changes job의 단위 목록, 모드 판정, `app-rn` job(`app-rn.yml` 호출), 판정 세 곳(docs 뒤 판정, `drift-report`, `drift-close`)의 needs와 env에 `app-rn`. `tools/drift/drift.sh` `UNITS`에 `app-rn`(라벨은 `to:app`). 한쪽만 바뀌면 그쪽만 돎(D81 ①).
  - 2-1-3 동결 중 Flutter `app`의 계약 감시(M11): `unit_contract app`에서 `server/api/openapi.yaml`을 뺌(보이지 않는 API 변경은 `app-rn`만 drift를 받음). 보이는 계약(IA, 토큰, 컴포넌트, ARB)은 그대로 둬 긴급 예외 때 Flutter drift가 열림. Flutter 긴급 PR에서 own 생성 코드 차이 검사가 openapi 때문에 실패하면 그 PR에서 다시 생성해 커밋. 7-2-3에서 원복.
  - 2-1-8 시험: `tools/drift/test_units.sh`, `tools/drift/test_drift.py`, `tools/audesq/test_consumers.sh`에 `app-rn` 사례, `tools/audesq/consumers.sh` 확인.
  - 2-1-4 `docs/workflow.md`: §2 소유 경로 표(app: `app/`, `app-rn/`, `.github/workflows/app-rn.yml`, 자리 workflow 예외 한 줄. CI 단위 `app-rn`은 app 단위의 일부)와 worktree 표(`../myungli-diary-app-rn`), §6.1에 동결 중 drift 운영(M11) 한 줄, §7 산출물 위치 표에 `app-rn/docs/artifacts/`.
  - 2-1-5 루트 `CLAUDE.md` "나는 어떤 세션인가"의 `app/` 줄에 `app-rn/`을 같은 줄로 더함(84%라 새 줄을 늘리지 않음).
  - 2-1-6 `tools/product-map/build_map_data.py` 경로 대응에 `app-rn/`. E2E 커버리지는 출시된 앱 기준이라 7-2-2까지 Flutter 파일을 그대로 읽음.
  - 2-1-7 `docs/contracts/README.md` app 소비 칸에 "app(`app/`, `app-rn/`)".
  - 완료: `app-rn/` 아래 `.md`가 아닌 파일만 바꾼 시험 커밋에서 ci-gate가 `app-rn` job만 돌리고 통과. openapi만 바꾼 시험 커밋에서 Flutter `app` job이 돌지 않음.
- 2-2 design(`kind:request`, 한 PR). 담당: design.
  - 2-2-1 `components/{feedback,frame,input,sentence}.md` "구현 힌트(Flutter)" 옆에 "구현 힌트(RN)". `interaction.md` Flutter 구현 메모에 RN 대응.
  - 2-2-2 `elements.json` 아이콘 세트에 RN 패키지 필드(`phosphor-react-native` 이름), `test_components.py`가 새 필드도 검사.
  - 2-2-3 `visual-identity.md` 스플래시 절과 236행, `tokens/README.md` 43, 45, 55행, design `CLAUDE.md` 6행을 플랫폼 중립 표현으로.
  - 완료: design 검사 통과, 토큰 값 변경 없음.
- 2-3 writing. 담당: writing.
  - 2-3-1 (`kind:request`, 2-1과 같은 때) `tools/src/mlw/loader.py` 962행 ARB 키 규칙 문구("Flutter gen-l10n getter 이름")를 "앱 메시지 키"로(패턴 그대로). 완료: writing 검사 통과, ARB 생성물 차이 없음.
  - 2-3-2 (`kind:request`, 3-3-5 병합 뒤 지휘가 냄, drift가 자동으로 열리지 않는 경로) `guide/honorific-josa.md` 116~122행(Dart 판정표, Dart 호출 예, positional 인자)에 RN 생성 함수 설명을 더함. 완료: 그 PR 병합.
- 2-4 스토어 이미지: 7-1까지 지금 방식. 할 일 없음.
- 2-5 server: #1757 답만(완료: 답을 받아 1-13-2에 반영). 부하 시험 `server/load/lib/flows.js`의 app 경로 주석은 7-4.

## 3. 기반 구축 (`app-rn/`)
담당: app. PR 순서: 3-0 → 3-1(최소 CI 포함) → 지휘 3-1-6 → 3-3 → 3-7(3-7-2, 3-7-4 먼저) → 3-4 → 3-9-2, 3-9-3 → 3-5 → 3-6 → 3-8 → 3-9 나머지. 각 PR은 자기가 만든 대상의 검사 명령을 `app-rn/`에 두고 로컬에서 돌림. `app-rn.yml`에는 3-2의 최소 검사만 둠(M14). 아직 구현이 없는 대상의 옮긴 시험은 pending 목록(3-1-5)에 넣고, 목록에서 빼는 PR이 구현 PR. 리뷰 가능한 크기로 나눔(D156 ②).
- 3-0 Flutter 기준 수집(동결된 앱이라 한 번이면 됨):
  - 3-0-1 기준 그림 수집 스크립트(`app-rn/tool/`): fake 모드의 Flutter 앱(IA 화면과 상태)과 Widgetbook을 Maestro로 iOS 시뮬레이터, Android 에뮬레이터에서 찍음. 기기 조합을 기록.
  - 3-0-2 Flutter debug 설치 파일(APK, 시뮬레이터용 `.app`)을 보관(3-9-6 업데이트 시험과 동작 대조용).
  - 그림과 설치 파일은 다시 만들 수 있는 산출물이라 `app-rn/.local/`에 두고 커밋하지 않음. 두 앱은 package id가 같아 한 기기에 함께 설치할 수 없으므로 기기를 따로 씀.
  - 완료: 두 플랫폼의 기준 그림 목록이 IA 화면과 Widgetbook 화면을 모두 덮음(찍을 수 없는 것은 이유를 적음).
- 3-1 Expo 프로젝트와 시험 골격:
  - 3-1-1 SDK 58 프로젝트, TypeScript strict, `any` 금지 ESLint 규칙, 폴더 구조(`src/app` 라우트, `src/core`, `src/design`, `src/features`).
  - 3-1-2 `app.config.ts`: bundle id, package name `app.myungli.diary`, iOS `appleTeamId`(Flutter와 같은 팀, 1-4), iOS 배포 대상 16.4와 Android minSdk 24(M4), 버전 2.0.0, N은 대장에서(0-5), 환경 축 D99(빌드 모드, `API_BASE_URL`, `FIREBASE_ENV`)를 빌드 환경 값으로.
  - 3-1-3 config plugin: iOS DB 폴더 백업 제외, Android `allowBackup=false`와 data extraction 규칙, 평문 http 금지 네트워크 설정(`android_network_config` 시험 대응), 딥링크 기본 끔(#1254 동작과 같게), debug 서명 키를 Flutter와 같은 키로.
  - 3-1-4 iOS 링크 방식(갈래 A)과 Firebase 설정 방식(prebuild가 환경 파일을 고름), "1단계 결과"의 "3-1에 넣을 것".
  - 3-1-5 Jest(jest-expo), Testing Library, 시험용 가짜(platform fakes 대응) 골격. pending 목록(Flutter `ia_pending.dart`, `component_pending.dart` 방식): 옮겼지만 구현 전인 시험은 목록에 올려 건너뛰고, 목록에 있는데 통과하는 시험은 실패(목록에서 빼라는 신호). `app-rn/.gitignore`(`ios/`, `android/`는 CNG로 만들어 커밋하지 않음, `node_modules/`, Expo 캐시).
  - 3-1-6 `app-rn/CLAUDE.md`: 범위, 검사 명령, #1696 ①③④(파이프 종료 코드, 로컬 시험 범위, 시간 초과 가리기). 병합 뒤 지휘가 `tools/docs-check/docs_check.py` 처음 읽는 문서 목록에 더하는 root PR(상한은 app과 같게, D160).
  - 3-1-7 최소 CI: 3-2를 이 PR에 포함.
  - 완료: iOS 시뮬레이터, Android 에뮬레이터에서 빈 화면이 뜸. Flutter debug 빌드 위에 덮어 설치됨. ci-gate `app-rn` job이 실제 검사를 돌려 통과(자리 workflow의 통과 조건은 이 PR부터 쓰이지 않음).
- 3-2 최소 CI `app-rn.yml`(3-1 PR에 포함, M14):
  - 3-2-1 돌리는 것: Prettier, ESLint, `tsc`, 생성 코드 차이(3-3부터). ESLint 규칙은 지금 `very_good_analysis`에 대응하는 typescript-eslint 규칙 표를 `app-rn/docs/`에 둠. `riverpod_lint`는 대응 없음.
  - 3-2-2 돌리지 않는 것: Jest, Android와 iOS 빌드, Storybook 빌드, Maestro, 그림 비교, 커버리지. 로컬에서 "시험 실행 규칙"대로 돌리고, CI에는 5-9에서 더함.
  - 완료: 일부러 깨뜨린 포맷, 타입 커밋에서 각 검사가 실패하고, 고친 커밋에서 ci-gate 통과.
- 3-3 생성기(`app-rn/tool/`):
  - 3-3-1 OpenAPI → TS 타입과 클라이언트, 열린 enum(알 수 없는 값을 받는 union, app A66 대응), 인증 필요 경로 표(`gen_api_routes` 대응).
  - 3-3-2 토큰 → TS 테마(`gen_tokens` 대응). 3-5보다 먼저 병합.
  - 3-3-3 IA → 화면 id 목록과 경로(`gen_ia` 대응).
  - 3-3-4 네이티브 문구(앱 이름, ATT 문구 등 세 언어, `gen_native_strings` 대응)와 네이티브 설정(`auth.json`, 환경 파일, `gen_native_config` 대응), 앱 아이콘(`gen_app_icons` 대응): config plugin 입력으로.
  - 3-3-5 ARB → 키마다 매개변수 타입이 있는 메시지 함수. plural 그대로, `@` 메타 키 제외, 조사 인자 누락은 타입 오류(D84 ③).
  - 3-3-6 CI에 생성 코드 차이를 더함(3-2-1). ARB 검사(`mlw check-arb`)와 계약 시험(3-9-5 전까지는 생성기 시험만)은 로컬 검사 명령으로 둠.
  - 완료: 생성기마다 Flutter 생성물과 같은 키, 같은 값 집합인지 일회성 비교 스크립트를 로컬에서 한 번 돌려 결과를 PR에 붙임(CI에 넣지 않음, 동결 중 API가 갈라지면 실패하므로). 생성 코드 차이 검사가 CI에서 돎.
- 3-4 데이터 이어받기 모듈(Expo Modules API, iOS Swift, Android Kotlin):
  - 3-4-1 drift 파일 복사(iOS `Application Support/Database/`, Android `app_flutter/`, fake 모드 파일 포함)와 schemaVersion 4 확인, 새 위치 백업 제외.
  - 3-4-2 보안 저장소 읽기: iOS Keychain(service `flutter_secure_storage_service`), Android(SharedPreferences `FlutterSecureStorage`, AndroidKeyStore RSA OAEP로 감싼 AES-GCM 키). `auth.refresh`, `auth.pendingRevoke`만 옮김. 새 값은 3-7-2 보안 저장소에 first-unlock this-device-only 등급으로. 옮긴 DB는 3-7-2가 정한 위치로.
  - 3-4-3 옮길 조건: Flutter DB가 있고 그 안에 `app.installed` 표시가 있을 때만 보안 값을 옮김. DB 없이 Keychain만 남은 경우(Flutter 앱을 지운 뒤 RN 새 설치)는 옮기지 않음(지금 재설치 판정 `device_flags.dart`와 같은 결과).
  - 3-4-4 비파괴(옛 파일, 옛 키 그대로). 이어받았다는 표시를 RN 저장소에 남김. 재이전: Flutter DB 수정 시각이 RN 표시보다 늦으면 다시 옮김.
  - 3-4-5 모듈 API: 앱 시작에서 재설치 판정보다 먼저 부를 함수 하나(연결은 4-1).
  - 3-4-6 시험: 단위 시험(옮길 값 없음, 일부만 있음, DB 없이 Keychain만, 손상, 다시 옮김). `migration_test`, `storage/app_database_migration_test`, `database_location_test`는 "schemaVersion 4 파일을 RN이 읽음" 시험으로 바꿔 옮기고, drift 버전 1~3 이력 시험은 버림(버림 목록). `drift_schema/*`는 시험이 아닌 생성 도움 파일이라 기준 스키마 자료로만 씀.
  - 완료: Flutter debug 빌드에서 값을 만든 뒤 RN debug 빌드를 덮어 설치하면, 옮긴 행이 같고 옛 DB의 해시가 그대로이고(파일이 아니라 행을 옮김, AQ7-A9), 보안 값이 같고, 옛 파일과 옛 키가 남아 있음. 화면 단위 확인은 4-1과 5-3.
- 3-5 디자인 시스템:
  - 3-5-1 글꼴(고운돋움, Pretendard, 한자 글꼴)과 섞어 그리기 방식(한자 구간 감싸기, 1-10).
  - 3-5-2 토큰 테마(3-3-2), 다크 모드.
  - 3-5-3 컴포넌트: `docs/identity/design/components/README.md` 목록 순서대로 명세 파일(action, calendar, diary, elements, feedback, frame(배너 광고 자리 포함), input, interaction, saju, sentence, today). `test/design` 시험을 옮긴 뒤 구현(`*_golden_test`는 3-5-5 그림 비교로 대체, 예외는 시험 배정 규칙).
  - 3-5-4 Storybook에 컴포넌트마다 상태 이야기, Widgetbook 화면과 1:1 이름. Storybook 빌드는 로컬에서 확인.
  - 3-5-5 그림 비교: Widgetbook 기준 그림(0-4)과 Storybook 화면. 기준은 3-0에서 찍은 것. 비교 스크립트와 허용 오차 수치(M15)를 이 PR에서 정함(Maestro 틀 3-9-3 뒤, 로컬 실행).
  - 3-5-6 접근성 의미 표시(Flutter Semantics 대응).
  - 완료: 컴포넌트 전부 그림 비교 허용 오차 안, 옮긴 시험 통과.
- 3-6 라우팅 기반:
  - 3-6-1 탭 shell(today, calendar, diary, me), 탭 재선택 동작.
  - 3-6-2 시트 registry(IA 시트 id → 시트 내용), 시트 위 시트 규칙.
  - 3-6-3 진입 전 딥링크와 알림 목적지 기억 후 열기(app A17 중 D157 ②로 대체되지 않은 부분).
  - 3-6-4 placeholder 화면(IA id와 이름만 보임, Flutter `placeholder_screen.dart`와 같음).
  - 완료: `test/app/router_redirect_test.dart`, `test/app/pending_destination_test.dart`, `test/design/tab_switch_stack_test.dart` 시나리오 통과, IA의 page와 시트 38개가 모두 placeholder로 열림(system 화면 6개는 route가 없음).
- 3-7 공통 기반:
  - 3-7-1 API 클라이언트: 공통 헤더, 인증 갱신(refresh 회전), App Check token, 오류 요약(D64), 문제 상세 필드.
  - 3-7-2 로컬 저장: expo-sqlite 스키마(drift 4와 같은 표), 캐시 우선 읽기(기기에 남기는 응답은 `cached_responses` 표 하나, Query persister는 쓰지 않음, AQ7-A6), 기기 플래그, 보안 저장소.
  - 3-7-3 Crashlytics(JS source map 보관과 풀기, 1-8), App Check(1-3).
  - 3-7-4 다국어: 기기 언어 해석, 프로필 언어, 문구 함수(3-3-5), `josaClass` TS 이식(writing `rules/josa.yaml` examples 전부 통과).
  - 3-7-5 시간: 시계 주입, 기기 시간대, 프로필 시간대, 날짜 경로.
  - 3-7-6 네이티브 연결: 알림 설정 열기, 스토어 열기, ATT 상태, TestFlight 판별(#1258), 외부 브라우저.
  - 완료: 시험 배정 규칙의 3-7 몫이 모두 통과.
- 3-8 푸시 기반:
  - 3-8-1 설치 id, FCM 토큰, 기기 등록(D157 ③)과 해제(`push.deviceId`, 다음 실행 때 남은 해제 먼저, D157 ④). 설치 id는 Flutter DB에서 이어받은 값을 씀(새로 만들면 server가 다른 기기로 봐 알림 설정이 이어지지 않음, 1-12).
  - 3-8-2 Android 알림 채널 `morning`을 앱 언어 이름으로(W46).
  - 3-8-3 알림 눌러 열기(IA `system-push`), 포그라운드 수신. 알림 라이브러리 조합은 1-6 결과.
  - 완료: 시험 배정 규칙의 3-8 몫 통과(눌러 열기 flow는 4-1). 실기기 알림 수신은 5-4에서 확인.
- 3-9 시험 기반:
  - 3-9-1 fixture와 Python 생성기(`gen_*_fixtures.py`, `fixture_content.py`, `gen_time_basis_cases.py`), `validate_fixtures.py`와 그 시험, `coverage_baseline.json`, `decision_targets.json`을 `app-rn/`으로 복사(경로 참조 금지). fixture 스키마 검증은 로컬 검사 명령으로 둠.
  - 3-9-2 fake server 모드와 개발 메뉴(scenario picker), `dev_restart` 시나리오. prod 번들에서 빠짐(0-2 i).
  - 3-9-3 Maestro 흐름 틀, 시뮬레이터 스크립트(`ios_sim.sh` 대응), staging 시험 로그인(`e2e_staging` relay 대응, `patrol_support` 시험 두 개의 시나리오 포함).
  - 3-9-4 E2E 커버리지 ratchet(`ia_coverage` 대응). RN 자체 기준선 파일을 0에서 시작해 PR마다 올림(줄면 실패). Flutter 기준선(복사본)은 4-8 비교용으로만. 로컬 검사 명령으로 둠.
  - 3-9-5 계약 시험 틀과 REST operation 개수 시험(계약에서 읽어 셈, #1696 ②). #1696을 이 PR에서 닫음. 개별 계약 시험은 시험 배정 규칙대로 대상 구현 PR에서.
  - 3-9-6 업데이트 시험 틀: Flutter debug 빌드 설치 → 데이터 만들기 → RN debug 빌드 덮어 설치 → 확인(Maestro).
  - 3-9-7 스크린샷 artifacts 등록(`register_screenshots` 대응, `docs/workflow.md` §7). 그림 비교 기준 수집 스크립트는 3-0에서 만듦.
  - 완료: fake 모드로 placeholder 앱 전체를 Maestro가 돌고, 커버리지 ratchet과 계약 시험이 로컬 명령 하나로 돎.

## 시험 배정 규칙 (3~4단계)
경로로 배정하고 예외만 적는다. 옮김은 시나리오를 TS 시험으로 다시 씀을 뜻한다. 이름 패턴(`fake_server*` 등)은 폴더를 가리지 않고 파일 이름에 맞춘다. 화면 시험은 화면이나 시트(`*_sheet`)를 그려서 확인하는 시험이고, 그 밖은 화면 아닌 시험이다. 구현 PR보다 늦게 배정된 시험이 없도록 구현과 같은 PR에 둔다(M10).
| 경로 | 배정 | 예외 |
| --- | --- | --- |
| `test/design/**` | 3-5-3 | `*_golden_test`는 3-5-5 그림 비교로 대체(버림 목록에 대체로 적음). `splash_open_*` → 4-1. `settings_version_golden` → 4-6. `tab_switch_stack` → 3-6 |
| `test/core/**` | 3-7 | 로그인(`apple_*`, `google_auth`, `kakao_auth`, `line_auth`, `nonce`, `auth_config`), `ump_ad_consent` → 4-1. `admob_ads`, `staging_ads`, `revenuecat_purchases` → 4-2. `offscreen_renderer`, `os_share` → 4-7. `firebase_push`, `push_channel`, `installation_id` → 3-8. `fake_server*`, `fake_diary_stats`, `api/fake/*`, `scenario`, `platform_fakes` → 3-9-2. `migration_test`, `storage/app_database_migration_test`, `database_location_test` → 3-4-6. `drift_schema/*`는 시험 아님 |
| `test/app/**` | 4-1 | `router_redirect`, `pending_destination` → 3-6. `dated_path` → 3-7-5. `firebase_setup` → 3-7-3. `locale_resolution` → 3-7-4. `device_registrar` → 3-8. `account_linker*`, `account_switch`, `sign_out`, `pending_revocations`, `licenses` → 4-6 |
| `test/features/<기능>/` 화면 아닌 시험 중 저장소, provider, model | 4-0 | `profile/timezone_sync` → 3-7-5. `monetization/staging_reward_delivery` → 4-2 |
| `test/features/<기능>/` 그 밖(화면 시험, controller, 화면 문구와 표시 도움) | 기능의 묶음: onboarding, auth → 4-1. purchase, monetization → 4-2. today, depth, glossary → 4-3. diary, schedule → 4-4. calendar → 4-5. me, account, profile, contact → 4-6 | `me/legal_screen`, `calc_basis/presentation/calc_basis_screen`, `onboarding/force_update_screen`, 최상위 `entry_refresh_failure` → 4-1. `depth/share_preview_sheet` → 4-7 |
| `test/flows/**` | 묶음별 목록(4단계) | 없음 |
| `patrol_test/*` | 묶음별 목록(4단계), Maestro로 | `diag/*` 버림 |
| `test/patrol_support/*` | 3-9-3 | 없음 |
| `test/contract/*` | 대상 구현 PR: `component_contract`, `token_fonts_contract`, `empty_notes_fit` → 3-5. `ia_contract`, `app_bar_title_contract` → 3-6. `open_enums_contract`, `problem_codes_contract` → 3-3-1. `contract_tags` → 3-1-7 | `feature_layering` → ESLint import 경계 규칙으로(3-1-7), `pubspec_fonts` → 글꼴 자산 등록 확인으로(3-5-1) |
| `test/tool/*` | 대응 도구와 함께: `gen_*`, `open_enums`, `native_strings`, `native_auth_config`, `import_writing_arb`(3-3-5) → 3-3. `admob_native_config` → 3-3-4. `android_network_config` → 3-1-3. `ia_coverage`, `register_screenshots`, `e2e_staging_relay` → 3-9 | `dart_format` 버림(Prettier가 대신). `firebase_ios_compat` 버림(로컬 iOS 빌드가 SPM 조합을 직접 확인, 1-2) |
| `test/support/golden_scale_test` | 버림(Flutter golden 배율 도움) | 나머지 `test/support/*`는 도움 코드라 필요한 만큼 새로 씀 |
| `test/store/*`, `test/screenshots/*` | 7-1 | 없음 |
| `widgetbook/test/*` | 3-5-4 | 없음 |

버림 목록(위 표의 "버림", "대체", 3-4-6의 drift 이력 시험)은 5-1 동등성 표에 이유와 함께 적는다.

## 시험 실행 규칙 (3~5단계, M14)
규모와 무관하게 전체 시험을 되풀이하지 않는다.
| 시점 | 돌리는 것 |
| --- | --- |
| 고치는 중 | 고친 파일과 직접 관련된 시험 |
| PR 올리기 직전 | 최소 CI와 같은 검사, 바뀐 코드에 영향받는 시험(`jest --findRelatedTests`), 바뀐 화면의 Maestro 흐름을 한 플랫폼에서 |
| 묶음(3단계 끝, 4-0~4-7) 끝 | Jest 전체 한 번, 그 묶음의 Maestro 흐름과 그림 비교를 두 플랫폼에서 한 번 |
| 로컬 동등성 확인(5단계) | Jest, Maestro, 그림 비교 전체를 두 플랫폼에서 한 번 |

- 전체 실행이 실패하면 바로 다시 돌리지 않는다. 실패를 모두 모아 한꺼번에 고치고, 실패한 것과 수정에 영향받는 것만 다시 돌린다. 5단계 전체 실행에서 고친 것이 있으면 최종 커밋에서 전체를 한 번만 더 돌린다.
- 공통 부분(토큰, 라우팅, API 클라이언트, 저장소)을 고쳐도 전체 대신 관련 시험과 대표 흐름만 돌리고, 나머지는 묶음 끝 실행에 맡긴다.
- 문서, 주석만 바꾸면 그 검사만 한다.
- 표에 없는 전체 실행은 돌리기 전에 이유를 작업 Issue에 한 줄 적는다.
- 결과(커밋, 기기 조합, 통과와 건너뜀 수, 걸린 시간)를 작업 Issue에 남긴다. 병합 판단은 이 기록으로 한다. 시험별 시간과 불안정한 시험은 5-9의 입력이다.

## 4. 기능 이식
담당: app. 순서는 4-0 → 4-1 → 4-3 → 4-4 → 4-5 → 4-6 → 4-2 → 4-7(4-2와 4-7의 흐름이 앞 묶음 화면을 지나가므로 뒤로). 묶음마다 세부 순서는 같음: (1) 시험 배정 규칙의 그 묶음 몫을 옮김(실패 상태) (2) 구현 (3) Maestro 흐름과 그림 비교 (4) 동등성 표(5-1) 해당 행 채움. 묶음이 크면 PR을 나눔(D156 ②). 화면 이름은 IA id. flow가 아직 이식하지 않은 묶음의 화면을 지나가면 그 flow는 그 묶음이 끝날 때까지 pending(3-1-5). 묶음 완료: 그 묶음 몫 시험 전부 통과(pending은 뒤 묶음 몫만), 그 묶음 IA 화면에 placeholder 없음, 그림 비교 허용 오차 안, 동등성 표 행 채움.
- 4-0 공통 데이터 층: profile, 사주 원국(me chart, 대운), 계산 기준(onboarding 입력 모델 포함), calendar, diary(통계 포함), schedule, glossary 사전, today 일일 데이터, 광고 제거권과 열람권 상태(purchase 저장소, monetization insight)의 저장소, provider, model. controller는 화면 묶음에서. 완료: 시험 배정 규칙의 4-0 몫 통과.
- 4-1 시작 흐름: launch, force-update, welcome, preview, login, system-apple-return, consent, legal, onboard-call, onboard-birth, onboard-time, onboard-gender, birthplace, calc-basis, notify-ask, ad-consent, 권장 업데이트 대화창, 스플래시와 열림 애니메이션, 데이터 이어받기 연결(3-4-5를 재설치 판정보다 먼저).
  - flows: launch, welcome, preview, login, consent, onboarding, birthplace(profile-edit 경유 부분은 4-6까지 pending), new_user, notify_ask, update_recommend, profile_guard, profile_name_rejection, push_open, dev_restart(둘 다 fake 모드와 진입 흐름이 있어야 돎). Patrol: launch, onboarding, login, notify_device.
- 4-2 결제와 광고: ad-free, system-purchase, purchase-history, system-rewarded-ad, 탭 끝 배너, staging 모의 광고와 보상 전달(D101).
  - flows: purchase, tab_end_banner.
- 4-3 today와 깊이: today, explain-sheet, tag-sheet, evidence-sheet(잠금 해제 포함).
  - flows: today, today_bar_title, today_diary(일기, 달력, 공유 화면을 지나는 부분은 4-4, 4-5, 4-7까지 pending). Patrol: today.
- 4-4 일기와 일정: diary-list, diary-edit, diary-view, tag-diary, event-edit.
  - flows: diary_list, diary_edit, diary_view, diary_journey, tag_diary, event_edit. Patrol: diary.
- 4-5 달력: calendar, day-sheet, color-rule-sheet.
  - flows: calendar, day_sheet. Patrol: calendar.
- 4-6 나 탭: my-saju, saju-chart, settings(버전 표기 D154 ③, 기기별 알림 D157 ⑥), profile-edit, login-methods, account-merge, account-delete, contact, system-support, 오픈소스 고지(라이선스 목록 + 글꼴 OFL, GeoNames CC BY).
  - flows: my_saju, saju_chart, settings, profile_edit, login_methods, account_delete, me_journey, sign_out. Patrol: me, account, account_delete, contact.
- 4-7 공유: share-preview, system-share, 공유 카드 화면 밖 그리기(react-native-view-shot, 1-10).
- 4-8 끝 점검: IA 화면 44개(탭 없는 화면 17, today 6, calendar 4, diary 4, me 13) 전부 이식, pending 목록 비어 있음, E2E 커버리지가 Flutter 기준선 이상(0-2 j). 완료: 세 가지 모두.

## 5. 동등성 검증
담당: app(5-1~5-6, 5-9), app과 writing(5-7), 지휘(5-8). 순서: 로컬 동등성(5-1, 5-2, 5-3의 시뮬레이터와 에뮬레이터 몫) → 5-9 → 5-6, 5-7(6-1, 6-2와 함께 진행) → 실기기 확인(5-3 실기기, 5-4, 5-5)은 6-3에서 → 5-8(M16). 완료: 5-8.
- 5-1 동등성 표 `app-rn/docs/parity.md`: 행 = IA 화면과 상태, 열 = 0-2 a~j, 버림 목록과 이유. 빈 칸 0.
- 5-2 그림 비교 전체 실행. M15 밖의 차이는 모두 고침. M15로 허용한 차이는 두 그림을 나란히 놓은 비교 페이지에 이유와 함께 남김.
- 5-3 업데이트 시험(debug 서명, 3-9-6): iOS 16.4 시뮬레이터와 최신, Android API 24 에뮬레이터와 최신. 상태: 로그아웃, 로그인과 일기 초안, `auth.pendingRevoke` 남음, fake 모드, Flutter 앱을 지운 뒤 새 설치. 로그인 상태와 초안이 화면에 그대로 보임. 실기기 iOS, Android 각 1대는 6-3에서 스토어 앱을 업데이트해 확인(M16).
- 5-4 실기기 점검표(6-3에서 실행, M16): 로그인 4종과 허가 취소, 결제, 광고(배너, 보상형, UMP, ATT), 알림(등록, 시각, 눌러 열기, 권한 거절 안내), 공유, 백업 제외(iOS 백업 목록, Android 백업 거절), 딥링크 끔. AQ7에서 넘어온 것:
  - 로그인: 실계정 네 가지의 가입, 붙이기, 합치기와 server nonce 검사, Android Google 계정 창, Chrome 137 이상의 Auth Tab, 카카오톡에서 동의 거절(AQ7-R6).
  - 결제와 권한: 실제 구매 성공, 열림 시간이 끝나면 나의 사주가 다시 잠김.
  - 그 밖: iOS 시작 화면 표지(app A191 ⑦), 강제 업데이트에서 스토어 앱이 열림, iOS 공유 시트의 "이미지 저장"(사진 추가 권한 문구가 두 앱 모두 없음), Crashlytics 콘솔에 오류가 도착함.
- 5-5 접근성(VoiceOver, TalkBack 주요 흐름), 시작 시간. 6-3에서 실행(M16). 시작 시간은 RN 앱으로 업데이트하기 전에 같은 기기의 스토어 Flutter 앱을 먼저 재고(1-1 기준값) 같은 방법으로 비교. 시트가 떠 있을 때 키보드 초점이 뒤 화면으로 가는지도 봄(AQ7-A33).
- 5-6 동결 뒤 `app/`에 들어간 커밋 목록과 RN 반영 PR을 짝지은 표. 빈 짝 0.
- 5-7 RN `force-update` 화면의 이유 문장을 어떤 까닭으로 최소 버전을 올려도 맞는 글로 바꿈(writing #1875). Flutter 앱은 다시 출시하지 않고 문구도 그대로 둠(M18).
- 5-8 판정: 5-1~5-7과 5-9 결과를 6-3 뒤에 지휘가 확인 → 사용자에게 단계적 출시(6-4) 시작을 여쭘. 6-3 몫은 점검 없이 사용자 결정으로 통과(2026-12-29, M16).
- 5-9 CI 구성(M14, 로컬 동등성을 충족한 뒤): 로컬에서 잰 시험별 시간과 불안정한 시험 목록으로 설계함.
  - PR 관문에는 빠르고, CI 기계에서 반복해 통과한 시험만 둠. 바뀐 영역만 골라 나눠서 동시에 돌림.
  - 빌드, 기기 E2E, 그림 비교는 PR마다 돌리지 않고 승격 전이나 수동 실행으로 둠.
  - 완료 전에는 RN 앱을 스토어 트랙에 올리거나 OTA로 내지 않음. 다른 단위의 `staging → main` 승격은 막지 않음(`app-rn/` 코드가 함께 가도 배포되지 않음).
  - 완료: 관문 시험이 CI에서 반복해 통과하고, 걸린 시간을 기록함.

## 6. 출시 전환
완료: 6-7.
- 6-1 개인정보(담당: 지휘, 스토어 콘솔 양식은 사용자): EAS Update와 새 SDK가 보내는 값(기기 정보, 업데이트 요청)을 공식 문서로 확인 → 처리방침(ko, en, ja)과 두 스토어 개인정보 양식에 바뀌는 것이 있으면 고치고, 시행일을 6-4 전으로. 완료: 확인 결과 표와(바뀌면) 처리방침 PR 병합.
  - 확인 결과(2026-12-29, `expo-updates` 58.0.25와 `expo-eas-client` 58.0.2 코드, Expo 문서):

    | 대상 | 결과 |
    | --- | --- |
    | 로그인, 광고, 결제, Firebase | Flutter 앱과 같은 회사의 서비스. 새로 받는 곳 없음 |
    | EAS Update 요청 | 설치본마다 만든 무작위 id(`EAS-Client-ID`, 앱을 지울 때까지 같음), 플랫폼, runtime version, 쓰고 있는 업데이트 id, 최근 실패한 업데이트 id, 직전 치명적 오류 내용(`Expo-Fatal-Error`, iOS는 1024자까지), 접속 IP |
    | 스토어 양식 | 기기 ID와 비정상 종료 기록을 이미 신고해 새 유형은 없을 것으로 봄. 6-3에서 올린 빌드로 두 콘솔에서 다시 확인 |
    | 처리방침 | 2항(자동으로 생기는 정보), 6항, 7항에 Expo를 더함(ko, en, ja). `docs/legal/data-inventory.md`와 `store-disclosures.md`도 함께 |

  - 일정: 예고 없이 2026-12-29에 바로 시행(D163). 보관 기간과 이전 국가는 개정 PR에서 Expo 계약 문서(DPA, subprocessors)로 확인함.
- 6-2 출시 도구(담당: app): `app-rn/tool/`에 RN용 `upload_play.sh`, `upload_testflight.sh`, `upload_crashlytics_symbols.sh`, 출시 guard(Hermes 번들의 `API_BASE_URL`과 staging 코드 부재 확인, D141), OTA 게시 스크립트와 guard(0-6). `app/tool/`의 Flutter 도구는 7-2까지 그대로(M6). 빌드 대장은 `app/README.md` 하나(0-5). 완료: staging 설정 빌드를 두 스토어 내부 트랙에 올리고 대장에 기록. 올리기 직전에 지휘가 사용자 확인을 받음(내부 테스트에 등록된 휴대폰은 staging 빌드로 업데이트될 수 있음).
- 6-3 내부 트랙(담당: 사용자와 app): Play 내부 테스트, TestFlight. 스토어의 Flutter 출시 빌드 위에 RN 출시 빌드 업데이트 시험. 5-4 점검표와 5-5를 prod 설정 빌드로 확인(M16). 완료: 점검표 통과 → 5-8.
- 6-4 단계적 출시(담당: 사용자): App Store 단계별 출시(7일 자동), Play 단계 출시(비율은 App Store 일정에 맞춤). 단계를 올리는 조건: 6-5 지표가 Flutter 마지막 출시의 같은 기간보다 나쁘지 않음. 완료: 두 스토어 100%. (2026-12-29 사용자 결정) App Store는 승인되면 자동 출시와 7일 단계별 출시, Play는 단계 없이 100%로 제출하고 통과하면 지휘가 게시.
- 6-5 지표(담당: 지휘, 매일): 비정상 종료 없는 사용자 비율(Crashlytics), 이어받기 성공(1-12 방법), 기기 등록 수, 스토어 평점과 리뷰. 기록은 출시 전환 추적 Issue 하나(처음 읽는 문서인 로드맵에는 상태 한 줄만, D160). 완료: 6-7까지 날마다 기록.
- 6-6 되돌리기: 지휘가 6-4 조건 위반을 보고 → 사용자가 단계 출시 멈춤 → 원인이 OTA로 고칠 수 있으면 app이 OTA(0-6) → 아니면 app이 Flutter 빌드를 0-5 규칙 버전으로 출시. 다시 RN으로 올 때 3-4-4 재이전, 로그인은 M12. 완료: 원인 수정본이 다시 6-4를 시작.
- 6-7 전환 완료: 100% 뒤 1주 안정 → 지휘가 사용자 확인 → server가 prod 설정 `minimumVersion`을 RN 최신 출시 버전으로(D141 prod 절차) → 지휘가 로드맵과 D161에 전환 완료 날짜.

## 7. 정리 (전환 완료 뒤)
- 7-1 스토어 이미지(담당: app): 스크린샷 생성을 RN(Maestro와 fake 모드)으로, 업로드와 대역 도구(`upload_play_images.sh`, `upload_appstore_images.py`, `store_fixtures.*`, `store_user_data.json`)를 `app-rn/tool/`로. 완료: RN 생성 이미지가 지금 이미지와 그림 비교 허용 오차 안.
- 7-2 교체(소유 경계를 넘지 않는 순서):
  - 7-2-1 지휘 root PR: `docs_check.py` 목록에서 `app-rn/CLAUDE.md` 뺌(다음 PR에서 그 파일이 사라지므로).
  - 7-2-0 design PR(`kind:request`, 7-2-2보다 먼저): `store.py`, `test_store.py`, `store/README.md`가 Flutter 경로(`app/test/screenshots/screens_test.dart`, `app/fixtures`)와 최종 RN 경로(7-1 결과를 `app/` 기준으로) 둘 다 받게 함.
  - 7-2-2 app PR: Flutter 코드와 도구 삭제, `app-rn/` 코드를 `app/`으로, `app.yml` 내용을 RN 검사로, `app-rn.yml`은 2-1-1과 같은 자리 workflow로 되돌림(ci-gate가 아직 부르므로). 남기고 합칠 것: `app/docs/`(결정 로그, specs, plans, artifacts는 그대로 두고 `app-rn/docs/`의 문서와 artifacts를 그 안으로 합침, 같은 이름은 RN 쪽에 접두어), `app/README.md` 빌드 대장, `app/CLAUDE.md`는 `app-rn/CLAUDE.md` 내용으로 바꿈.
  - 7-2-3 지휘 root PR(바로 뒤): ci-gate와 `units.sh`, `drift.sh`의 `app-rn` 단위와 `app-rn.yml` 삭제, `unit_contract app`에 openapi 원복(2-1-3), 2-1의 도구 경로, 소유 표, 루트 CLAUDE.md에서 `app-rn/` 제거, 제품 지도가 RN 커버리지 파일을 읽게.
  - 7-2-4 design PR(바로 뒤, `kind:request`): 7-2-0의 Flutter 경로 받기를 지움.
  - 완료: 다섯 PR 병합 뒤 staging CI와 design 검사 통과.
- 7-3 이어받기 모듈 제거(담당: app, M13): 강제 업데이트일(6-7)부터 1개월 뒤 첫 RN 출시에서 옛 drift 파일과 옛 보안 저장소 항목을 지우고 이어받기 모듈을 뺌. 그 뒤에 Flutter에서 올라오는 사용자는 다시 로그인하고 기기 데이터(일기 초안, 기기 플래그, 설치 id)를 잃음. 완료: 출시 빌드에서 옛 파일 없음 확인.
- 7-4 문서와 결정: 지휘(계약 목록, workflow, 제품 지도와 audesq 도구, `LICENSE`와 `README.md`의 글꼴 경로 확인, D161 끝 표시), app(app `CLAUDE.md`, app 결정 로그의 Flutter 전용 행 정리), design(명세의 Flutter 절, `elements.json` `flutter` 필드, `elements.md`, `components/README.md`, `phosphor_names.txt` 출처), writing(`honorific-josa.md`), server(`flows.js` 주석). 단위 몫은 지휘가 `kind:request`로. 완료: 저장소 검색에서 지운 Flutter 경로 참조 0(기록 문서 제외).
- 7-5 로컬(담당: 사용자): Flutter SDK, pub cache, Flutter 빌드 산출물 제거. 완료: 사용자 확인.
- 7-6 대조(담당: app, 확인: 지휘): 되돌리기 기간에 낸 Flutter 수정이 RN에 다 들어갔는지 5-6 표로. 완료: 빈 짝 0.

## 운영 규칙 (전 단계)
- 긴급 수정: 동결 뒤 Flutter 긴급 수정은 이식이 끝난 기능이면 같은 PR이나 바로 다음 RN PR에 반영(5-6 표에 기록).
- 보이는 변경 요청(M3)은 받되 "전환 완료 뒤" 라벨을 붙인 Issue로 쌓음(로드맵에는 두지 않음, D160).
- 동결 중 계약(M11): 앱 화면에 보이는 계약 변경(ARB 문구, 컴포넌트, 토큰, IA)은 전환 완료 뒤로. 긴급만 예외로 Flutter와 RN 둘 다. 보이지 않는 변경(server API 하위 호환 추가 등)은 RN만 따라잡음. Flutter는 긴급 PR에서 생성 코드만 다시 만들어 커밋.
- 되돌리기와 로그인(M12): 되돌린 Flutter 빌드는 다시 로그인. Flutter 쪽 저장 위치에 새 토큰을 같이 적지 않음. 기기 알림 설정은 남아 다시 로그인하면 되살아남(1-12).
- 열린 Issue: #1696은 3-1-6과 3-9-5에서 닫음. #1751(app CLAUDE.md 줄이기)은 Flutter 쪽 그대로 진행. app 다음 할 일의 Flutter 3.50 올리기(app A144 관련)는 취소(#1756에 적음).
