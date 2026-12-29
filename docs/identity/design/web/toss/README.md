# 신년 리포트 토스판 화면 (#1907, D164)

토스 앱 안에서 여는 신년 리포트의 화면 명세입니다. 받는 쪽은 web(구현), writing(문구), 지휘(IA)입니다.

| 파일 | 내용 |
| --- | --- |
| [`screens.json`](screens.json) | 화면 11개. IA 형식 그대로라 지휘가 `docs/ia/toss.json`으로 옮깁니다 |
| [`slots.json`](slots.json) | 글 자리의 사실(글자 스타일, 폭, 줄 수)과 화면마다 자세한 상태, 계산한 상한 |
| [`slots.md`](slots.md) | 위 둘을 합친 표. writing은 이것을 보고 씁니다 |

세 파일이 맞는지는 `python3 docs/identity/design/tools/toss_slots.py`로 봅니다. 고치면 `--write`를 붙입니다.

## 오가는 길

```mermaid
flowchart LR
  home[toss-home] -->|새로 보기, 이어서 만들기| birth[toss-birth]
  birth <--> city[toss-city]
  birth -->|같은 사주 있음| same[toss-same]
  birth -->|없음| confirm[toss-confirm]
  same -->|그래도 새로 사기| confirm
  same -->|이미 산 것 보기| report[toss-report]
  confirm -->|결제 성공, 티켓| making[toss-making]
  confirm -->|끝을 확인하지 못함| order[toss-order]
  order -->|티켓이 생김| making
  making -->|완성| report
  making -->|나가서 기다리기| list[toss-list]
  home --> list
  home --> report
  list --> report
  list --> making
  report --> save[toss-save]
  report --> delete[toss-delete]
  list --> delete
```

* 뒤로 가기는 토스 내비게이션 바의 것만 씁니다. 화면 안에 뒤로 가기를 그리지 않습니다. 결제가 끝나면 입력, 확인, 결제 확인 화면은 이동 기록에서 빼서, 만드는 중과 리포트에서 뒤로 가면 목록이나 첫 화면입니다.
* 들어오자마자 뜨는 시트, 뒤로 가기를 막는 창은 없습니다. 시트와 창(`toss-city`, `toss-save`, `toss-delete`)은 버튼을 눌렀을 때만 열리고 글자로 된 닫기가 있습니다.
* 결제를 취소하면 `toss-confirm`으로 말없이 돌아옵니다. 결제됐을 수 있을 때만 `toss-order`로 가고, 거기에는 결제 버튼이 없습니다.

## 정한 것

* **입력은 한 화면입니다.** 이름, 생년월일, 시간, 성별을 숫자 키패드와 두 칸 고르기로 받습니다. 앱처럼 한 단계씩 나누면 가족의 사주로 거듭 살 때마다 네 화면을 지나야 합니다. 넣은 숫자는 바로 아래에 날짜와 오전, 오후로 되풀이해 보입니다.
* **태어난 곳은 넣지 않아도 됩니다.** 넣지 않으면 한국 표준으로 계산합니다.
* **리포트는 한 번에 이어 읽습니다.** 위에 항목 띠(한 해, 주제, 열두 달, 달력, 특별한 날)를 붙여 건너뜁니다. 항목마다 넘기면 열두 달과 달력을 견주기 어렵고, 다 읽었는지 알기 어렵습니다. 열두 달은 지금 달만 펼친 카드이고 모두 펼칠 수 있습니다.
* **누를 수 있는 것은 모두 글자로 알립니다.** 이름표 없는 아이콘 버튼은 없습니다.

## 글 자리 읽는 법

* **상한(`max`)은 폭 320에서 한글로만 채울 때의 글자 수**이고 띄어쓰기를 셉니다. `채움`(이름 10자, 날짜 등)은 이미 뺐으므로 채움 자리를 뺀 고정 글만 셉니다.
* **화면은 글을 자르지 않습니다.** 말줄임이 없고, 글자 확대 200%에서는 줄이 늘어납니다. 버튼과 칸은 높이를 고정하지 않고 최소 높이만 둡니다. 두 칸 고르기와 나란한 버튼은 한 줄에 들어가지 않으면 위아래로 쌓습니다.
* 부를 이름은 열 글자까지로 잡았습니다. server #1918 계약의 상한이 다르면 `fill.name`을 고쳐 다시 계산합니다.
* 여러 항목이 쓰는 자리는 개수를 함께 적었습니다. 항목마다 상한은 같습니다.
* `toss-report`에서 "리포트 문장"은 server가 주는 글, "화면 문구"는 web이 가진 글입니다.
* 글자 스타일은 디자인 토큰입니다. 토큰에 없는 둘은 `slots.json`의 `localTypes`에 있습니다: `toss.hero`(고운돋움 30, 첫 장 제목), `toss.input`(Pretendard 17, 입력 칸. 앱 `text-field`와 같은 크기).

화면마다 배치와 모습은 다음 PR부터 이 문서에 더합니다.
