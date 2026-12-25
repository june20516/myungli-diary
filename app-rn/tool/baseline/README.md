# Flutter 기준 그림 수집 (계획 3-0)

동결된 Flutter 앱(`app/`)과 Widgetbook을 Maestro로 찍어 RN 앱의 비교 기준으로 씁니다. `app/`은 고치지 않습니다. 산출물은 다시 만들 수 있어 `app-rn/.local/flutter-baseline/`에만 두고 커밋하지 않습니다.

## 기기 조합

| 플랫폼  | 조합                                                                 | 준비                |
| ------- | -------------------------------------------------------------------- | ------------------- |
| Android | API 34 google_apis arm64, pixel_7 화면(1080×2400, 420dpi), 포트 5584 | `android_device.sh` |
| iOS     | iPhone 17 Pro, iOS 26.5 시뮬레이터                                   | `ios_device.sh`     |

두 스크립트는 기기를 만들거나 다시 쓰고, 움직임과 상태 줄을 고정한 뒤 기기 id를 출력합니다. 상태 줄은 시각이 같지 않을 수 있어 비교할 때 가립니다.

- Android는 시스템 애니메이션을 끄고 찍어, 움직임 줄이기에서만 보이는 모습(열린 근거 옆의 멈춘 선)이 담깁니다. iOS는 움직임을 켠 채 찍습니다. RN 그림도 플랫폼마다 같은 설정으로 찍습니다.
- Android 그림은 가장자리 5px에 연두색 선이 나타날 때가 있습니다. 찍을 때마다 다른 그림에 나타나는 선이라 앱의 모습으로 보지 않고, 비교할 때 가장자리 6px를 가립니다.

## 파일

| 파일                        | 하는 일                                                                                     |
| --------------------------- | ------------------------------------------------------------------------------------------- |
| `flutter_capture_main.dart` | 수집용 진입점. 명령 한 줄로 시나리오, 받는 중, 실패를 정하고 원래 앱을 띄움                 |
| `screen_cases.py`           | IA 화면과 상태의 사례표. 찍지 않는 상태와 이유는 `NOT_CAPTURED`                             |
| `make_screen_flows.py`      | 사례마다 Maestro 흐름 파일을 만듦                                                           |
| `widgetbook-cases.json`     | Widgetbook 화면의 이름과 순서(`capture-list.tsv`의 라이트 몫). RN 이야기의 이름과 번호 기준 |
| `prepare_widgetbook.sh`     | Widgetbook 사본을 `.local/widgetbook-capture`에 만들고 수집 목록 `capture-list.tsv`를 냄    |
| `make_widgetbook_flow.py`   | 수집 목록으로 Widgetbook 흐름을 만듦(라이트와 다크)                                         |
| `capture.sh`                | 흐름을 기기 하나에서 돌려 그림을 모음. Android는 찍는 동안 자판 앱을 끔                     |
| `compare.py`                | RN 그림을 기준 그림과 견주어 다른 것만 알림                                                 |
| `allowed-differences.json`  | 원본과 다르게 둔 이야기와 이유                                                              |

## 순서

빌드는 한 번에 하나씩 합니다. iOS는 `flutter build ios --simulator --debug`에 같은 인자를 줍니다.

```
cd app && flutter build apk --debug --target-platform android-arm64 \
  -t ../app-rn/tool/baseline/flutter_capture_main.dart \
  --dart-define-from-file=config/auth.json --dart-define=API_MODE=fake
cd ../app-rn && tool/baseline/prepare_widgetbook.sh
(cd .local/widgetbook-capture && flutter build apk --debug --target-platform android-arm64 \
  -t lib/main_capture.dart --dart-define-from-file=config/auth.json)

device="$(tool/baseline/android_device.sh)"      # 앱 두 개를 설치한 뒤
python3 tool/baseline/make_screen_flows.py .local/flutter-baseline/flows/android-screens
tool/baseline/capture.sh "$device" .local/flutter-baseline/flows/android-screens .local/flutter-baseline/android/screens-light
```

다크 그림은 기기 스크립트에 `dark`를 주고 `<플랫폼>/screens-dark`에 모읍니다. 앱은 시스템 테마를 따릅니다.

일부만 다시 찍을 때는 `make_screen_flows.py <폴더> today__ login__error`처럼 사례 이름 조각을 줍니다.

업데이트 시험(계획 3-9-6)에 쓰는 설치 파일은 원래 진입점(`lib/main.dart`)으로 만든 `install/flutter-fake-debug.apk`와 `.app`입니다. 수집용 앱과 섞지 않습니다.

로그인한 채 업데이트하는 시험(`tool/update/session.sh`)은 staging에 로그인하는 진입점으로 만든 `install/flutter-session-debug.apk`와 `.app`을 씁니다. `app/`에서 만들고 앱의 이름만 바꿔 옮깁니다.

```bash
flutter build ios --simulator --debug \
  -t ../app-rn/tool/update/flutter_session_main.dart \
  --dart-define-from-file=config/auth.json --dart-define-from-file=config/env/staging.json \
  --dart-define=API_MODE=http --dart-define=E2E_MODE=staging
```

Android는 `flutter build apk --debug`에 같은 인자를 줍니다.

## RN 앱의 카탈로그 찍기

RN 앱의 컴포넌트 카탈로그(`app-rn/storybook/`)는 Widgetbook과 이름이 같은 이야기를 가집니다. 개발용 앱을 연 채 Metro만 바꾸면 되고 네이티브 빌드는 필요 없습니다.

- `npm run storybook`: 이야기 목록에서 골라 봅니다. 밝기, 언어, 글자 크기, 움직임은 기기 설정을 따릅니다.
- `npm run storybook:capture`: 이야기를 기준 그림과 같은 번호로 하나씩 띄웁니다. 앱을 새로 연 뒤 아래를 돌립니다. 찍는 동안 파일을 고치면 개발용 "Refreshing..." 띠가 찍힙니다. `CI=1`을 붙이면 Metro가 파일을 지켜보지 않습니다.

```
python3 tool/baseline/make_widgetbook_flow.py .local/widgetbook-capture/capture-list.tsv .local/rn-capture/flows rn
tool/baseline/capture.sh "$device" .local/rn-capture/flows .local/rn-capture/android
```

일부만 찍을 때는 `rn` 뒤에 번호를 쉼표로 이어 줍니다(`rn 33,88`). Flutter 카탈로그는 같은 번호를 `--dart-define=CAPTURE_ONLY=33,88`로 넣어 빌드합니다.

## RN 앱의 화면 찍기

같은 사례표로 RN 앱의 화면을 찍습니다. 답 미루기(`hold`), 실패(`fail`, `cut`), 빈 목록, 언어, 버전, 바로 열 화면은 시나리오 링크의 query로 넘깁니다(`src/dev/session-change.ts`). 고를 때까지 기다리게 `CI=1 SCENARIO=none npm run start:fake`로 Metro를 띄운 뒤 돌립니다. 옮긴 화면만 이름 조각으로 고릅니다.

```
python3 tool/baseline/make_screen_flows.py .local/rn-screens/flows rn preview__ birthplace__
tool/baseline/capture.sh "$device" .local/rn-screens/flows .local/rn-screens/android
```

## 기준 그림과 비교하기

```
uv run --with pillow --with numpy tool/baseline/compare.py android \
  .local/flutter-baseline/android/widgetbook-pretendard .local/rn-capture/android .local/rn-capture/diff
```

- 견주는 방법과 허용 오차(M15)는 `compare.py`의 상수에 있습니다. 글꼴을 그리는 방식과 1px 반올림은 거르고, 자리와 크기는 2dp부터, 글은 모두 잡습니다. 바탕처럼 색이 고른 면은 따로 견주어 0~255에서 3부터 다른 색도 잡습니다.
- 알고 있는 차이는 `allowed-differences.json`에 이유와 함께 둡니다. 되도록 `only`, `skipTop`, `untilEnd`로 다른 것만 빼서, 열려야 할 것이 열리지 않은 그림이 넘어가지 않게 합니다. 목록에 없는 차이가 하나라도 있으면 종료 코드가 1입니다.
- `reason`은 비교 페이지에 그대로 나옵니다. 만든 과정을 모르는 사람이 읽는 글이므로 "앱의 차이", "사진을 찍은 순간의 차이", "견본의 차이"(부품만 모아 둔 카탈로그에서만 다름) 가운데 하나로 시작하고, 무엇이 달라 보이는지를 쉬운 말로 적습니다. 결정과 Issue 번호, 잰 값은 `ref`에 둡니다.
- 아래로 내려 찍는 사례는 `SCROLL_TO_END`로 맨 아래에서 멈춥니다. 한 번만 쓸어 올리면 멈추는 자리가 찍을 때마다 다릅니다.
- Android는 RN이 글자 크기를 정수 px로만 받아(A183) 가로로 5dp까지 봐줍니다. 자리의 정확도는 iOS로 봅니다.
- 언어, 글자 크기, 볼드체도 같은 방법으로 견줍니다. 두 카탈로그가 모두 기기 설정을 따르므로 설정을 바꾼 뒤 두 앱을 차례로 찍습니다.

`widgetbook/`은 카탈로그가 앱의 글자 스타일을 물려받지 못하던 때의 그림이라 비교에 쓰지 않습니다. `prepare_widgetbook.sh`가 고친 카탈로그로 다시 찍은 것이 `widgetbook-pretendard/`입니다.

## 찍지 않는 것

- **앱이 그리지 않는 화면 7개:** `system-push`, `system-share`, `system-purchase`(OS와 스토어), `system-rewarded-ad`, `ad-consent`(광고 SDK와 OS), `system-apple-return`, `system-support`(server가 내주는 웹 페이지). 비교할 우리 그림이 없습니다.
- **시트 상태 4개:** `explain-sheet`와 `evidence-sheet`의 `loading`, `error`. 이유는 `screen_cases.py`의 `NOT_CAPTURED`에 있습니다. 동작은 옮긴 시험으로 확인합니다.
