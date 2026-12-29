# app — 명리일기 모바일 앱 (Flutter)

iOS·Android 앱입니다. 계약 파일(REST `openapi.yaml`, IA, 디자인 토큰, 컴포넌트 명세)을 원본으로 두고, app 코드는 그것을 생성하거나 대조합니다. 외부 SDK와 server는 모두 인터페이스 뒤에 두고 대역을 함께 둡니다.

| 무엇 | 어디 |
| --- | --- |
| 범위·계약·현재 상태·다음 할 일 | [`CLAUDE.md`](CLAUDE.md) |
| 아키텍처 spec | [`docs/specs/2026-10-13-app-architecture-design.md`](docs/specs/2026-10-13-app-architecture-design.md) |
| app 결정 로그 (A1~) | [`docs/decisions.md`](docs/decisions.md) |
| 계획 | [`docs/plans/`](docs/plans/) |
| 화면 스크린샷·E2E 커버리지 보고서 | [`docs/artifacts/`](docs/artifacts/) |

## 준비물
* Flutter stable 채널(정확한 버전은 고정하지 않습니다, 결정 A11). `flutter doctor`가 통과해야 합니다.
* iOS 빌드: Xcode. Android: Android Studio(SDK·에뮬레이터 관리, 라이선스 동의 포함).
* Docker: REST 클라이언트 생성(`tool/gen_api.sh`)과 golden 기준 이미지 생성(`tool/goldens_linux.sh`).
* [uv](https://docs.astral.sh/uv/): fixture 검증(Python 도구).
* VS Code + Flutter 확장(권장 확장은 `.vscode/extensions.json`).

처음에는 `app/`에서 `flutter pub get`을 실행합니다.

## 실행
VS Code에서 `.vscode/launch.json`의 구성을 고릅니다.

| 구성 | 내용 |
| --- | --- |
| `fake` | `--dart-define=API_MODE=fake`. 대역 서버(`fixtures/`)로 전 흐름을 돌립니다 |
| `http` | `--dart-define=API_MODE=http --dart-define=API_BASE_URL=http://localhost:8080` |

터미널에서는 다음과 같습니다. `API_MODE`를 생략하면 `http`입니다. release 빌드에서는 fake 모드를 쓸 수 없습니다.
실행·빌드 명령에는 늘 `--dart-define-from-file=config/auth.json`(로그인 제공자 공개 식별자, A81)을 붙입니다. staging이나 prod server를 쓰는 빌드는 그 뒤에 `--dart-define-from-file=config/env/<staging|prod>.json`(API 주소, Firebase 환경, App Link 호스트, Apple 복귀 주소, 광고 제거권 스토어 상품 id, A97)을 하나 더 붙입니다. 환경 파일 없이 만든 빌드는 Android Apple 로그인이 `ProviderNotConfigured`로 실패합니다(로컬 server 개발은 Apple 웹 복귀를 받을 수 없음).

```
flutter run --dart-define-from-file=config/auth.json --dart-define=API_MODE=fake
flutter run --dart-define-from-file=config/auth.json --dart-define=API_MODE=fake --dart-define=SCENARIO=member
```

* **로컬 server(http):** `server/`에서 `docker compose up -d --wait`(DB, 엔진), `server migrate up`, `server seed`(콘텐츠 문장 틀. 없으면 오늘 화면이 503), `server serve`로 띄웁니다(인증 값은 로컬에서도 모두 필요합니다. 서명 키는 이 기기에서만 쓰는 임시 값으로 만들어 보관 폴더 `${MYUNGLI_LOCAL_DIR:-$HOME/.config/myungli}/app/local/`(D98, `docs/local-values.md` K6)에 두고 `source "${MYUNGLI_LOCAL_DIR:-$HOME/.config/myungli}/app/local/env.sh"`로 읽습니다. server 바이너리와 로그처럼 버려도 되는 것만 `app/.local/`(gitignore)에 둡니다. `KAKAO_APP_KEY`는 카카오 네이티브 앱 키입니다(id_token `aud`, #610). Android 에뮬레이터는 `adb reverse tcp:8080 tcp:8080`으로 기기의 localhost를 Mac에 잇고 `API_BASE_URL`을 비워 둡니다(debug 기본값 `http://localhost:8080`). 평문 http는 debug 빌드에서만 localhost에 허용합니다(`android/app/src/debug/res/xml/network_security_config.xml`). 미리보기, 시진 확인, 음력 변환은 App Check 요청입니다. debug 빌드는 staging Firebase의 debug provider를 쓰고, 토큰은 콘솔에 등록한 고정 값을 `--dart-define-from-file="${MYUNGLI_LOCAL_DIR:-$HOME/.config/myungli}/app/staging/dart-defines.json"`(`APP_CHECK_DEBUG_TOKEN`, D98 K4, #659)으로 넘깁니다. debug provider는 넘긴 고정 토큰도 logcat(`DebugAppCheckProvider`)에 그대로 찍으니 그 로그를 공유하거나 붙여 넣지 않습니다. 파일 없이 실행하면 SDK가 첫 실행 때 만든 토큰을 로그에 찍고, 그 토큰을 콘솔에 등록하기 전까지는 헤더 없이 나갑니다(#657). release는 staging이어도 기기 증명(Android Play Integrity, iOS DeviceCheck)만 씁니다.
* **staging 빌드(Play 내부 테스트):** release는 저장소 밖 보관 폴더의 업로드 키로 서명합니다(A94, D98 K1). 키는 한 번만 만들고, 두 파일은 잃으면 다시 얻을 수 없으니 기기 밖(비밀번호 관리자 등)에 꼭 백업합니다. 파일이 없으면 release 빌드(`assembleRelease`, `bundleRelease`)는 실패합니다(debug 키로 서명한 release를 만들지 않음, #1254 app-Q1-9). debug 빌드는 키 없이 됩니다.
  ```
  D="${MYUNGLI_LOCAL_DIR:-$HOME/.config/myungli}/app/shared"; mkdir -p "$D" && chmod 700 "$D"
  keytool -genkeypair -v -keystore "$D/upload-keystore.jks" -keyalg RSA -keysize 2048 -validity 10000 -alias upload
  # $D/key.properties: storeFile=upload-keystore.jks, storePassword=…, keyAlias=upload, keyPassword=…
  chmod 600 "$D"/*
  flutter build appbundle --release --dart-define-from-file=config/auth.json \
    --dart-define-from-file=config/env/staging.json
  ```
  광고 제거권 스토어 상품 id `AD_FREE_PRODUCT_IDS`는 환경 파일에 있습니다(E12에서 `ad_free_1m`을 두 스토어에 만듦, 2026-11-16부터). 환경 파일 없이 만든 빌드는 상품 목록이 비어, 광고 제거 화면이 `offer-card` `unavailable`(가격, 기간 고지, 구매 버튼 대신 안내 한 줄 `ad-free.unavailable.body`, 구매 내역과 약관 안내는 그대로)을 보입니다(V123, A139 ①). 오류가 아니라 정상 상태라 Crashlytics에도 남지 않으니, 상품이 생긴 뒤 빌드에서는 구매 버튼이 보이는지 기기에서 직접 확인합니다(A126, #922). release + staging은 Test Store 상품을 받지 못하므로 광고 제거권은 결제 없이 시험합니다(D99 ④).
  `keytool -printcert -jarfile build/app/outputs/bundle/release/app-release.aab`의 SHA256이 업로드 키 저장소(`keytool -list -v`)의 지문과 같은지 확인합니다. 빌드 번호는 아래 "스토어 빌드 번호"를 따릅니다. 앱 서명 키는 Play가 보관합니다(E8).
* **Play 트랙에 올리기(#944):** `tool/upload_play.sh build/app/outputs/bundle/release/app-release.aab [track] [completed|draft]`(기본 `internal`, `completed`). Play에서 아직 초안 앱이면 `internal` 말고 다른 트랙(비공개 테스트 `alpha`)에는 `draft`만 만들 수 있어, 첫 비공개 테스트 출시는 초안으로 올린 뒤 Play Console에서 사용자가 시작합니다(빌드 10에서 확인). 비공개 테스트 출시를 시작한 뒤에는 `alpha`에도 `completed`로 바로 출시됩니다(빌드 11에서 확인). 서비스 계정 `play-publisher@myungli-diary.iam.gserviceaccount.com`(키 파일 없음)을 사용자 gcloud 계정이 impersonation으로 쓰고, 토큰은 출력하지 않습니다(D98). Android Publisher API v3로 edit를 열어, AAB의 versionCode가 Play에 이미 있으면(어느 트랙이든) 올리기 전에 멈추고, 업로드, 트랙 지정(`completed`), commit 순서로 진행합니다. 중간에 실패하면 edit를 지워 아무것도 남기지 않습니다. 출시 노트는 아직 넣지 않습니다. prod 설정 AAB는 `main` 브랜치에서만 올립니다(위 "빌드 브랜치"). 필요: `gcloud`(로그인), `bundletool`, `jq`, `curl`, `unzip`, `git`.
* **스토어 이미지(#1203, D133, A151):** App Store, Play 스크린샷(ko, en, ja 각 여섯 장)과 Play 그래픽 이미지를 `tool/store_images_linux.sh` 한 명령으로 만듭니다. golden과 같은 Docker 렌더이고, 결과는 `app/.local/store-images/`(저장소 밖 산출물, `STORE_OUT`으로 바꿈)의 `<언어>/appStore/`(1320×2868), `<언어>/play/`(1080×1920), `play-feature-graphic.png`(1024×500)입니다. 장면, 틀, 크기는 design 명세 `docs/identity/design/store/store.json`, 화면 위 글은 writing `docs/identity/writing/generated/store/listing.json`을 읽습니다. 글이 글 자리를 넘거나 세 줄이면 실패하므로 writing에 줄여 달라고 합니다(계약 검사 `test/store/store_spec_test.dart`가 PR에서 먼저 잽니다).
  * **스토어에 올리기(#1307):** `tool/upload_play_images.sh [--dry-run]`(Play, play-publisher impersonation)와 `python3 tool/upload_appstore_images.py [--dry-run]`(App Store, K18 API 키로 만든 JWT, 표준 라이브러리와 `openssl`만)가 같은 폴더를 읽습니다. 두 스크립트 모두 언어(ko, en, ja)마다 스토어에 걸린 이미지의 해시 목록(Play sha256, App Store가 받은 MD5)을 로컬 파일과 순서까지 비교해, 다른 종류만 모두 지운 뒤 파일 이름 순서로 다시 올립니다. 같으면 건너뛰므로 다시 돌려도 됩니다. Play는 휴대폰 스크린샷과 피처 그래픽, App Store는 편집할 수 있는 iOS 버전(제출 준비 중, 거절됨)의 6.9형 iPhone 세트(`APP_IPHONE_67`)이고, 그런 버전이 없으면(심사 중 등) 바꾸지 않고 멈춥니다. 2026-11-24 빌드 11 금빛 판으로 두 스토어 세 언어를 교체했습니다(바뀐 장면 `2-evidence`, `3-calendar`, `4-daySheet`, 피처 그래픽은 같음).
  * **데모 데이터:** 화면 안 글도 각 언어라, 장면은 언어별 시나리오 `store-<언어>`(근거 열림은 `store-<언어>-unlocked`)로 찍습니다. server 문장(오늘, 달력, 나의 사주, 용어 사전)은 member와 같은 출생 정보의 데모 프로필로 로컬 server가 렌더한 응답이고, 일기와 일정 글은 언어별로 옮긴 데모 글(`tool/store_user_data.json`)입니다. server 문장이나 엔진 규칙이 바뀌면 `tool/store_fixtures.sh`로 다시 받습니다: 로컬 DB와 엔진을 따로 이름 붙인 compose 프로젝트로 띄우고, server를 staging 빌드 태그(테스트 로그인, 테스트 광고 제거 기간)로 만들어 K6 로컬 값으로 띄운 뒤, 끝나면 볼륨째 지웁니다. 필요: Docker, Go, python3.
* **스토어 빌드 번호(A104, #735):** `pubspec.yaml`의 `+N` 하나를 두 플랫폼이 함께 쓰고, N은 커밋 하나를 가리킵니다. 스토어에 낼 빌드를 만들 때 `+N`을 올려 commit하고 그 커밋에서 빌드합니다. 바뀐 것이 한 플랫폼에만 해당하면 그 플랫폼만 빌드해 올리고, 다른 플랫폼은 그 번호를 건너뜁니다. 올린 플랫폼과 N은 바로 아래 "스토어 빌드 대장" 표에 적습니다. release에서만 나는 문제(R8 축소 등, #728)는 debug와 Patrol로 잡히지 않으니, 올리기 전에 release 빌드를 기기에서 한 번 실행합니다(Android는 `bundletool build-apks --mode=universal`로 AAB에서 APK를 뽑아 설치). 에뮬레이터는 `-no-snapshot-load`로 냉부팅해 띄웁니다. 저장된 스냅샷을 불러오면 그 사이 바뀐 Mac 네트워크를 따라가지 못해 첫 화면이 시간 초과로 멈출 수 있습니다(빌드 14 확인 때 겪음).
  * **빌드 브랜치(D141, spec `docs/specs/2026-11-19-branch-split-design.md` §6):** 테스트 빌드(T1 등 내부 확인)는 `staging` 브랜치에서 `config/env/staging.json`으로, 출시 빌드(I3 prod 리허설, I4와 그 뒤 업데이트)는 `main`의 승격 커밋에서 `config/env/prod.json`으로 만듭니다. 출시 빌드는 staging에서 `+N`을 올린 커밋을 지휘가 main으로 승격한 뒤 만들고, 승격 커밋은 staging 끝과 내용이 같아 N이 가리키는 소스는 하나입니다. 업로드 스크립트(`tool/upload_play.sh`, `tool/upload_testflight.sh`)는 산출물의 Dart 바이너리에 든 `API_BASE_URL`로 설정을 가려, prod 설정인데 현재 브랜치가 `main`이 아니면 올리기 전에 멈춥니다(`tool/common/release_branch_guard.sh`). 주소는 문자열 전체로 맞추고(주소로 시작하는 다른 문자열, 예 fake server의 problem type은 맞지 않음), 어느 설정인지 가리지 못하거나(환경 파일 없이 만든 빌드) 두 설정이 함께 보이면 역시 멈춥니다(AQ3-R3).
  * **스토어 빌드 대장:** 새 빌드는 맨 아래 줄에 더합니다. 커밋은 그 빌드를 만든 커밋, 브랜치는 그 커밋에서 빌드할 때의 브랜치, 설정은 붙인 환경 파일(`staging`, `prod`)입니다.

    | N | Android | iOS | 브랜치 | 설정 | 커밋 | 날짜 | 비고 |
    | --- | --- | --- | --- | --- | --- | --- | --- |
    | 1 | 올림(첫 staging AAB, Play 내부 테스트) | 없음 | 분리 전 | staging | 기록 없음 | 2026-10-30 | 업로드 키(K1)로 서명(#677) |
    | 2 | AAB 만듦(Play 업로드는 사용자) | TestFlight | 분리 전 | staging | `9a0a3d6a` | 2026-11-03 | 업로드 키 지문, 아이콘, 세 언어 앱 이름 확인. iOS 서명과 권한 확인(A103) |
    | 3 | 올림, 시작 직후 종료 | TestFlight | 분리 전 | staging | `a16a05f3` | 2026-11-03 | Android는 R8 full mode에서 Room 기본 생성자가 지워져 WorkManager 초기화 실패(#728). iOS는 실기기 실행과 로그인 확인 |
    | 4 | 올림 | 건너뜀 | 분리 전 | staging | `998c4a4f` | 2026-11-03 | Android만 고친 빌드(#728, PR #730, `proguard-rules.pro`의 `RoomDatabase` 하위 클래스 `<init>()` keep). 실기기 실행과 네 제공자 로그인 확인. (4)까지는 Crashlytics build ID가 없어 Crashlytics가 시작하지 않음 |
    | 5 | 올림 | 건너뜀 | `main`(분리 전) | staging | `0067754d` | 2026-11-04 | Crashlytics build ID와 심볼 업로드(A105), staging 광고(A106) |
    | 6 | Play 내부 테스트용 AAB | TestFlight | `main`(분리 전) | staging | `93f2eb92` | 2026-11-09 | DS1 화면과 컴포넌트 6.0.0. 업로드 키 지문, universal APK로 release 실행 확인, 심볼 staging 업로드, dSYM 업로드 |
    | 7 | Play 내부 테스트(`tool/upload_play.sh`, #944) | TestFlight | 분리 전 | staging | `9a1af453` | 2026-11-13 | 오늘 화면 묶음, V99 앱 아이콘, 띠 1.3배 상한과 일간 표기 틀, 동의 화면 만 14세 확인. universal APK로 release 실행 확인, 심볼과 dSYM 업로드 |
    | 8 | Play 내부 테스트(versionCode 8) | TestFlight | 분리 전 | staging | `a5b14018` | 2026-11-13 | 빌드 7 검수 묶음(A147). 심볼과 dSYM 업로드. release 빌드 기기 실행 확인은 하지 않음 |
    | 9 | Play 내부 테스트(`tool/upload_play.sh`) | TestFlight | 분리 전 | staging | `efec3e12` | 2026-11-17 | iOS iPhone 전용(A150, IPA `UIDeviceFamily` [1] 확인), 콘텐츠 문장 한자 글꼴(V134), 보상 열림 2시간(D132). 업로드 키 지문, 권한(production 푸시, Apple 로그인) 확인. 심볼과 dSYM 업로드. release 빌드 기기 실행 확인은 하지 않음 |
    | 10 | Play 비공개 테스트 `alpha`(초안 출시, `tool/upload_play.sh … alpha draft`) | TestFlight | 분리 전 | staging | `45d6448c` | 2026-11-17 | T1 빌드. TestFlight 설치본의 업데이트 안내(#1258), 광고 제거권 사용 중 강조(V135), 구매 내역 상품 이름(server #1264), staging App Check debug token 교체 뒤 빌드. 업로드 키 지문, universal APK로 release 실행 확인(에뮬레이터, welcome 도착), IPA 권한(production 푸시, Apple 로그인), `CFBundleVersion` 10, `UIDeviceFamily` [1] 확인. 심볼과 dSYM 업로드. Play는 초안 앱이라 비공개 테스트 출시 시작은 콘솔에서 |
    | 11 | Play 비공개 테스트 `alpha`(`tool/upload_play.sh … alpha completed`, 바로 출시) | TestFlight | `app/build-11`(staging 끝 `af76fd2e` 위) | staging | `e2062d52` | 2026-11-24 | 길일 금빛, 유료 열림 자색(토큰 1.11.0, D142, V136, #1299), 열린 문장 반짝임 띠가 용어 칩 바탕을 칠하지 않게(A154). upload key 그대로(#1254). 업로드 키 지문, universal APK로 release 실행 확인(에뮬레이터, welcome 도착, 크래시 없음), IPA 권한(production 푸시, Apple 로그인), `CFBundleVersion` 11, `UIDeviceFamily` [1] 확인. 심볼과 dSYM 업로드. 비공개 테스트 출시를 시작한 뒤라 `alpha`에 `completed`가 받아들여짐. Q1 남은 항목은 다음 빌드 |
    | 12 | Play 내부 테스트 `internal`(`tool/upload_play.sh … internal completed`) | TestFlight | `main`(승격 `5e295688`, #1327) | prod | `5e295688` | 2026-11-25 | I3 prod 리허설 빌드(#1282, D139). 비공개 테스트 `alpha`(staging 설정)에는 올리지 않음. 업로드 키 지문, AAB와 IPA의 Dart 바이너리에 prod `API_BASE_URL`, universal APK로 release 실행 확인(에뮬레이터, welcome 도착, 크래시 없음), IPA 권한(production 푸시, Apple 로그인), `CFBundleVersion` 12, `UIDeviceFamily` [1] 확인. prod Crashlytics에 심볼과 dSYM 업로드 |
    | 13 | Play 내부 테스트 `internal`(`tool/upload_play.sh … internal completed`) | TestFlight | `main`(승격 `180a0b04`, #1374) | prod | `180a0b04` | 2026-11-26 | #1345 확인용: 계정 전환 뒤 이전 계정 일기 캐시 비움, 실행마다 UMP 동의 정보 갱신과 배너 30초 시간 제한, 다시 시도(A156). 업로드 키 지문(debug 키 아님), AAB와 IPA의 Dart 바이너리에 prod `API_BASE_URL`, universal APK로 release 실행 확인(에뮬레이터, welcome 도착, 크래시 없음), IPA 권한(production 푸시, Apple 로그인), `CFBundleVersion` 13, `UIDeviceFamily` [1] 확인. prod Crashlytics에 심볼과 dSYM 업로드 |
    | 14 | Play 내부 테스트 `internal`(`tool/upload_play.sh … internal completed`) | TestFlight | `main`(승격 `7a9d1577`, #1406) | prod | `7a9d1577` | 2026-11-27 | #1254 확인용: 업로드 키 없으면 release 중단, Flutter 기본 딥링크 끔, 로그아웃 때 FCM 토큰 버림, OkHttp 4.12.0과 Guava 33.8.0 강제. 업로드 키 지문(debug 키 아님), AAB와 IPA의 Dart 바이너리에 prod `API_BASE_URL`(staging 주소 없음), IPA 권한(production 푸시, Apple 로그인), `CFBundleVersion` 14, `UIDeviceFamily` [1] 확인. universal APK로 release 실행 확인(냉부팅 에뮬레이터, welcome 도착, 크래시 없음). prod Crashlytics에 심볼과 dSYM 업로드 |
    | 15 | Play 프로덕션 `production`(초안 출시, `tool/upload_play.sh … production draft`) | App Store Connect(처리 완료 `VALID`) | `main`(승격 `dc2ef771`, #1492) | prod | `dc2ef771` | 2026-12-03 | I4 출시 빌드(#1477). openapi 1.14.0 따라잡기(PR #1491). 업로드 키 지문(debug 키 아님), AAB와 IPA의 Dart 바이너리에 prod `API_BASE_URL`(staging 주소 없음), IPA 권한(production 푸시, Apple 로그인), `CFBundleVersion` 15, `UIDeviceFamily` [1] 확인. universal APK로 release 실행 확인(냉부팅 에뮬레이터, welcome 도착, 크래시 없음). prod Crashlytics에 심볼과 dSYM 업로드. Play는 관리형 게시라 검토 통과 뒤 사용자가 게시 |
    | 16 | Play 내부 테스트 `internal`(`tool/upload_play.sh … internal completed`) | TestFlight | `staging`(끝 `06c7a4d7`, #1641) | staging | `06c7a4d7` | 2026-12-10 | AQ3 버전 1.0.1(#1629): 재설치 로그인 알림 권한 맞추기(#1625), 권장 업데이트 대화창, 설정 버전 표기. 업로드 키 지문(debug 키 아님), AAB와 IPA의 Dart 바이너리에 staging `API_BASE_URL`, IPA 권한(production 푸시, Apple 로그인), `CFBundleVersion` 16, `UIDeviceFamily` [1] 확인. universal APK로 release 실행 확인(에뮬레이터, welcome 도착, 크래시 없음). staging Crashlytics에 심볼과 dSYM 업로드. 업로드 guard가 fake server의 problem type 주소(#1570) 때문에 staging 빌드를 prod로 잘못 가려 멈춰, 주소 전체 비교로 고친 guard(PR 이 브랜치)로 올림. 심사 제출 없음 |
    | 17 | Play 내부 테스트 `internal`(`tool/upload_play.sh … internal completed`) | TestFlight | `app/aq4-build-17-1669`(staging 끝 `75f4ade0` 위) | staging | `b0f06b14` | 2026-12-11 | AQ4(#1662): 실행마다 기기 준비 판정과 광고 동의(D157 ①②), 기기별 알림(③), logout 해제 대기(④), 설정 알림 상황별 안내(⑥), 네이티브 스플래시와 열림 애니메이션(⑦, V150, V151). 업로드 키 지문(debug 키 아님), IPA 권한(production 푸시, Apple 로그인), `CFBundleVersion` 17, `UIDeviceFamily` [1] 확인. universal APK로 release 실행 확인(에뮬레이터, welcome 도착, 크래시 없음). staging Crashlytics에 심볼과 dSYM 업로드. 업로드 뒤 조회: Play `internal` versionCode 17 `completed`, App Store Connect 빌드 17 `VALID`. 심사 제출 없음 |
    | 18 | Play 내부 테스트 `internal`(`tool/upload_play.sh … internal completed`) | TestFlight | `app/build17-feedback-1699`(staging 끝 `e08d8367` 위) | staging | `32e2deef` | 2026-12-11 | 빌드 17 실기기 피드백(#1699): OS 알림 권한이 꺼지면 이 기기 알림을 끔(D157 ⑥ 보완), 열림 애니메이션은 네이티브 스플래시가 걷힌 뒤 시작. 업로드 키 지문(debug 키 아님), IPA 권한(production 푸시, Apple 로그인), `CFBundleVersion` 18, `UIDeviceFamily` [1] 확인. universal APK로 release 실행 확인(에뮬레이터, welcome 도착, 크래시 없음). staging Crashlytics에 심볼과 dSYM 업로드. 업로드 뒤 조회: Play `internal` versionCode 18 `completed`, App Store Connect 빌드 18 `VALID`. 심사 제출 없음 |
    | 19 | Play 프로덕션 `production`(초안 출시, `tool/upload_play.sh … production draft`) | App Store Connect(처리 완료 `VALID`) | `main`(승격 `7d6796ab`, #1723) | prod | `7d6796ab` | 2026-12-11 | 1.0.1 출시 빌드: 기기별 알림(D157), 처리방침 12월 11일 판(D159). prod server 배포(run 48716070122) 성공 뒤 올림. 업로드 키 지문(debug 키 아님), versionCode 19, AAB와 IPA의 Dart 바이너리에 prod `API_BASE_URL`(staging 주소 없음), IPA 권한(production 푸시, Apple 로그인), `CFBundleVersion` 19, `UIDeviceFamily` [1] 확인. universal APK로 release 실행 확인(냉부팅 에뮬레이터, welcome 도착, 크래시 없음. 16시간 띄워 둔 에뮬레이터는 DNS가 풀리지 않아 시간 초과였고 냉부팅 뒤 통과). prod Crashlytics에 심볼과 dSYM 업로드. 업로드 뒤 조회: Play `production` versionCode 19 `draft`(1.0.0의 15는 `completed` 그대로), App Store Connect 빌드 19 `VALID`. 출시와 심사 제출은 사용자 |
    | 20 | Play 내부 테스트 `internal`(`app-rn/tool/upload_play.sh … internal completed`) | **거부됨**(App Store Connect 처리 단계, 90683) | `staging`(#1883 병합 커밋) | staging | `5ce1ef7d` | 2026-12-29 | **RN 앱의 첫 스토어 빌드(2.0.0, #1866).** 출시 guard 통과, 업로드 키 서명, IPA 권한(production 푸시, Apple 로그인), `CFBundleVersion` 20, `UIDeviceFamily` [1] 확인. universal APK로 release 실행 확인(에뮬레이터, welcome 도착, 크래시 없음, 스토어 빌드의 번들로 실행). iOS는 이 IPA를 기기에서 실행하지 않고 올림. staging Crashlytics에 R8 mapping과 dSYM 업로드. 미리 빌드된 `React`, `ReactNativeDependencies`, `hermesvm`의 dSYM은 공식 배포본을 받아 따로 올림(UUID 일치). iOS 거부 까닭: Info.plist에 `NSPhotoLibraryUsageDescription`이 없음. 사진을 쓰지 않아도 `react-native-share`, `expo-file-system`, `@react-native-firebase/app`이 사진 API를 참조해 필요함. 업로드 뒤 조회: Play `internal` versionCode 20 `completed`(`production` 19와 `alpha` 11은 그대로). Play Console: 정책 문제 없음, 출시 상세와 App Bundle 탐색기에 오류와 경고 없음. 신규 설치 크기 39.8MB(19는 36.6MB) |
    | 21 | 없음(iOS만 다시 만듦, Android는 20 그대로) | TestFlight | `staging`(#1890 병합 커밋) | staging | `81060ab1` | 2026-12-29 | **거부된 iOS 20을 고친 빌드(2.0.0, #1866).** 사진 권한 문구 둘을 세 언어로 넣음(#1887). 출시 guard와 이유 문구 검사 통과, IPA 권한(production 푸시, Apple 로그인), `CFBundleVersion` 21, `UIDeviceFamily` [1] 확인. staging Crashlytics에 dSYM 업로드(미리 빌드된 framework 포함). 이 IPA를 기기에서 실행하지 않고 올림. 업로드 뒤 조회: App Store Connect 업로드 `COMPLETE`(오류와 경고 0개), 빌드 21 `VALID`, 내부 테스트 중(`IN_BETA_TESTING`), 2027-03-28 만료. 외부 테스트와 심사 제출 없음 |
    | 22 | Play 내부 테스트 `internal`(`app-rn/tool/upload_play.sh … internal completed`) | TestFlight | `main`(승격 `3a74bf29`, #1900) | prod | `3a74bf29` | 2026-12-29 | **RN 앱의 첫 prod 설정 빌드(2.0.0).** 32비트 x86 제외(A208 ②), prod 버전 표기에 OTA 번호(A209). 출시 guard 통과(prod 주소와 OTA 채널, staging 표지 없음), 업로드 키 서명, 이유 문구 검사, IPA 권한(production 푸시, Apple 로그인), versionCode와 `CFBundleVersion` 22, `UIDeviceFamily` [1] 확인. universal APK로 release 실행 확인(API 34 에뮬레이터, welcome 도착, 다시 켜기, 크래시 없음). 같은 에뮬레이터에서 Flutter 빌드 19(prod) 위에 덮어 설치해 적던 온보딩 호칭이 이어지는 것(두 빌드 모두 debug 키로 다시 서명), 백업 거절, 앱 링크가 열리지 않는 것을 확인. prod Crashlytics에 R8 mapping과 dSYM 업로드. 업로드 뒤 조회: Play `internal` versionCode 22 `completed`(`production` 19와 `alpha` 11은 그대로), App Store Connect 업로드 `COMPLETE`(오류와 경고 0개), 빌드 22 `VALID`, 내부 테스트 중, 2027-03-28 만료. 확인하지 않음: 실기기 실행, 로그인 상태와 일기 초안의 이어받기(prod 빌드), 실계정 로그인, 결제, 알림, iOS 백업 제외, 강제 업데이트에서 스토어 열림, Crashlytics 도착. 심사 제출 없음 |
  * **RN 앱(2.0.0부터)과 OTA 기록(app A207):** RN 앱의 빌드도 위 대장에 이어 적습니다. OTA는 아래 표에 적습니다. staging 빌드는 설정 맨 아래에 실행 중인 OTA를 `버전 2.0.0 (20, OTA 01a2bf53) staging`처럼, prod 빌드는 `버전 2.0.0 (01a2bf53)`처럼 보입니다(A209). 만들고 올리는 방법은 `app-rn/CLAUDE.md` "출시와 OTA"입니다.

    | 날짜 | 채널 | 앱 버전 | 커밋 | 업데이트 id 앞 8자리 | group id | 내용 |
    | --- | --- | --- | --- | --- | --- | --- |
    | 2026-12-29 | staging | 2.0.0 | `807b4cb2` | `01a2bf53` | `5f356f33-83e4-4e2e-9ea6-7ae769cb99f9` | 게시와 받기 확인(#1866) |
    | 2026-12-29 | staging | 2.0.0 | - | - | `45914dc8-3649-4f6f-ad17-7b57ef98bb00` | 위 게시를 되돌림(스토어 빌드의 번들로) |
    | 2026-12-29 | staging | 2.0.0 | `6c23e3fc` | `01a2bf5b` | `cdb50405-acd6-4993-b38f-17cd1d32dae2` | 설정 버전 표기에 OTA 보이기(#1866) |
    | 2026-12-29 | staging | 2.0.0 | `6c23e3fc` | `01a2bf65` | `6d5a8116-cb58-4147-a98d-17d776a166f8` | 위 게시를 다시 게시. iOS 받기 확인(#1866). 빌드 20은 이보다 새 번들이라 받지 않음 |
* **iOS TestFlight(A103):** 자동 서명, 팀 `7JGP3D7B3Z`, App Store Connect 앱 `6829967838`. 배포 인증서와 profile은 export 때 Xcode가 만듭니다(`-allowProvisioningUpdates`). export와 업로드는 App Store Connect API Admin 팀 키(로컬 값 K18)로 인증해, Xcode > Settings > Accounts 로그인에 기대지 않습니다(그 로그인은 까닭 없이 풀린 적이 두 번 있음, 2026-11-03과 11-17). 클라우드 배포 인증서는 Admin 키여야 받을 수 있습니다.
  ```
  flutter build ipa --release --dart-define-from-file=config/auth.json \
    --dart-define-from-file=config/env/staging.json --export-options-plist=ios/ExportOptions.plist
  # Xcode 로그인이 없으면 flutter의 export 단계는 "No Accounts"로 실패하지만 archive는 남습니다.
  ASC_AUTH=(-authenticationKeyPath "${MYUNGLI_LOCAL_DIR:-$HOME/.config/myungli}/app/shared/appstore-connect-admin.p8" \
    -authenticationKeyID LKGA94F3KB -authenticationKeyIssuerID 0c874e33-b32a-426a-b5a5-a8da26e5e8bf)
  xcodebuild -exportArchive -archivePath build/ios/archive/Runner.xcarchive \
    -exportOptionsPlist ios/ExportOptions.plist -exportPath build/ios/ipa -allowProvisioningUpdates "${ASC_AUTH[@]}"
  # 올리기 전 확인: build/ios/ipa/*.ipa를 풀어 codesign -d --entitlements :- Payload/*.app
  #   (aps-environment production, applesignin), Info.plist의 CFBundleVersion, UIDeviceFamily [1]
  tool/upload_testflight.sh   # 같은 archive를 destination=upload로 다시 export해 올림
  ```
  * `ios/ExportOptions.plist`는 IPA만 만들고(`destination=export`), `tool/upload_testflight.sh [archive]`가 확인한 같은 archive를 `upload`로 다시 export해 올립니다(임시 폴더에서, K18 키는 경로로만). prod 설정 archive는 `main` 브랜치에서만 올립니다(위 "빌드 브랜치"). 빌드 번호는 Android와 같은 `pubspec.yaml`의 `+N`이고, 올릴 때마다 올립니다.
  * entitlements 파일의 `aps-environment`는 `development` 그대로 둡니다. 자동 서명이 배포 profile의 값(production)으로 바꿔 넣습니다(1.0.0 (2)에서 확인).
* **Crashlytics 심볼(A105, #739):** 스토어에 올린 빌드마다, 다시 빌드하기 전에 그 빌드의 심볼을 올려야 스택이 읽힙니다. Firebase CLI 로그인(`firebase login`)이 필요하고, 빌드에 준 환경과 같은 환경을 줍니다.
  ```
  tool/upload_crashlytics_symbols.sh staging android   # flutter build appbundle 직후
  tool/upload_crashlytics_symbols.sh staging ios       # flutter build ipa 직후
  ```
  * Android: release 빌드마다 Gradle이 새 mapping file id 리소스(`com.google.firebase.crashlytics.mapping_file_id`)를 넣고(`android/app/build.gradle.kts`), 스크립트가 그 id와 R8 `mapping.txt`를 함께 올립니다. Android Crashlytics는 이 id(build ID)가 없으면 시작하지 않습니다. google-services와 Crashlytics Gradle 플러그인은 쓰지 않습니다(A93).
  * iOS: archive의 dSYM을 Crashlytics SDK의 `upload-symbols`로 올립니다.
  * Dart는 난독화하지 않아(`--obfuscate` 없음) Dart 스택은 그대로 읽힙니다.
  * **보고 경로 시험:** `--dart-define=CRASHLYTICS_SELF_TEST=true`를 더한 release 빌드는 실행할 때마다 시험용 비치명 오류(`CrashlyticsSelfTest`)를 기록합니다. Android 치명 충돌은 `adb shell am crash app.myungli.diary`로 냅니다. Crashlytics는 다음 실행 때 보고를 보냅니다(`adb shell setprop log.tag.FirebaseCrashlytics DEBUG`로 logcat에서 확인). 시험 빌드는 스토어에 올리지 않습니다.
  * **알림 메일:** Firebase 콘솔 **프로젝트 설정 → Alerts**(`console.firebase.google.com/project/<프로젝트 id>/settings/alerts`)에서 계정마다 켭니다. 새 치명, 새 비치명, ANR, 급증 알림은 기본으로 꺼져 있습니다. staging은 켰고 prod는 출시 전에 켭니다.
  * Firebase 초기화(Dart) 전에 나는 native 충돌(예 #728의 `androidx.startup` 단계)은 Crashlytics가 아직 없어 잡히지 않습니다. 그런 충돌은 Play Console의 Android vitals와 `adb logcat -b crash`로 봅니다.
  * 처음 서명할 때 키체인 창이 framework마다 반복해서 뜨면 `security set-key-partition-list -S apple-tool:,apple:,codesign: -s ~/Library/Keychains/login.keychain-db`(로그인 키체인 암호를 물음)로 codesign 허용을 한 번에 등록합니다. 요청한 빌드가 끝났는데 창이 남으면 `SecurityAgent`를 종료하면 닫힙니다.
* **빌드 모드와 환경 값(D99 ①):** 둘은 따로입니다. 빌드 모드는 `flutter run`(debug)과 `flutter build --release`(release), 환경 값은 붙이는 환경 파일(`config/env/<staging|prod>.json`, A97)입니다. staging은 빌드 모드가 아니라 환경 값이라 debug와 release 모두 staging server에 붙을 수 있습니다.

  | 빌드 모드 \ 환경 | 환경 파일 없음(로컬 server) | staging | prod |
  | --- | --- | --- | --- |
  | debug | 개발. App Check debug provider, RevenueCat Test Store 키 | 결제 흐름 전체 시험(아래 명령). App Check debug token(K4), Test Store 키 | 쓰지 않음 |
  | release | 쓰지 않음 | T1 테스터(Play 내부 테스트). Play Integrity·DeviceCheck, 플랫폼 키라 Test Store 불가(결제 없이 광고 제거권은 #655) | 출시 |

  RevenueCat 키는 빌드 모드로 고릅니다(A98): debug는 Test Store 키, release는 Android `goog_…`, iOS `appl_…`이고, release 바이너리에는 Test Store 키 문자열이 들어가지 않습니다(SDK가 release에서 Test Store 키를 보면 앱을 종료함). App Check provider도 같은 축입니다(debug이고 staging이면 debug provider, A95).
* **결제 시험(debug + staging, D99 ④):** staging server가 결제를 켠 뒤(server S123) 다음으로 실행합니다. `AD_FREE_PRODUCT_IDS`는 **스토어 상품 id**(`getProducts`로 찾는 값, 세 스토어가 같은 값)이고 환경 파일에 들어 있습니다. server의 같은 이름 설정은 RevenueCat 상품 id(`prod…`, S124)라 값이 다릅니다.
  ```
  flutter run --dart-define-from-file=config/auth.json --dart-define-from-file=config/env/staging.json \
    --dart-define-from-file="${MYUNGLI_LOCAL_DIR:-$HOME/.config/myungli}/app/staging/dart-defines.json"
  ```
* **광고 시험(staging, D101, A106):** 광고 단위는 빌드 모드로(debug는 Google 테스트 단위, release는 실제 단위, A99), 모의 광고와 보상 경로는 환경 파일의 `STAGING_ADS`(staging `"true"`, prod `"false"`)로 고릅니다.
  * staging: AdMob을 먼저 불러오고, 광고를 받지 못하면(채울 광고 없음, 앱 검토 전) 같은 자리, 같은 크기의 모의 광고("모의 광고" 배너, 15초 전체 화면 보상형)를 보입니다. 보상형을 끝까지 보면 광고 출처와 상관없이 staging 전용 경로(`POST /test/v1/billing/rewarded-ad`, server S131)로 SSV와 같은 값을 보내고, 실제와 같은 `getEntitlements`로 권한을 다시 읽습니다. 테스트 광고와 검토 전 앱에는 SSV 콜백이 오지 않기 때문입니다(#741).
  * prod: AdMob만, 보상은 SSV 콜백만입니다. `STAGING_ADS`가 상수 false라 staging 분기는 prod 바이너리에서 빠집니다.
  * 광고 불러오기 실패는 빌드와 상관없이 콘솔에 `AdMob 불러오기 실패 <domain> <code>`로 남고, Crashlytics 비치명 오류(`AdMobLoadFailure`, code `<domain>.<code>`)로도 남습니다. staging은 모든 실패를, prod는 광고 없음(Android 3, iOS 1)과 연결 오류(2)를 뺀 실패(응답 없음 `app.timeout.0` 포함)를 남깁니다(A156). 배너는 30초 안에 답이 없으면 실패로 보고 30초, 1분, 2분, 5분 간격으로 다시 시도합니다. UMP 동의 정보는 실행마다 처음 광고를 부르기 전에 한 번 갱신합니다(갱신하지 않은 실행에서 SDK가 광고 요청을 보내지 않았음, #1345).
  * **테스트 기기:** 실제 단위(release)로 실기기에서 광고를 누르면 계정 정지 사유가 되니 시험 기기는 AdMob에 등록합니다. AdMob 콘솔 **설정 → 테스트 기기 → 테스트 기기 추가**에서 플랫폼과 광고 식별자를 넣습니다(반영까지 보통 1시간, 길면 24시간). Android는 휴대폰 **설정 → Google → 광고**의 광고 ID, iOS는 IDFA입니다. iOS는 IDFA를 기본으로 보여 주지 않아 IDFA를 보여 주는 앱(App Store)이 필요하고, 앱 추적을 허용하지 않은 기기에서는 IDFA가 0으로 나올 수 있으니 그 앱의 추적을 허용합니다. iOS 시뮬레이터는 자동으로 테스트 기기입니다. 등록되면 광고에 "Test mode"(또는 "Test Ad") 표시가 붙습니다.
  * **광고 디버깅 주의(#1387):**
    * 휴대폰 설정의 "광고 디버그 로깅 사용"을 켜면 광고 ID가 달라질 수 있습니다(2026-11-26 관찰, Google 문서로는 확인하지 못함). 그러면 등록한 테스트 기기에서 빠져 실제 광고가 나옵니다. 켠 채로 실제 광고 단위를 볼 때는 그 ID도 테스트 기기로 등록하고, 끝나면 바로 끕니다. GMA SDK 로그는 이 토글 대신 `adb shell setprop log.tag.Ads VERBOSE`(UMP는 `log.tag.UserMessagingPlatform`)로 보고, 끝나면 되돌립니다.
    * 패키지 이름을 바꾼 임시 빌드(`applicationIdSuffix` 등)는 실제 광고 단위를 쓰지 않습니다(debug 빌드처럼 Google 테스트 단위). 실제 단위를 썼다면 끝난 뒤 AdMob "확인할 앱"에서 그 앱을 막습니다.
    * 내 기기에 나온 실제 광고는 누르거나 반복해 불러오지 않습니다(무효 트래픽).
    * 코드에 테스트 기기 ID(`RequestConfiguration.testDeviceIds`)를 넣지 않습니다. 기기 식별자를 공개 저장소에 둬야 하고, 필요한 경우는 debug의 테스트 단위, staging의 모의 광고 대체, 콘솔 테스트 기기 등록으로 이미 덮입니다. 테스트 단위로 바꾸면 보상형 SSV 콜백이 오지 않는 점(#741)도 그대로입니다.
* **시나리오:** fake 모드의 시작 상태입니다. `SCENARIO`를 생략하면 `new-user`입니다.

  | id | 상태 |
  | --- | --- |
  | `new-user` | 처음 설치. 토큰 없음. 로그인하면 새 계정(약관 동의 필요, 프로필 없음). 동의하면 미리보기 입력으로 프로필을 저장합니다 |
  | `member` | 로그인한 회원. 약관 동의, 프로필 있음. 이 기기의 알림은 이미 정함(기기 notification disabled). 로그인 수단 연결 목록은 처음 카카오 하나이고, Google 붙이기는 409 `auth.identity_in_use`, 마지막 하나 떼기는 409 `auth.last_identity`, 합치기 인증은 연결된 제공자면 422 `merge.same_account`, Apple이면 422 `merge.no_account`, 그 밖은 요약 200입니다 |
  | `consent-required` | 로그인했지만 약관 동의 필요 |
  | `profile-required` | 약관 동의했지만 프로필 없음. 프로필을 저장하면 내 정보가 프로필 있음으로 바뀝니다 |
  | `member-overseas` | 한국 밖(America/Los_Angeles) 기기의 회원. 기기 시간대가 한국이 아니고 프로필 언어가 en이라 앱이 영어입니다(A60). 오늘 응답은 그 시간대의 엔진 집중 시간(진시 08:00 시작)이고 `tool/gen_daily_fixtures.py`가 만듭니다 |
  | `force-update` | 최소 앱 버전이 99.0.0이라 업데이트 필요 |
  | `offline` | 네트워크에 연결할 수 없음 |
  | `overseas` | 한국 밖(기기 지역 US) 기기에서 처음 설치한 사용자. 시진 확인 줄과 출생지 질문 갈래를 확인합니다 |
  | `birth-hour-unavailable` | 처음 설치한 사용자. 시진 확인(getBirthHour)이 503 service.unavailable이라 확인 줄이 보이지 않습니다 |
  | `birth-hour-rate-limited` | 처음 설치한 사용자. 시진 확인(getBirthHour)이 분당 한도(429 rate_limited)에 걸려 확인 줄이 보이지 않습니다 |
  | `cities-error` | 한국 밖 기기의 처음 설치한 사용자. 도시 검색(listCities)이 503이라 출생지 오류 상태를 확인합니다 |
  | `cities-slow` | 한국 밖 기기의 처음 설치한 사용자. 응답마다 1초가 걸려 도시 검색 중 skeleton을 확인합니다 |
  | `time-unknown` | 처음 설치한 사용자. 미리보기(createPreview)에 time_unknown notice가 있어 시간 모름 배너가 보입니다 |
  | `preview-used` | 처음 설치한 사용자. 미리보기(createPreview)가 이미 쓰여 403 preview.used로 답합니다 |
  | `preview-invalid` | 처음 설치한 사용자. 미리보기(createPreview)가 422 birth.invalid로 답해 입력을 다시 받아야 합니다 |
  | `returning-user` | 사주가 저장된 계정으로 이 기기에 처음 로그인하는 사용자. 토큰 없음, 로그인하면 기존 계정(isNewAccount false)이고 내 정보는 `member`와 같음(약관 동의, 프로필 있음) |
  | `consented-no-profile` | 약관에 동의했지만 사주가 없는 계정으로 이 기기에 처음 로그인하는 사용자. 토큰 없음, 로그인하면 기존 계정(isNewAccount false, consentRequired false)이고 getMe는 로그인 직후 두 번(사주 확인, 진입 계산)은 프로필 없음, 프로필을 만든 뒤 있음(D90 ③) |
  | `consented-profile-invalid` | `consented-no-profile`과 같지만 프로필 저장(`createProfile`)이 422 `birth.invalid`라 로그인 뒤 `onboard-call`에서 안내하고 입력을 고칩니다. getMe는 늘 프로필 없음 |
  | `login-provider-down` | 처음 설치한 사용자. 카카오 로그인(loginKakao)이 503 auth.provider_unavailable이라 로그인 오류 상태와 재시도를 확인합니다 |
  | `login-exchange-invalid` | 처음 설치한 사용자. Android Apple 웹 로그인 완료(completeAppleWebLogin)가 401 auth.exchange_invalid라 처음부터 다시 로그인 안내를 확인합니다 |
  | `new-user-signin` | 미리보기 없이 로그인한 새 계정. 약관 동의 뒤 onboard-call부터 입력을 받고 미리보기 없이 프로필을 저장합니다 |
  | `consent-mismatch` | 로그인했고 약관 동의가 필요한 새 계정. 동의(agreeConsents)가 422 consent.version_mismatch이고 다시 받은 내 정보의 이용약관 버전이 바뀌어 있습니다 |
  | `profile-invalid` | 처음 설치한 사용자. 미리보기 뒤 로그인·약관 동의까지 하지만 프로필 저장(createProfile)이 422 birth.invalid라 입력을 다시 받아야 합니다 |
  | `profile-save-unavailable` | 처음 설치한 사용자. 미리보기 뒤 로그인·약관 동의까지 하지만 프로필 저장(createProfile)이 두 번 503 service.unavailable이고 세 번째에 저장됩니다 |
  | `notify-register-unavailable` | 로그인한 회원. 이 기기 알림이 미정이라 실행하면 notify-ask로 갑니다. 알림 허락 뒤 토큰과 함께 하는 기기 등록(registerDevice)이 한 번 503 service.unavailable이고 다음에 등록됩니다 |
  | `consent-renewal` | 프로필이 있는 회원. 약관이 개정돼 동의가 필요하고, 동의하면 내 정보가 동의 완료로 바뀝니다(getMe 두 번째 응답부터). 동의 뒤 today로 가는지 확인합니다 |
  | `member-notify-on` | 로그인한 회원. 이 기기에서 아침 알림을 켜 둠(기기 notification enabled 08:00) |
  | `member-new-device` | 로그인한 회원이 재설치하거나 새 기기에서 엽니다. 계정에 프로필이 있지만 이 기기의 알림은 미정(기기 notification not_asked)이라 실행하면 notify-ask로 갑니다(D157 ②) |
  | `notify-save-unavailable` | 로그인한 회원. 이 기기 알림이 미정이라 실행하면 notify-ask로 갑니다. 이 기기 알림 저장(updateDeviceNotification)이 한 번 503 service.unavailable이고 다음에 저장됩니다 |
  | `profile-name-invalid` | 미리보기 없이 로그인한 새 계정(`new-user-signin`과 같음). 첫 프로필 저장(createProfile)이 422 name.emoji(필드 `/honorific`)이고 두 번째에 저장됩니다. 호칭 칸 오류 줄을 확인합니다 |
  | `login-entry-unavailable` | 처음 설치한 사용자. 로그인은 성공하지만 직후 내 정보(getMe)가 한 번 503 service.unavailable이라 진입 계산이 실패합니다(login 화면 안내와 다시 시도). 두 번째부터는 약관 동의가 필요한 새 계정입니다 |
  | `member-time-unknown` | 로그인한 회원. 오늘(getDaily)과 나의 사주(getChart) 응답에 time_unknown notice가 있어 오늘·나의 사주·사주 표에 시간 모름 배너가 보이고, 사주 표의 시주가 빈 칸입니다 |
  | `merge-token-invalid` | `member` 규칙을 따름. 계정 합치기 확정(mergeAccounts)이 422 `merge.token_invalid`라 토큰 만료 안내와 인증 단계로 돌아가는 흐름을 확인합니다 |
  | `merge-in-progress` | `member` 규칙을 따름. 계정 합치기 확정(mergeAccounts)이 처음 한 번 409 `idempotency.in_progress`이고 같은 키로 다시 보내면 합쳐집니다 |
  | `calendar-error` | 로그인한 회원. 달력(getCalendar)이 503이라 달력 격자를 불러오지 못합니다 |
  | `schedule-save-error` | 로그인한 회원. 일정 만들기(createSchedule)와 고치기(updateSchedule)가 503이라 저장하지 못합니다 |
  | `daily-error` | 로그인한 회원. 오늘(getDaily)이 503 service.unavailable이라 오늘 화면의 오류 상태와 다시 시도를 확인합니다 |
  | `diary-written` | 로그인한 회원. 오늘 일기를 이미 써서(getDiary 200) 오늘 화면의 가이드 질문 카드가 쓴 뒤(after) 상태이고 쓴 일기 보기로 이어집니다 |
  | `diary-day-full` | 로그인한 회원. 오늘 날짜에 살아 있는 일기가 이미 10편(listDiaries)이라 새 일기 입구가 막히고, 11번째를 만들면 422 diary.day_full입니다 |
  | `reaction-failed` | 로그인한 회원. 총운 문장에 반응을 남기는 요청(putReaction)이 503 service.unavailable이라 켠 반응이 되돌아가고 오류 toast가 뜹니다 |
  | `reaction-delete-failed` | 로그인한 회원. 총운 문장의 반응을 지우는 요청(deleteReaction)이 503 service.unavailable이라 끈 반응이 다시 켜지고 오류 toast가 뜹니다. 켜진 채로 시작하는 응답은 테스트가 대는 getDaily 대역으로 만듭니다 |
  | `evidence-unlocked` | 로그인한 회원. 근거 열람 권한이 있어(getEntitlements insight 활성) 오늘(getDaily)과 나의 사주(getChart)가 evidenceAccess unlocked로 오고 근거 시트가 처음부터 열려 있습니다. 나의 사주에는 용신 판정 근거와 원국 개인 해석(`personalReadings`)이 있습니다 |
  | `reward-unlock` | 로그인한 회원. 근거 시트에서 보상형 광고를 끝까지 보면 이용권(getEntitlements)이 세 번째 응답부터 insight 활성이 되고, 다시 받은 오늘(getDaily 두 번째 응답부터)과 나의 사주(getChart 두 번째 응답부터)가 unlocked입니다 |
  | `daily-pair-virtue` | 로그인한 회원. 오늘(2026-10-19, getDaily)이 행운 색이 둘인 날(`secondColor`)이면서 천덕일과 월덕일이 함께 드는 날(`dayVirtues` 둘, 천덕일 먼저)입니다. 근거는 잠겨 있습니다. 응답 전체가 엔진 값이고 문장은 writing ko 원고를 `tool/gen_daily_fixtures.py`가 렌더한 것입니다 |
  | `daily-pair-virtue-unlocked` | `daily-pair-virtue`와 같은 날의 근거가 열린 응답(`evidence-unlocked`를 이어받음). 덕일과 두 색 문장에 근거 전부(`evidence`)가 있습니다 |
  | `reward-timeout` | 로그인한 회원. 보상형 광고를 끝까지 봐도 이용권(getEntitlements)이 계속 비활성이라 확인 시간(30초)이 지나 잠금 해제 실패 toast를 봅니다 |
  | `reward-unavailable` | 로그인한 회원. 볼 수 있는 보상형 광고가 없어 근거 시트의 광고 버튼이 꺼지고 안내가 보입니다 |
  | `reward-dismissed` | 로그인한 회원. 보상형 광고를 끝까지 보지 않고 닫아 근거 시트가 잠긴 그대로입니다 |
  | `reward-failed` | 로그인한 회원. 보상형 광고를 표시하지 못해 오류 toast를 보고 근거 시트가 잠긴 그대로입니다 |
  | `ad-free-active` | 로그인한 회원. 광고 제거권이 활성이라(getMe `adFree`, 한국 시각 11월 12일 만료) 설정의 광고 제거 줄에 만료 날짜가 보입니다 |

  `new-user`와 `profile-required`의 내 정보(getMe)는 호출 순서대로 바뀌며 **두 번째부터 "프로필 있음"**입니다(미리보기·동의 직후 프로필 저장을 흉내 냄). 그래서 fake 모드 수동 확인에서 `new-user`로 미리보기 없이 로그인·동의하거나 `profile-required`에서 저장 없이 진입을 다시 계산해도 프로필이 생긴 것처럼 진행됩니다. 미리보기 없이 로그인한 새 계정은 `new-user-signin`으로 확인합니다.

  일기(`listDiaries`·`getDiary`·`putDiary`·`deleteDiary`)는 시나리오마다 새로 만드는 메모리 저장소가 답합니다(`lib/core/api/fake/fake_diary_store.dart`). 처음 내용은 시나리오의 `listDiaries`·`getDiary` 200 응답이고, 쓰면 목록과 그날 일기에 생기고 지우면 사라집니다. 새 일기의 태그·질문은 그날 `getDaily` fixture에서 가져오고, 오늘 뒤 날짜는 422 `diary.future_date`, 없는 일기는 404 `diary.not_found`입니다. 앱을 다시 띄우면 처음 내용으로 돌아갑니다. 회고 집계(`getDiaryStats`)도 이 저장소의 살아 있는 일기로 server 규칙(S146, 편수는 편 단위, 날의 성격과 태그는 날짜 단위)대로 셉니다(`lib/core/api/fake/fake_diary_stats.dart`). `fixtures/member/getDiaryStats.json`은 스키마 검증용이고, 시나리오에 오류 응답 파일이 있으면 그 오류가 먼저입니다.

  프로필 저장(`updateProfile`)은 시나리오 파일이 200이면 보낸 필드만 그 응답의 프로필에 덮어 답하고(merge-patch) 다음 저장은 그 결과에서 이어 갑니다. 그래서 설정에서 언어·알림을 바꾸면 앱에 그대로 보입니다. 200이 아닌 파일(오류 시나리오)은 파일이 답합니다. 프로필 읽기(`getProfile`)는 파일이 없으면 마지막으로 저장한 프로필, 그것도 없으면 `updateProfile` 200 파일의 프로필입니다.

  나의 사주(`getChart`)는 `tool/gen_chart_fixtures.py`가 member 프로필(양력 1990-05-15 14:30, 여성, Asia/Seoul)로 core 엔진을 시나리오의 오늘(2026-10-13)에 돌려 만듭니다. 문장(용신 판정 근거·개인 해석·`ilganHead`·`ilganBody`·`yongsinSummary`)은 writing 슬롯 형식의 대역 문장입니다. `member`는 locked라 판정 근거와 개인 해석이 없습니다. fixture는 입력과 상관없이 같으므로, 정보 수정에서 사주를 바꾼 뒤의 새 원국은 테스트가 응답 대역으로 만듭니다(`test/flows/me_journey_flow_test.dart`). 계정 삭제(`deleteMe`)는 member에서 202(삭제 예정 시각)이고, 진입 설정(`getAppConfig`)의 `legal`은 대역 주소(`example.com`)라 약관 줄이 외부 브라우저 대역으로 열립니다(D80).

  오늘(`getDaily`)은 손으로 쓴 응답(시나리오의 오늘을 용신의 날로 보이려고 고른 값)에 REST 1.11.0 값(`dayVirtues`, 낮과 밤 집중 시간의 `dayDate`·`dayPillar`·문장·근거, `nightFocusTime`, `previousNightFocusTime`)만 `tool/gen_daily_fixtures.py`가 엔진으로 채우고, `daily-pair-virtue`, `daily-pair-virtue-unlocked`는 그 도구가 응답 전체를 엔진 값과 writing ko 원고로 만듭니다. 달력(`getCalendar`)은 `tool/gen_calendar_fixtures.py`, 용어 사전(`member/getGlossary.json`)은 server 규칙대로 writing ko 원고와 `hanja.yaml`에서 만드는 `tool/gen_glossary_fixtures.py`입니다. 원고 읽기와 렌더는 `tool/fixture_content.py`가 함께 맡습니다. 엔진을 쓰는 도구는 core/에서 `uv run python ../app/tool/<도구> <출력 경로>`로 돌립니다(도구 머리 설명).

  원본은 `fixtures/scenarios.json`입니다. `extends`로 다른 시나리오의 fixture를 이어받습니다. `rewardedAd`(`earned`·`dismissed`·`unavailable`·`failed`, 생략하면 `earned`)는 보상형 광고 대역의 결과이고, 이어받지 않고 시나리오마다 정합니다.
* **개발 메뉴:** debug 빌드의 fake 모드에서 화면 왼쪽 위 상태 표시줄 칸을 길게 누르면 시나리오 목록이 열립니다. 고르면 앱이 그 시나리오로 처음부터 다시 시작합니다(로컬 DB도 비웁니다).

## 구조
`lib/`은 `app`(부트스트랩·라우터·개발 메뉴), `core`(api·storage·l10n·clock·platform·ia), `design`(토큰·테마·컴포넌트), `features/<영역>`(data·application·presentation)로 나뉩니다. `features/`는 영역별로 `onboarding`(welcome·force-update·onboard-*·birthplace·preview·notify-ask), `auth`(login·consent), `profile`(프로필 사본·시간대)가 있고 이후 계획이 영역을 더합니다. `testing/covers.dart`는 E2E·흐름 테스트가 덮는 IA 경로·상태·결정을 선언하는 `Covers`입니다. 별도 도메인 계층은 없고 repository가 생성 모델을 돌려줍니다. 자세한 구조와 이유는 spec [§2](docs/specs/2026-10-13-app-architecture-design.md)에 있습니다.

## 생성 코드
생성 코드는 commit하며 **손대지 않습니다.** 원본(계약·ARB)을 고친 뒤 아래 명령으로 다시 만듭니다. 모두 `app/`에서 실행합니다.

| 원본 | 명령 | 생성물 |
| --- | --- | --- |
| `../docs/ia/screens.json` | `dart run tool/gen_ia.dart` | `lib/core/ia/gen/` (화면·슬롯 id 상수) |
| `../docs/identity/design/tokens/` | `dart run tool/gen_tokens.dart` | `lib/design/tokens/gen/` |
| `lib/core/l10n/arb/*.arb` | `flutter gen-l10n` | `lib/core/l10n/gen/` |
| `../server/api/openapi.yaml` | `tool/gen_api.sh` (Docker) | `lib/core/api/gen/`, route 표. 끝에 `build_runner`를 돌립니다 |
| `config/auth.json` | `dart run tool/gen_native_config.dart` | `ios/Flutter/Auth.xcconfig` (카카오 키, Google reversed client id). CI는 `--check`. Android는 `build.gradle.kts`가 같은 파일을 바로 읽습니다 |
| drift·json 직렬화 | `dart run build_runner build --delete-conflicting-outputs` | `*.g.dart` |
| `lib/core/l10n/arb/*.arb`의 `appTitle`, `iosTrackingUsageDescription` | `dart run tool/gen_native_strings.dart` | iOS `ios/Runner/<en\|ko\|ja>.lproj/InfoPlist.strings`(홈 화면 앱 이름 `CFBundleDisplayName`, ATT 권한 창 문구)와 Info.plist 기본값, Android `res/values(-ko, -ja)/strings.xml`(`app_name`). 기본 언어는 앱 화면과 같은 en입니다(A101). CI는 다시 만들어 차이를 봅니다 |
| `../docs/identity/design/logo/icon-*.png`(design V7, V99) | `dart run tool/gen_app_icons.dart` | iOS `AppIcon.appiconset`, Android `mipmap-*/ic_launcher*.png`, `mipmap-anydpi-v26/ic_launcher.xml`, 스플래시 표지(Android `drawable-*/splash_mark.png`, iOS `SplashMark.imageset`), 열림 애니메이션 층 그림(`assets/brand/myungli/splash_open/*.webp`, 원본 `../docs/identity/design/logo/splash/`). 아래 "앱 아이콘" |

* REST 클라이언트는 openapi-generator 7.26.0 `dart-dio`이며 이미지 버전은 `tool/gen_api.sh`에 고정되어 있습니다(결정 A16).
* 계약의 열린 enum(`info.description` "호환과 버전" 절)만 모르는 값을 `unknownDefaultOpenApi`로 읽습니다(`isKnown`으로 거름). `gen_api.sh`가 계약 사본에 표시를 달고(`tool/mark_open_enums.dart`) 생성기 기본 템플릿에 `tool/openapi-templates/open_enum.patch`를 적용해 만듭니다. 생성기 버전을 올려 patch가 맞지 않으면 새 기본 템플릿에서 같은 변경으로 patch를 다시 만듭니다. 대조는 `test/contract/open_enums_contract_test.dart`입니다(결정 A66).
  * **생성기를 올릴 때 patch 다시 만들기:** `gen_api.sh`의 이미지(버전·digest)를 바꾸면 `git apply` 단계에서 멈춥니다. 새 이미지로 `docker run --rm -v "$PWD/build/tpl:/work" <이미지> author template -g dart-dio --library dio -o /work`로 기본 템플릿을 꺼내 그 디렉터리를 git 저장소로 commit하고, 이전 patch의 변경(`{{! myungli: … }}` 표시가 붙은 줄)을 같은 자리에 옮긴 뒤 `git diff`로 `tool/openapi-templates/open_enum.patch`를 새로 씁니다. 머리말(첫 `--- a/` 줄 앞 글)의 생성기 버전도 고칩니다. 그 뒤 `tool/gen_api.sh`를 돌리고 열린 enum 대조 테스트로 확인합니다.
* Riverpod provider는 코드 생성 없이 직접 선언합니다(결정 A15).
* CI의 `checks` job이 위 명령을 모두 다시 돌린 뒤 `git status`가 깨끗하지 않으면 실패합니다. 원본을 고치고 생성물을 commit하지 않으면 CI가 잡습니다.

### 앱 아이콘 (A102)
원본은 design 로고의 1024 PNG(`docs/identity/design/logo/`, 결정 V7, V99)이고, 크기별 PNG는 app이 만들어 commit합니다. 원본이 바뀌면 다시 만듭니다.

```sh
brew install imagemagick   # 한 번만. 축소(Lanczos), 알파 제거, 메타데이터 정리
dart run tool/gen_app_icons.dart
```

* 픽셀 60 이상은 큰 원형(`icon-large.png`), 그보다 작으면 작은 원형(`icon-small.png`)입니다. iOS는 `AppIcon.appiconset/Contents.json`의 자리마다 그리고 모두 알파 없이 씁니다(App Store 1024는 알파 채널이 있으면 거부됨). 모서리는 OS가 깎습니다.
* Android는 이전 기기용 `ic_launcher.png`(48dp)와 Android 8 이상 adaptive 아이콘(전경 `icon-android-foreground.png`, 배경 `icon-android-background.png`, 108dp)입니다. 테마 아이콘(monochrome)은 아직 없습니다.
* **스플래시(design V150, D157 ⑦):** 표지는 적응형 전경 그대로 288 캔버스입니다. Android `drawable-<밀도>/splash_mark.png`(288dp, xxxhdpi 1152는 1024 원본을 키움), iOS `SplashMark.imageset`(288pt @1x~@3x). 바탕 색(`bg.base`)은 손으로 적은 Android `values(-night)/colors.xml`의 `splash_background`와 iOS `SplashBackground.colorset`이고, Dart 토큰과 같은지 `test/app/native_splash_test.dart`가 봅니다. Android는 androidx `core-splashscreen`(`LaunchTheme` = `Theme.SplashScreen`, `MainActivity.installSplashScreen()`), iOS는 `LaunchScreen.storyboard`입니다.
* **열림 애니메이션(design V151, D157 ⑦ 개정):** design 층 그림 6장(1536 × 1024 PNG, 합계 약 2.5MB)을 화면에 쓰는 크기(층 사각형 폭 265.44 × 커짐 1.5 × 밀도 3, 1195 × 797)로 줄여 투명 WebP(품질 90, 알파 무손실)로 넣습니다. 합계 약 105KB입니다. 자리 값과 단계는 `lib/app/splash/splash_open_spec.dart`이고, design `splash-open.json`과 같은지 `test/app/splash_open_spec_test.dart`(contract)가 봅니다.
* 같은 원본과 도구 버전이면 결과 파일이 같습니다(PNG 시각 정보를 넣지 않음).

## ui 원고 가져오기
화면 문구 원고는 writing이 만든 ARB(`../docs/identity/writing/generated/arb/app_{ko,en,ja}.arb`, #128)입니다. 원고가 바뀌면 `app/`에서 다시 가져옵니다. 같은 원고로 다시 돌려도 결과가 같습니다.

```sh
dart run tool/import_writing_arb.dart
flutter gen-l10n
# 저장소 루트에서
uv run --project docs/identity/writing/tools mlw check-arb app/lib/core/l10n/arb/app_ko.arb app/lib/core/l10n/arb/app_en.arb app/lib/core/l10n/arb/app_ja.arb
```

* 원고에 있는 키는 값을 원고로 바꾸고, ko의 `@키` 설명·placeholder도 원고 것으로 바꿉니다(임시 표시가 사라짐). en·ja 번역이 없는 키는 ko 문구로 채웁니다.
* `@키` 메타데이터는 ko에만 둡니다(gen-l10n은 기준 언어 것만 읽음). 도구가 en·ja의 `@키`를 모두 지우므로 app 전용 키도 메타데이터는 ko에만 적습니다.
* app에만 있는 키(오류 `error*`, 슬롯 밖 문구, 원고가 없는 슬롯)는 그대로 두며 `임시` 표시가 남습니다. 이 키를 고칠 때는 ARB를 직접 고칩니다.
* `@@locale`만 app 파일 것을 두고, 원고의 `@@x-generated`는 가져오지 않습니다(app ARB는 전체가 생성물이 아니므로).
* 원고에서 키가 바뀌면(상태 이름 접미사 등) 화면 코드가 새 키를 쓰게 고치고, 쓰지 않게 된 키를 세 ARB에서 지웁니다. 도구는 키를 지우지 않습니다.

## fixture 추가와 검증
fake 모드의 대역 응답은 `fixtures/<시나리오>/` 아래 JSON입니다.

* 파일 이름: `<operationId>.json`, 경로 매개변수가 있는 operation은 값별로 `<operationId>__<값>.json`(값이 여럿이면 `-`로 잇습니다). 쿼리 매개변수는 지원하지 않으며, 경로 매개변수가 없는 operation에 `__`가 붙으면 검증이 실패합니다.
* 찾는 순서: 시나리오 lineage가 바깥입니다(자기 자신 → 부모 → 조상). 각 시나리오 안에서 매개변수 파일을 먼저, 없으면 기본 파일을 봅니다. 그래서 자식의 기본 파일이 부모의 매개변수 파일보다 먼저 쓰입니다.
* 내용: `{ "status": 200, "headers": {…}, "body": {…} }`. `status`는 필수이고 그 operation에 정의된 응답(없으면 `default`)의 스키마로 검증합니다.
* 같은 요청을 여러 번 불러 응답이 바뀌어야 하면(예: 권한 확인 폴링) `{ "sequence": [응답, 응답, …] }` 형식을 씁니다. `sequence`는 다른 키와 함께 쓸 수 없고 비어 있으면 안 됩니다. 호출 순서대로 응답합니다.
* 새 시나리오는 `fixtures/scenarios.json`에 등록합니다.

검증은 `app/`에서 합니다. 실패하면 파일과 JSON Pointer를 출력합니다.

```
uv run --with jsonschema --with pyyaml --with referencing --with rfc3339-validator sh -c '
  python -I tool/test_validate_fixtures.py &&
  python -I tool/validate_fixtures.py'
```

## 테스트
| 종류 | 위치 | 명령 |
| --- | --- | --- |
| 단위·위젯·계약 대조(IA·컴포넌트)·도구 | `test/` | `flutter test --exclude-tags golden` |
| 앱 흐름(위젯 수준, fake 모드) | `test/flows/` | 위와 같음 |
| golden | `test/goldens/` | `flutter test --tags golden` (Linux에서만) |
| 기기 E2E | `patrol_test/` | 아래 |
| 정적 분석 | | `flutter analyze` (`widgetbook/`에서도 한 번) |

### golden
기준 이미지는 글꼴 래스터화가 플랫폼마다 달라 **Linux에서만** 만들고 비교합니다. macOS에서 golden을 비교하거나 갱신하면 테스트가 실패합니다(`test/flutter_test_config.dart`). 그래서 일반 `flutter test`에는 `--exclude-tags golden`을 붙입니다.

* **갱신(로컬):** `tool/goldens_linux.sh`. Docker(linux/amd64)에서 기준 이미지를 만들어 `test/goldens/`에 되돌려 놓습니다. 반복 중에는 바꾼 golden 테스트 파일만 줍니다(`tool/goldens_linux.sh test/design/saju_golden_test.dart`). 이때는 다른 기준 이미지를 지우지 않으므로, golden을 지운 변경은 대상 없이 전체로 돌립니다.
* **갱신(CI):** Actions에서 `app` workflow를 수동 실행하고(`workflow_dispatch`) `update_goldens`를 켭니다. `update-goldens` job이 `goldens` artifact로 올리면 받아서 `test/goldens/`에 덮어 commit합니다.
* **Flutter 버전:** CI와 golden이 쓰는 버전은 `tool/golden_flutter_version` 한 곳(현재 3.47.7)에서 정합니다. `goldens_linux.sh`와 CI의 `checks`, `tests`, `e2e-android`, `goldens`, `update-goldens` job이 모두 이 값을 읽습니다(A144). stable 최신을 받으면 SDK에 묶인 패키지가 바뀌어 `pubspec.lock` 생성 코드 차이 검사가 깨지기 때문입니다. Flutter를 올릴 때는 이 값과 로컬 Flutter를 함께 올리고, 같은 PR에서 `pubspec.lock`과 golden을 다시 만듭니다.

### 화면 스크린샷 (#336)
화면별·상태별 스크린샷을 golden과 같은 Linux 렌더(Docker)로 그려 `docs/artifacts/`에 등록합니다. 제품 지도가 `index.json`의 `screens`로 화면 카드 그림을 고릅니다.

```
tool/screens_linux.sh
```

* 사례(화면·상태·fake 시나리오)는 `test/screenshots/screens_test.dart`에 있습니다. 환경 변수 `MYUNGLI_SCREENSHOTS=1`일 때만 돌아 평소 테스트와 CI에서는 건너뜁니다.
* 결과는 `tool/register_screenshots.dart --origin render`로 등록합니다. 같은 화면·상태의 이전 렌더는 파일까지 바꾸고, 그림이 같으면 새로 등록하지 않습니다(id 접두어 `render.`). Patrol 캡처(`e2e.`)는 지금처럼 `superseded`로 남깁니다.
* 화면을 새로 만들거나 바꾼 계획 PR에서 사례를 더하고 다시 돌립니다(세션 마무리 체크리스트의 산출물 등록).

### Widgetbook
컴포넌트 카탈로그입니다. 테마(라이트·다크), 로케일(ko·en·ja), 글자 크기를 바꿔 볼 수 있습니다.

```
cd widgetbook
flutter pub get
flutter run -d chrome   # 또는 -d macos, 기기 id
```

### 기기 E2E (Patrol)
문서 기반 E2E입니다(결정 A13). 테스트는 IA 화면·슬롯 id(Key)로 자리를 찾고, 덮는 경로·상태·결정을 `covers(const Covers(...))`로 선언합니다. 선언은 문자열 리터럴만 씁니다. 흐름 테스트(`test/flows`)도 같은 선언을 씁니다.

```
dart pub global activate patrol_cli 4.8.0
tool/patrol_local.sh                              # patrol_test 전체
tool/patrol_local.sh patrol_test/diary_test.dart  # 흐름 하나

# iOS simulator(iPhone 17 Pro, iOS 26.5, CI e2e-ios-sim과 같은 조합)
patrol test -d "$(tool/ios_sim.sh)" -t patrol_test \
  --dart-define-from-file=config/auth.json --dart-define=API_MODE=fake \
  --test-server-port 47281 --app-server-port 47282
```

* **기기 조합(D155 ⑥):** Android는 API 34 에뮬레이터(CI `e2e-android`와 같은 API), iOS는 iPhone 17 Pro, iOS 26.5 simulator입니다. iOS 조합은 `tool/ios_sim.sh` 한 곳에서 정하고, 이 스크립트가 `myungli-e2e`라는 simulator를 만들거나 다시 써서 띄운 뒤 UDID를 냅니다. runtime이 없으면 종료 코드 3으로 알립니다(Xcode Settings > Components에서 iOS 26.5를 받음). 보고에는 이 조합을 적습니다.

* 에뮬레이터가 필요합니다. 연결된 에뮬레이터가 하나면 그것을 쓰고, 여럿이면 `PATROL_DEVICE`, 하나도 없으면 `PATROL_AVD`(띄울 AVD 이름)를 줍니다. CI(`e2e-android`)는 API 34 에뮬레이터(36.1.9 고정, `-gpu swangle_indirect`, A155)에서 `tool/e2e_ci.sh`로 돌립니다. 30분이 넘으면 실패로 끝내고, 실행 내내 `tool/e2e_ci_monitor.sh`가 호스트와 기기 지표를 15초마다 기록하고, 기기가 얼면 에뮬레이터 스레드 스택을 받습니다. 실패하면 이 기록과 커널 로그, 에뮬레이터 crash 기록, logcat을 artifact `e2e-gradle-reports`에 남깁니다. 수동 실행 입력 `e2e_diag_matrix`를 주면 `patrol_test/diag/` 진단 변형만 matrix로 돕니다.
* `tool/patrol_local.sh`는 `patrol test -d <기기> --dart-define-from-file=config/auth.json --dart-define=API_MODE=fake --test-server-port 47281 --app-server-port 47282`를 감싸 멈춤을 막습니다.
  * 기기를 늘 지정하고 입력을 닫습니다. 기기가 여러 대일 때 patrol이 고르라고 묻는 입력에서 멈추지 않게 하기 위해서입니다.
  * 실행 중 기기 상태를 10초마다 봅니다. 기기가 `PATROL_OFFLINE_GRACE`(기본 60초)보다 오래 빠지거나 `PATROL_RUN_TIMEOUT`(기본 1800초)을 넘기면 끝냅니다.
  * 테스트가 하나도 돌지 못한 기기 문제(설치 단계 `device offline` 등)는 기기가 돌아오면 `PATROL_RETRIES`(기본 1)번 다시 돌립니다. 테스트 실패는 다시 돌리지 않습니다.
  * 잠금으로 동시 실행을 막고, 실행마다 새 로그를 `build/patrol-local/`에 씁니다.
  * 종료 코드: 0 통과, 1 테스트 실패, 2 기기 문제, 3 환경 문제(잠금·기기 없음·CLI 없음), 4 시간 초과.
  * 포트는 기본값(8081, 8082) 대신 47281/47282입니다. 다른 도구(예 React Native Metro의 `adb reverse tcp:8081`)가 8081을 잡고 있으면 계측이 `BindException`으로 죽습니다. CI도 같은 포트입니다.
  * adb 서버는 다른 프로젝트와 함께 쓰므로 `adb kill-server`를 하지 않습니다.
* **테스트 뒤 Activity 닫기(A100, #700):** `MainActivityTest`의 `@After`가 테스트마다 앱 Activity를 `finishAndRemoveTask()`로 닫고 destroy될 때까지(최대 10초) 기다립니다. Patrol은 앱을 닫지 않는데, Activity가 살아 있는 채로 instrumentation이 끝나면 API 34 에뮬레이터는 task 제거를 약 1.4초 뒤로 미루고 그때 같은 이름의 앱 프로세스를 죽입니다. Orchestrator가 그 사이에 다음 테스트 프로세스를 띄우면 그 테스트가 "Test instrumentation process crashed"로 빠집니다.
* **실패 읽기:** Patrol 요약(`Total`)은 프로세스가 죽어 돌지 못한 테스트를 세지 않습니다. 요약이 모두 통과인데 `Gradle test execution failed`면 `androidTest-results/connected/debug/*/testlog/test-results.log` 끝(`Tests found`, `There was N failure`)을 봅니다. CI는 실패할 때 이 끝을 로그에 찍고, artifact `e2e-gradle-reports`에 기기 전체 logcat을 남깁니다. logcat에서는 `remove task`, `failed to attach`를 찾습니다. CI는 통과해도 `remove-task destroy timeout=<개수>`를 찍고, 0이 아니면 경고를 남깁니다(A100이 깨졌다는 신호).
* **커버리지 보고:** `dart run tool/ia_coverage.dart`가 선언을 `screens.json`·결정 로그와 대조해 `docs/artifacts/e2e-coverage.json`을 씁니다. `--check`는 `tool/coverage_baseline.json`보다 줄었을 때만 실패합니다(개수만 비교). 덮는 범위를 넓힌 PR은 `dart run tool/ia_coverage.dart --update-baseline`으로 baseline을 올려 같이 commit합니다. 대상 결정은 `tool/decision_targets.json`입니다.
* **스크린샷 등록:** `expectScreen`이 `<화면>__<상태|default>` 태그로 캡처합니다(네이티브 캡처는 Android만 동작).
  ```
  tool/collect_e2e_screenshots.sh <patrol 스크린샷 디렉터리> [build/e2e-screenshots]
  dart run tool/register_screenshots.dart build/e2e-screenshots [--date YYYY-MM-DD] [--decisions D50,D49]
  ```
  이미지를 `docs/artifacts/`에 복사하고 `index.json`에 등록합니다. 같은 화면·상태의 이전 항목은 `superseded`로 바뀝니다(`docs/workflow.md` §7).

#### staging 실행 (#781, 결정 A108)
같은 흐름을 fake 대신 staging server에 대고 돌립니다. 로그인 요청은 Mac의 relay가 staging 테스트 로그인으로 대신 부르고, 시나리오마다 새 테스트 계정을 만들어 끝나면 지웁니다.

```
tool/patrol_staging.sh                               # patrol_test 전체
tool/patrol_staging.sh patrol_test/diary_test.dart   # 흐름 하나
```

* **준비물:** `gcloud auth login`, staging 프로젝트의 `TEST_LOGIN_SECRET` 읽기 권한, `$MYUNGLI_LOCAL_DIR/app/staging/dart-defines.json`(K4, `docs/local-values.md`). `MYUNGLI_LOCAL_DIR`를 바꿨다면 공백 없는 경로만 쓸 수 있습니다(공백이 있으면 종료 코드 3). 프로젝트가 다르면 `MYUNGLI_STAGING_PROJECT`를 줍니다(기본 `myungli-diary-staging`).
* **대체한 것:** 로그인 SDK, 결제, 푸시는 대역이고 광고는 staging 모의 광고입니다(결정 A106). 비밀은 relay 메모리에만 있고 relay는 `127.0.0.1:47283`에서 받으며 기기에는 `adb reverse`로 닿습니다. 계정 연결과 합치기(`account_test`)는 server가 제공자 토큰을 검증하므로 staging에서는 건너뜁니다.
* **문의 흐름:** 실행마다 support@로 실제 메일이 한 통 갑니다. 내용 첫머리가 `[E2E]`라 메일함에서 가려 볼 수 있습니다.
* **정리 출력 읽기:** 끝에 `[patrol_staging] 테스트 계정 정리: {"deleted":N,"failed":[]}`가 나옵니다. `failed`가 비어 있으면 이 실행의 계정이 모두 지워진 것입니다. 비어 있지 않거나 "relay가 먼저 끝났습니다"가 나오면 relay 로그의 `정리 결과`에서 지우지 못한 label을 확인합니다. 중단(Ctrl-C)해도 wrapper의 `trap`이 같은 정리를 합니다.
* **relay 로그:** `build/patrol-local/relay-<시각>.log`. 요청 줄에는 METHOD, 경로, 상태만 남고 본문, 토큰, 비밀, label은 남기지 않습니다. 지우지 못한 label은 `정리 결과` 줄의 `failed` 목록에만 나오며, 그 label로 남은 계정을 확인해 손으로 지웁니다. 실패한 단계는 `POST /session → 503 (POST /test/v1/auth/login)`처럼 적힙니다.
* **종료 코드:** `patrol_local.sh`와 같습니다(0 통과, 1 테스트 실패, 2 기기 문제, 3 환경 문제, 4 시간 초과). gcloud 로그인 없음, dart-define 파일 없음, relay 준비 안 됨은 3입니다.

## CI (`.github/workflows/app.yml`)
| job | 언제 | 하는 일 |
| --- | --- | --- |
| `checks` | `ci-gate` 호출(PR, `staging`과 `main` push), 수동 | `own`: format, 생성 코드 차이, ARB 검사(`mlw check-arb`), fixture 검증, analyze, 커버리지 ratchet, Widgetbook analyze·테스트, Android debug 빌드(NDK·CMake 캐시). `drift`·`gate`: 생성 코드 차이, ARB 검사, fixture 검증, 커버리지 ratchet, `contract` 태그 테스트만 |
| `tests` | `ci-gate` 호출 중 `own`, 수동 | 테스트(golden 제외)를 `--total-shards 3`으로 나눠 job 3개가 동시에 돕니다. 한 job에서 13분쯤 걸려 `checks`가 시간 상한 30분에 가까워졌기 때문입니다(2026-11-26) |
| `goldens` | `ci-gate` 호출 중 `own`, 수동 | `golden_flutter_version`의 Flutter로 golden 비교 |
| `update-goldens` | 수동(`update_goldens`) | golden을 Linux에서 다시 만들어 artifact로 올림 |
| `e2e-android` | 수동 | Android 에뮬레이터에서 Patrol 실행, 스크린샷 artifact. 진단용입니다. CI 에뮬레이터가 권한 창을 읽지 못해 staging push와 매일 밤 실행을 뺐습니다(D155 ⑧). PR에서는 돌지 않고 `ci-gate` 판정에도 넣지 않습니다 |
| `e2e-ios-sim` | 수동(`ios_sim`) | macOS runner(`macos-26`)의 iOS simulator(iPhone 17 Pro, iOS 26.5, `tool/ios_sim.sh`)에서 Patrol 전체를 fake 모드로 실행하고, 결과 줄과 시간을 run 요약에 남깁니다. 켜면 다른 job은 건너뜁니다. 공개 저장소의 표준 runner라 비용이 없고, 빌드가 캐시 없이 15분쯤 걸려 job은 30분 안팎입니다. `ci-gate` 판정에는 넣지 않습니다 |

`workflow_call`을 지원합니다. 입력 `mode`(`own`·`drift`·`gate`, 기본 `own`)는 `ci-gate`가 넘기고 검사 범위를 정합니다(D81, `docs/workflow.md` §6.2). `staging` push에서는 `ci-gate`가 `checks`·`goldens`를 한 번 돌리므로, 이 workflow에는 `push`, `schedule` 트리거가 없습니다. 호출되면 `e2e-android`는 돌지 않아 호출 측 판정에 들어가지 않습니다(입력 `run_e2e: true`로만 켬). 재사용 workflow 안의 `github.event_name`은 호출 측 이벤트라, 직접 실행 여부는 `github.workflow == 'app'`으로 가립니다.

### NDK·CMake 캐시
Gradle이 Android 디버그 빌드에서 NDK·CMake를 설치하는 시간을 줄이려고 `checks`·`e2e-android`가 두 디렉터리를 `actions/cache`로 남깁니다(#358). 빌드 도구만 담고 테스트 입력·결과에는 영향이 없습니다.
* **키:** `android-native-ndk-<flutter.ndkVersion>-cmake-<ANDROID_CMAKE_VERSION>`. NDK는 Flutter SDK에서 읽으므로 Flutter를 올리면 새 키로 바뀝니다. CMake는 `app.yml`의 고정 값(jni plugin이 쓰는 AGP 기본 3.22.1)입니다.
* **범위:** 만든 ref에서만 읽힙니다. PR에서 만든 캐시는 그 PR만 쓰고, 기본 브랜치 `staging` push의 `ci-gate`(own)가 만든 캐시를 모든 브랜치가 씁니다. 7일 동안 쓰이지 않거나 저장소 캐시 한도(10GB)를 넘으면 GitHub이 오래된 것부터 지웁니다.
* **키를 맞출 때:** 빌드 뒤 `NDK·CMake 캐시 대상 확인` 단계가 키 밖의 NDK·CMake 설치를 warning으로 남깁니다. 보이면 `ANDROID_CMAKE_VERSION`(두 job 모두)을 그 버전으로 바꿉니다. NDK 쪽이 보이면 `build.gradle.kts`의 `ndkVersion`이 `flutter.ndkVersion`과 달라진 것이므로 키를 읽는 방법을 맞춥니다.
* **비울 때:** 캐시가 있는데도 빌드가 NDK·CMake 문제(빠진 파일, `source.properties` 오류, 툴체인 실행 실패)로 실패하면 캐시가 깨진 것으로 보고 `gh cache delete <키>`로 지운 뒤 다시 돌립니다(그 키의 모든 ref 캐시가 지워집니다). 캐시 없이 한 번 확인하려면 지운 뒤 실행하면 됩니다. 테스트 실패는 이 캐시와 관계없으므로 비우지 않습니다.
