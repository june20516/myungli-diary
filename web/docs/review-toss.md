# 토스판 리포트를 통째로 읽어 보기 (AQ13 T2, T8)

견본마다 읽을 글과 볼 그림을 뽑습니다. 통과와 실패를 가르는 검사가 아니라, 사람이나 에이전트가 읽어 보는 자료입니다.

```bash
# web/에서. 견본을 적지 않으면 모두 뽑습니다.
pnpm --filter toss review
pnpm --filter toss review busy overlap
```

결과는 `web/.local/toss-review/`에 있고 저장소에 넣지 않습니다. 견본의 이름은 `toss/preview/report-kinds.ts`입니다.

| 파일 | 내용 |
| --- | --- |
| `<견본>-story.txt` | 첫머리의 장면마다 낭독기에 드러나는 차례와 이름 |
| `<견본>-report.txt` | 본문 전체. 이어서 열두 달의 나머지 달을 눌러 나온 것 |
| `<견본>-<항목>.png` | 항목 띠에 있는 항목마다 한 장(`glance`, `days`, `year`, `topics`, `months`, `calendar`). 폭 390, 두 배 크기. 따라다니는 항목 띠는 숨기고 찍음. 특별한 날이 없는 견본에는 `days`가 없음 |

* 글은 Playwright의 `ariaSnapshot`입니다. 접근성 구조(차례, 역할, 이름)를 보여 줄 뿐, **실제 낭독기가 소리 내는 말과 쉬는 곳은 아닙니다.** 그것은 실기기에서 듣습니다.
* 오늘 날짜에 따라 지나간 날의 표시가 달라집니다.
* 브라우저는 `127.0.0.1`만 부릅니다.
