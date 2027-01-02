# AUDESQ Debrief

Ledger와 GitHub 기록을 모아 비공개 아티팩트로 게시합니다. 진행 중에도 다시 게시해 지금까지를 볼 수 있습니다.

## 만들기와 게시 (지휘)

```sh
node tools/audesq/report/collect.mjs AQ1 "$SCRATCH/audesq-AQ1"   # data.json과 index.html을 씀(gh 읽기만)
```

그 폴더의 `index.html`과 `data.json`을 Claude 아티팩트로 게시합니다(`publish_files`, 처음에는 새로, 다음부터는 같은 slug에 `base_version`). 첫 게시 뒤 아티팩트 주소를 Ledger에 코멘트로 남깁니다.

**게시한 주소를 직접 열어 확인한 뒤에 사용자에게 알립니다.** 제목이 Ledger의 제목이고, Ruling 표와 그래프가 보여야 합니다. 번호가 없는 Ruling이 있으면 `collect.mjs`가 그 코멘트의 주소를 알리고 멈춥니다. 코멘트를 형식대로 고친 뒤 다시 모읍니다.

## 페이지가 읽는 것

| 내용 | 출처 |
| --- | --- |
| Charter와 Endstate 확인 방법 | Ledger 본문 |
| H-hour와 Landed 시각 | Ledger의 `<!-- audesq-h-hour -->`, `<!-- audesq-landed -->` 코멘트(없으면 Ledger 생성과 닫힘 시각) |
| Landed 기록(확인 결과, 남길 것) | Ledger의 `<!-- audesq-landed -->` 코멘트 본문 |
| Ruling | Ledger의 `<!-- audesq-ruling -->` 코멘트(형식은 `../README.md` §5) |
| Issue와 PR | 라벨 `audesq:AQn`(Ledger 제외). 단위는 Issue의 `to:` 라벨, PR의 브랜치 앞머리 |
| 검사 시간 | PR 마지막 커밋 검사들의 처음 시작부터 마지막 끝까지 |

## 그림

* 그래프: Cytoscape.js 3.30.4(cdnjs), ELK 0.8.2와 cytoscape-elk 2.2.0(jsDelivr). Mermaid는 가독성 때문에 쓰지 않습니다.
* 시간 축 보기: 가로는 시각, 세로는 단위 노선. 인과 보기: 원인, 닫음, 답함, 관련 화살표만으로 ELK layered 배치.
* Ruling은 마름모이고 테두리 색이 Deviation(Concession 빨강, Upgrade 초록, Sharpening 파랑), Palate는 안을 연보라로 채웁니다.
