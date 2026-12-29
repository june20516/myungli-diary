# 공통 상호작용 (`interaction.json`)

* 근거: [V2 spec](../specs/2026-10-11-components-design.md) §3, 결정 V14
* 모든 컴포넌트는 이 패턴만 씁니다. **명세에 적지 않은 효과는 쓰지 않습니다.** 위젯 라이브러리의 기본 물결 효과, 그림자, 표면 색조, 상태 겹침 색은 끄고 이 패턴을 입힙니다.
* 시간과 곡선은 토큰(`motion.duration.*`, `motion.easing.*`)을 가리킵니다. 구성 요소의 하위 시간(이전 선택 표시, 바깥 덮개)도 토큰입니다. 시간 길이가 아닌 간격(`loading.breathe`의 줄 사이 150ms 어긋남)만 직접 적습니다.

## 패턴

| 패턴 | 쓰임 | 움직임 | 시간 · 곡선 |
| --- | --- | --- | --- |
| `press.ink` 먹 번짐 | 모든 눌림(눌림 패턴은 이것 하나, V61) | 누른 자리에서 가장자리가 부드러운 원형 얼룩이 번집니다(그 컴포넌트 글자색, 알파 0.12). 다 자라면 진한 영역이 가장 먼 모서리까지 닿습니다. 떼면 다 자란 크기의 1.15배까지 번지며 사라집니다 | 자람 `stamp`(520) `seep`, 사라짐 `long`(420) `seep` |
| `appear.seep` 스밈 | 토스트·배너·확인 창·풀이 내용 | 제자리에서 흐림 8px→0, 투명도 0→1 | `medium`(320) `seep` |
| `disappear.seep` | 위의 사라짐 | 흐림 0→8px, 투명도 1→0 | `short`(200) `standard` |
| `select.seep-slide` 스밈 이동 | segmented·탭 선택 표시 | 새 표시가 이전 자리 쪽에서 거리의 15%만큼 미끄러져 들어오며 흐림 6px→0, 크기 0.92→1. 이전 표시는 제자리에서 흐림 0→6px·투명도 1→0·크기 1→1.06(`fade` 280ms) | `select`(340) `seep` |
| `loading.breathe` 먹 숨쉬기 | skeleton, 버튼 처리 중 점 세 개 | 투명도 0.55↔1, 줄마다 150ms씩 어긋남 | `breathe`(1800) `standard` |
| `seal.stamp` 찍고 배어듦 | 도장 찍힘 | ① 0~35%: 크기 1.2→1, 투명도 0→0.55, 흐림 3→1.5px, `stamp-press` ② 35~100%: 투명도 0.55→1, 흐림 1.5→0, `seep` | `stamp`(520) |
| `seal.erase` | 도장 지워짐 | 흐림 0→5px, 투명도 1→0 | `short`(200) `standard` |
| `mark.underline-grow` 펼침 밑줄 | 달력 선택 밑줄 | 가로 크기 0→1, 가운데 기준 | `long`(420) `seep` |
| `page.push` 화면 이동 | 화면 쌓기 이동(앞으로, 뒤로) | 새 화면이 오른쪽에서 24px(`motion.offset.page`) 밀려 들어오며 투명도 0→1. 뒤 화면은 움직이지 않고, 뒤로 가기는 거꾸로. 탭 사이 이동과 시트는 쓰지 않음(결정 V67) | `page`(320) `page`(enter 곡선) |
| `tab.switch` 탭 전환 | 탭 셸 갈래가 바뀌는 이동(탭 바, 알림, 딥링크) | 앞 화면과 새 화면이 겹치며 투명도만 1→0, 0→1. 이동과 크기 변화 없음, 탭 바는 그대로, 도장과 같은 프레임에 시작(결정 V104). 원래 투명도만이라 동작 줄이기에서도 같음 | `short`(200) `standard` |
| `sheet.enter` | 시트 열림 | 아래에서 올라옴. 바깥 덮개 `fade`(280ms) 투명도 | `long`(420) `enter` |
| `sheet.exit` | 시트 닫힘 | 아래로 내려감. 바깥 덮개 `fade`(280ms) 투명도 | `medium`(320) `exit` |
| `sheet.stack` 겹쳐 쌓기 | 시트 깊어짐 | 새 시트가 위에 쌓입니다. 뒤 앱 화면은 크기와 밝기가 그대로(덮개만)이고, 아래 시트는 둥근 윗변과 핸들이 위 시트 위로 14px 보이게 위로 이동만 하며 밝기 0.92가 됩니다. 아래 시트가 이미 더 크면 움직이지 않고 어두워지기만 합니다(결정 V110, V17 개정) | `long`(420) `enter` |
| `unlock.glint` 열림 반짝임 | 열려서 보이게 된 근거와 해석 글자, 광고 제거권 구매 직후 `offer-card` head 문장(한 번, V135) | 글자 기본색 위로 `gradient.unlocked` 띠(글자 상자 너비 30%, 100°)가 왼쪽 밖에서 오른쪽 밖으로 지나갑니다. 띠는 글자 모양 안에만 칠합니다. 열린 내용이 나타난 직후 한 번, 그 뒤 10초마다, 한 시트 안 대상이 함께(결정 V112, 값은 V131, D118 ②) | `glint`(2600, 반짝임 전용, `breathe`와 뗌) `standard`, 간격 10000ms |
| `focus.ring` | 입력 포커스 | 테두리 1px `line` → 2px `action.primary`. 바탕은 바뀌지 않음 | `short`(200) `standard` |

곡선: `seep` (0.2, 0.7, 0.2, 1), `enter` (0.2, 0.8, 0.2, 1), `exit` (0.4, 0, 1, 1), `stamp-press` (0.5, 0, 0.9, 0.6), `standard` (0.4, 0, 0.2, 1).

* `seal.stamp`의 `keyframes`에서 각 프레임의 `easing`은 **그 프레임에 이르는 구간**의 곡선입니다.
* `sheet.stack`의 밝기는 아래 시트 위에 검은 덮개를 겹쳐 냅니다(필터 아님). 움직이는 것은 아래 시트의 세로 이동과 덮개 투명도뿐이고, 뒤 앱 화면은 크기를 바꾸지 않습니다(결정 V110). 위 시트를 닫으면 아래 시트가 제자리로 내려오고 덮개가 걷힙니다. 위 시트가 너무 커서 아래 시트가 올라갈 자리가 없으면(윗변이 위쪽 안전 영역 + 12에 닿음) 위 시트 높이를 열기 전에 줄여 머리 14px를 남기고, 들어가지 않는 내용은 시트 안에서 스크롤합니다(V109). 보이는 머리 띠는 바깥이라 누르면 맨 위 시트 하나만 닫히고(V100), 접근성 트리에서는 뺍니다. 시트 깊이가 최대 2라 보이는 머리는 바로 아래 시트 하나뿐입니다. 위 시트를 끌어 내리는 동안 아래 시트는 끌기 진행률만큼 내려오고 덮개도 그만큼 걷힙니다. 뒤 앱 화면의 덮개는 첫 시트가 깐 농도 그대로이고, 두 번째 시트는 아래 시트에만 덮개(0.08)를 씌웁니다.
* **`unlock.glint`(결정 V112):** 띠 색 멈춤마다 글자 대비가 4.5:1을 넘어(V111) 띠가 지나는 동안에도 글자가 읽힙니다. 여러 줄 문단은 문단 상자 전체를 한 띠가 한 번에 비스듬히 지나갑니다(줄마다 따로 돌리지 않음). 보는 중에 권한이 끝나도(광고 2시간, 광고 제거권 기간 끝) 그 시트는 닫을 때까지 그대로이고 다음에 여는 시트부터 `locked`입니다. 앱이 배경으로 가거나, 시트가 위 시트에 덮이거나, 대상이 화면 밖으로 스크롤되면 멈추고 돌아오면 다음 15초 박자에 다시 지나갑니다. 시트가 닫히면 끝납니다. 동작 줄이기면 빛 대신 요소 `unlock.mark`(구역 제목 그라데이션 글자와 왼쪽 2px 세로선)를 그립니다. 스크린리더는 읽지 않습니다.
* **`unlock.glint` 한 번(`once`, 결정 V135, #1266):** 광고 제거권을 이 화면에서 산 직후 `offer-card` head 문장에 한 번만 지나갑니다. 10초 반복, 멈춤(`pauseWhen`), 닫힘(`stopWhen`) 규칙은 쓰지 않습니다. 동작 줄이기면 반짝임이 없고, 이용 중 표시 `owned`가 이미 `unlock.mark` 모양이라 대신 그릴 것도 없습니다.
* `press.ink`의 얼룩은 컴포넌트 안쪽 별도 층에서만 잘립니다. 컴포넌트 밖으로 나가는 꼬리표('나' 등)는 자르지 않습니다.
* **먹 번짐의 크기(결정 V61):** 반지름은 누른 자리에서 가장 먼 모서리까지 거리 ÷ 0.7입니다. 반지름의 0~0.7은 같은 진하기, 0.7~1은 흐려지는 테라서, 다 자라면 진한 영역이 요소 끝까지 닿고 흐린 테는 요소 밖에서 잘립니다. 가장 먼 모서리 거리를 바깥 반지름으로 쓰면 가장자리 30%가 흐려 끝까지 안 퍼져 보입니다.
* 다 자라기 전(520ms)에 떼도 다 자란 크기까지 이어 자라며 사라집니다. 사라짐의 1.15배는 다 자란 반지름 기준입니다.
* **눌림 범위(V61):** 눌림 표시는 누른 컴포넌트 자신의 경계 안에서만 보입니다. 줄 안의 배지나 칩을 누르면 그 안에만 번지고 줄 전체로 번지지 않습니다. 줄과 그 안 요소가 둘 다 누를 수 있으면 안쪽 요소가 눌림을 가져갑니다.

## 햅틱

의미 있는 순간에만 울립니다. 기기의 시스템 햅틱 설정을 따릅니다.

| 순간 | 세기 |
| --- | --- |
| 선택이 바뀜(segmented, 탭, 체크, 날짜·시간 휠 눈금) | selection |
| 저장·완료(일기 저장, 동의 완료), 반응(좋아요) | light |
| 되돌릴 수 없는 동작 확인(일기 삭제, 계정 삭제) | medium |
| 일반 버튼, 목록 줄, 링크 | 없음 |

## 대체 규칙 (`fallbacks`)

* **동작 줄이기**(기기 설정): 이동·크기·흐림을 빼고 투명도 변화만 남깁니다(`reduceMotion: opacity-only`). `focus.ring`은 바로 바뀝니다(`instant`). `unlock.glint`는 띠를 전혀 그리지 않고 `reduceMotionAlternative`의 요소(`unlock.mark`)로 대신합니다(`replace`, 결정 V112). `sheet.stack`은 아래 시트가 이동 없이 바로 올라간 자리에 놓이고 덮개 투명도만 바뀝니다.
* **투명도 줄이기**: 반투명 탭 바를 불투명 `bg.sheet`로 바꿉니다.
* **저사양 기기**: 흐림은 대상 자신에게만 겁니다(배경 흐림 아님). 프레임이 떨어지면 패턴의 `lowEnd` 값대로 흐림을 뺍니다. app은 저사양 Android에서 한 번 확인합니다.

## Flutter 구현 메모 (참고)

명세는 위젯 이름에 묶이지 않습니다. 아래는 1차 구현(Material 3 위에 토큰을 입힘)의 힌트입니다.

* `press.ink`: Material `InkWell`의 splash를 끄고(`splashFactory: NoSplash`), 누른 좌표를 받아 `RadialGradient`로 칠한 층을 `ClipRRect` 안에 둡니다. 흐림 필터는 쓰지 않습니다. 그라데이션 반지름은 가장 먼 모서리 거리 ÷ 0.7, 색 멈춤은 `[진한 색, 진한 색, 투명]`에 `[0, 0.7, 1]`입니다. 떼는 순간의 자람 값에서 멈추지 않고 다 자란 크기까지 이어 갑니다.
* `appear.seep`·`disappear.seep`·`seal.*`: 대상 자신을 `ImageFiltered(ImageFilter.blur)` + `Opacity`(또는 `FadeTransition`)로 감쌉니다. 배경 흐림(`BackdropFilter`)이 아닙니다.
* `seal.stamp`: `TweenSequence` 두 구간(가중치 35 / 65), 구간마다 `Cubic` 곡선.
* `select.seep-slide`: 이전·새 표시를 따로 그려, 새 표시는 `SlideTransition`(거리의 15%) + 흐림 + 크기, 이전 표시는 제자리 흐림 + 크기 + 투명도.
* `page.push`: 앱의 `PageRoute` 전환 하나(`PageTransitionsTheme`에 두 플랫폼 같은 builder)로, 새 화면을 `SlideTransition`(24px) + `FadeTransition`으로 감쌉니다. 이전 화면에는 secondary 애니메이션을 주지 않습니다. iOS 가장자리 밀어 뒤로 가기 제스처는 남깁니다.
* `tab.switch`: 탭 갈래 화면(`StatefulShellRoute` 같은 탭 셸)에서 앞 화면과 새 화면을 겹쳐 두고 각각 `FadeTransition`(앞 1→0, 새 0→1, 200ms standard)으로 감쌉니다. 탭 바는 셸 바깥이라 움직이지 않습니다. 각 탭의 화면 상태(스크롤 위치 등)는 지금처럼 유지합니다. 전환 중에는 새 화면만 터치를 받고 앞 화면은 스크린리더에서도 숨깁니다. 전환 중에 다른 탭을 누르면 지금 투명도에서 멈추고 새로 누른 탭이 아닌 보이는 화면들을 0으로, 새로 누른 탭 화면은 이미 보이던 화면이면 지금 투명도에서 1로(앞 탭으로 돌아갈 때 깜빡임 방지), 안 보이던 화면이면 0에서 1로 다시 200ms 돌립니다(app A122, #969). 알림이나 딥링크로 다른 탭 화면에 갈 때도 같은 전환입니다(사용자 결정 2026-11-10). 같은 탭을 다시 누르면 무시합니다.
* `sheet.stack`: 새 시트는 새 route. 아래 시트는 `Transform.translate`(세로)와 덮개 투명도만 바꿉니다(높이와 크기를 움직이지 않음). 뒤 앱 화면에는 변환을 주지 않습니다(V110). 올릴 거리는 위 시트 높이를 안 뒤 정합니다.
* `unlock.glint`: 글자 위젯을 `ShaderMask`(`BlendMode.srcATop`)로 감싸 `LinearGradient`(멈춤 `[기본색, 띠 색 셋, 기본색]`)의 위치를 `AnimationController`(2600ms, 10초 `Timer` 박자, V131)로 옮깁니다. 한 시트의 대상은 컨트롤러 하나를 함께 씁니다. `TickerMode`로 화면 밖이나 덮인 시트에서는 멈춥니다.
* 반투명 탭 바: `BackdropFilter`(탭 바 뒤 흐림)는 이 한 곳에만 씁니다.
* 동작 줄이기: `MediaQuery.disableAnimations`, 투명도 줄이기: 플랫폼 접근성 설정(iOS `UIAccessibility.isReduceTransparencyEnabled`).
* 햅틱: `HapticFeedback.selectionClick` / `lightImpact` / `mediumImpact`.

## RN 구현 메모 (참고)

react-native-reanimated 4.7.1, react-native-gesture-handler 3.3, `@gorhom/bottom-sheet` 5.2.14, react-native-svg 15.16.0, phosphor-react-native 3.0.6 기준입니다(RN 이전 계획 "1단계 결과" 1-10). RN 0.88.2와 위 패키지의 소스, 문서를 읽고 적었고(2026-12-22) 기기에서 돌려 보지는 않았습니다. 기기에서 확인된 것은 1-10 항목뿐이고, 방법 자체가 될지 모르는 것은 "확인 필요"로 적습니다. 값과 모습은 위 명세와 Flutter 앱이 기준이고, 라이브러리를 더 고르는 것은 app이 정합니다.

* **흐림(먼저 정할 것):** RN 스타일 `filter: [{ blur }]`만으로는 명세를 다 그리지 못합니다.
  * iOS: 기본으로 그려지지 않습니다. SwiftUI로 그리는 구현이 있지만 실험 플래그 `enableSwiftUIBasedFilters`(기본 `false`) 뒤에 있습니다.
  * Android: 12(API 31) 이상에서만 그려집니다. 앱은 Android 7부터 지원합니다. 0.5 이하 값은 흐림 없음으로 처리됩니다.
  * 쓰는 자리: 움직임(`appear.seep`, `disappear.seep`, `select.seep-slide`, `seal.*`)과 멈춘 흐림(`lock.veil` 본문 6px, `time-picker` 모름 휠 1.5px). Flutter `ImageFiltered`는 두 플랫폼 모두에서 그리므로, 빼면 그림 차이로 남습니다(계획 M15).
  * 후보(확인 필요): iOS는 위 플래그를 켜기, Android 11 이하까지는 `@shopify/react-native-skia`나 로컬 모듈로 대상 자신을 흐리기. `expo-blur`는 뒤 배경을 흐리는 것이라 이 자리에 맞지 않습니다.
  * `lowEnd`는 프레임이 떨어지는 기기를 위한 값이지, 플랫폼이 흐림을 못 그릴 때 쓰는 값이 아닙니다. 어떤 방법으로도 맞출 수 없는 자리가 나오면 흐림을 빼지 말고 design에 알려 주세요.
  * `filter`를 준 요소는 경계 밖 자식이 잘립니다(RN 문서: `overflow: hidden`과 같음).
* `press.ink`: Android `android_ripple`과 누름 투명도를 끕니다. `Pressable`의 누른 좌표(`locationX`, `locationY`)에 `backgroundImage`의 `radial-gradient`(멈춤 `진한 색 0%, 진한 색 70%, 투명 100%`)를 칠한 원을 두고 크기를 키웁니다. 원은 `overflow: "hidden"`과 컴포넌트 반경을 가진 별도 층 안에 두어 꼬리표는 자르지 않습니다. 투명 쪽 멈춤은 `transparent`가 아니라 같은 색의 알파 0으로 적습니다. 떼도 다 자란 크기까지 이어 가는 규칙은 같습니다.
* 시간과 곡선: `withTiming(값, { duration, easing: Easing.bezier(x1, y1, x2, y2) })`에 토큰 값을 넣습니다. 기본 곡선과 spring은 쓰지 않습니다.
* `seal.stamp`: `withSequence`로 두 구간(520ms의 35%, 65%), 구간마다 그 프레임의 `easing`.
* `select.seep-slide`: 이전 표시와 새 표시를 따로 그립니다(Flutter와 같음).
* `loading.breathe`: 1800ms는 한 방향(0.55→1) 시간이고 왕복은 3600ms입니다. 돌아올 때는 곡선을 거꾸로 되짚습니다(Flutter `repeat(reverse: true)`). `withRepeat(..., -1, true)`에 곡선을 주면 돌아올 때도 곡선을 처음부터 쓰므로, 진행 값은 `Easing.linear`로 0↔1을 오가게 하고 투명도를 구할 때 곡선을 씌웁니다. 줄 사이 150ms는 한 진행 값에서 위상만 늦춰 냅니다.
* `page.push`: native stack의 기본 전환은 OS마다 다르고 24px 이동을 줄 수 없어 맞지 않습니다. 24px + 투명도 전환을 직접 정할 수 있는 쌓기(JS stack의 `cardStyleInterpolator` 등)를 쓰고, 이전 화면은 움직이지 않게 합니다. iOS 가장자리 밀어 뒤로 가기는 남깁니다.
* `tab.switch`: 탭 화면을 떼지 않고 겹쳐 두고 투명도만 200ms standard로 바꿉니다. 전환 중 앞 화면은 `pointerEvents="none"`이고 스크린리더에서 숨깁니다(아래 "숨기기"). 전환 중 다른 탭을 누를 때의 규칙은 Flutter 메모와 같습니다.
* `sheet.enter`·`sheet.exit`: 바텀시트의 `animationConfigs`에 시간과 곡선을 주고, 닫힘은 `dismiss`에 따로 줍니다(열림 420 `enter`, 닫힘 320 `exit`). 덮개 투명도는 시트 위치에 묶지 않고 280ms로 따로 움직입니다. `sheet.stack` 설정은 `frame.md` "sheet"의 힌트입니다.
* `unlock.glint`: 글자 모양 안에만 칠해야 하므로 글자를 마스크로 쓰고(`@react-native-masked-view/masked-view` 같은 마스크, 확인 필요) 그 안에서 `linear-gradient` 띠를 `translateX`로 옮깁니다. react-native-svg의 글자는 줄바꿈과 글자 배율을 직접 맞춰야 해서 문단에는 맞지 않습니다. 한 시트의 대상은 shared value 하나를 함께 쓰고, 가려지거나 화면 밖이거나 앱이 배경이면 멈춥니다. 마스크 안 글자가 두 번 읽히지 않게 한쪽을 숨깁니다.
* 반투명 탭 바: 뒤 배경 흐림은 이 한 곳(광고 배너 포함)에만 씁니다. `expo-blur`는 Android에서 기본 방법이 `none`(흐림 없이 반투명)이라 `blurMethod`와 `BlurTargetView`(흐릴 내용을 감쌈)를 따로 주어야 하고, `tint` 색이 덧칠되고 세기가 1~100이라 명세의 흐림 20px, 바탕 `bar.bg`와 같게 보이는지 기준 그림으로 맞춥니다.
* 동작 줄이기: `useReducedMotion()`(앱 시작 때 값)이나 `AccessibilityInfo`의 `reduceMotionChanged`. reanimated의 기본 처리(`ReduceMotion.System`)는 움직임을 건너뛰고 끝 값으로 바로 가서 명세의 "투명도 변화만 남김"과 다릅니다. 투명도 움직임에는 `ReduceMotion.Never`를 주고, 이동, 크기, 흐림은 직접 뺍니다. 바텀시트는 `overrideReduceMotion`이 따로 있습니다.
* 투명도 줄이기: `AccessibilityInfo.isReduceTransparencyEnabled()`와 `reduceTransparencyChanged`(iOS만).
* 숨기기: 스크린리더에서 빼는 자리(장식, 흐린 자리값, 덮인 화면)는 iOS `accessibilityElementsHidden`, Android `importantForAccessibility="no-hide-descendants"`를 함께 씁니다.
* 햅틱: `expo-haptics`의 `selectionAsync()` / `impactAsync(Light)` / `impactAsync(Medium)`.
