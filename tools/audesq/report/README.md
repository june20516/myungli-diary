# AUDESQ 결과 페이지

추적 Issue와 GitHub 기록을 모아 비공개 아티팩트로 게시합니다. 진행 중에도 다시 게시해 지금까지를 볼 수 있습니다.

## 만들기와 게시 (지휘)

```sh
node tools/audesq/report/collect.mjs AQ1 "$SCRATCH/audesq-AQ1"   # data.json과 index.html을 씀(gh 읽기만)
```

그 폴더의 `index.html`과 `data.json`을 Claude 아티팩트로 게시합니다(`publish_files`, 처음에는 새로, 다음부터는 같은 slug에 `base_version`). 첫 게시 뒤 아티팩트 주소를 추적 Issue에 코멘트로 남깁니다.

## 페이지가 읽는 것

| 내용 | 출처 |
| --- | --- |
| 최초 설정과 확인 방법 | 추적 Issue 본문 |
| 시작과 완료 시각 | 추적 Issue의 `<!-- audesq-start -->`, `<!-- audesq-end -->` 코멘트(없으면 Issue 생성과 닫힘 시각) |
| 결정 | 추적 Issue의 `<!-- audesq-decision -->` 코멘트(형식은 `../README.md` §5) |
| Issue와 PR | 라벨 `audesq:AQn`. 단위는 Issue의 `to:` 라벨, PR의 브랜치 앞머리 |
| 검사 시간 | PR 마지막 커밋 검사들의 처음 시작부터 마지막 끝까지 |

## 그림

* 그래프: Cytoscape.js 3.30.4(cdnjs), ELK 0.8.2와 cytoscape-elk 2.2.0(jsDelivr). Mermaid는 가독성 때문에 쓰지 않습니다.
* 시간 축 보기: 가로는 시각, 세로는 단위 노선. 인과 보기: 원인, 닫음, 답함, 관련 화살표만으로 ELK layered 배치.
* 결정은 마름모이고 테두리 색이 최초 대비(타협 빨강, 개선 초록, 구체화 파랑), 취향 결정은 안을 연보라로 채웁니다.
