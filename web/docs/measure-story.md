# 토스판 첫머리의 끊김 재기 (AQ9 E13)

로컬 안드로이드 에뮬레이터의 Chrome에서 첫머리를 끝까지 넘기며, 화면이 새로 그려진 간격을 잽니다. **실제 저사양 기기와 토스 앱의 값이 아닙니다.** 에뮬레이터는 Mac의 GPU로 그리므로 GPU가 느린 기기의 끊김은 보이지 않습니다. 실기기는 [출시 점검표](toss-release-checklist.md)의 "등록 뒤 확인"입니다.

```bash
# 1. 시험 화면을 만들고 로컬에 띄움 (web/에서)
SOCIAL_ORIGIN=http://127.0.0.1:47296 pnpm --filter toss build:preview
python3 -m http.server 47296 --bind 127.0.0.1 --directory social/dist

# 2. 다른 터미널에서 에뮬레이터를 읽기 전용으로 켜고, 바깥 네트워크를 끊음
~/Library/Android/sdk/emulator/emulator -avd <이름> -read-only -no-window -no-snapshot -port 5584 -gpu host
adb -s emulator-5584 shell cmd connectivity airplane-mode enable
adb -s emulator-5584 reverse tcp:47296 tcp:47296

# 3. 재기
node toss/scripts/measure-story.ts

# 4. 끄기
adb -s emulator-5584 emu kill
```

* **볼 것:** `95%(ms)`가 16.7이면 초당 60장입니다. `느린 장(%)`은 34ms를 넘긴 장(초당 30장보다 느림)의 비율입니다. CPU를 1/4, 1/6로 늦춘 값도 함께 냅니다.
* 에뮬레이터가 WebGL을 주지 않으면 브라우저를 새로 켜서 다섯 번까지 다시 합니다. 그래도 안 되면 값을 내지 않고 실패합니다.
* 결과에는 기기, 안드로이드, Chrome의 판과 함께 돌린 다른 일이 있었는지를 적습니다.
* `-gpu swiftshader_indirect`로 켜면 GPU 없이 그리는 나쁜 쪽 끝의 값이 나옵니다. 같은 조건에서도 10%p쯤 오르내리니 두 번 넘게 잽니다.

| 2026-12-30, Android 14, Chrome 113 | 가운데 | 95% | 느린 장 |
| --- | --- | --- | --- |
| GPU (#2025) | 16.7ms | 16.7ms | 1% 이하 |
| GPU 없음, 양에 CSS 그림자(#2025), 한 번 | 33~50ms | 150~167ms | 46~57% |
| GPU 없음, 그림자를 그림 파일에 넣음(#2026), 두 번 | 33~50ms | 100~167ms | 36~52% |

GPU가 없을 때 남은 느림은 스티커가 움직이는 데서 옵니다. 스티커를 숨기면 느린 장이 0%였습니다(WebGL을 받지 못해 막도 멈춘 상태로 잰 값).
