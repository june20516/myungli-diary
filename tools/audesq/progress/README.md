# AUDESQ 진행 페이지

Sortie가 도는 동안 사용자가 어디까지 왔는지 보는 비공개 아티팩트입니다. 끝난 뒤의 결과는 Debrief(`../report/`)가 맡습니다.

## 만들기와 갱신 (지휘)

```sh
node tools/audesq/progress/build.mjs "$SCRATCH/progress"   # notes.json과 GitHub 기록을 합쳐 index.html을 씀(gh 읽기 3번)
```

그 폴더의 `index.html`을 Claude 아티팩트로 만들고, 다음부터는 같은 slug에 `base_version`으로 갱신합니다. Turn이 바뀌어도 같은 아티팩트를 씁니다. 주소는 Ledger에 남깁니다.

* **때:** H-hour, Ruling이나 병합이 여럿 쌓였을 때, Landed. 급한 일(Uplink 답, 검토, 병합)이 있으면 미룹니다.
* **말:** 경과를 모르는 사람이 읽고 바로 알 말로 씁니다. 용어(Frago, Uplink 등)와 번호를 쓰지 않습니다.

## notes.json (지휘가 씀)

| 칸 | 내용 |
| --- | --- |
| `aq`, `ledger` | Sortie 번호(`AQ9`)와 Ledger Issue 번호 |
| `turn`, `turns` | 몇 번째 Turn인지와 모두 몇 번인지 |
| `goalName` | 만드는 것의 이름 |
| `headline`, `now` | 지금 상태 한 문장, 이어질 일과 사용자가 할 일 |
| `links` | `[글, 주소]` 목록 |
| `units` | 단위마다 한 문장. 적은 단위만 보임 |
| `goals` | `[Endstate 조건, yes 또는 part 또는 no]` 목록. 확인 방법대로 본 것만 `yes` |

체크 목록, Ruling, PR은 라벨 `audesq:AQn`의 Issue와 PR에서 읽습니다.
