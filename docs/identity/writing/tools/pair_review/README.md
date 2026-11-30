# 결과 쌍 한 줄 검토 도구

셀프 테스트 결과 쌍 한 줄을 구간별로 검토하는 비공개 페이지(`index.html`)와 그 데이터를 만드는 스크립트(`build.py`)입니다. 진행과 방향은 [`guide/social-pair-lines.md`](../../guide/social-pair-lines.md)에 있습니다. 첫 사용은 라운드 R52(신년 취미 1,225쌍)입니다.

## 페이지가 하는 일
* 구간 탭(첫 결과 기준), 결과로 걸러 보기, 줄에서 찾기
* 쌍마다 두 결과 이름표, 유형, 줄과 글자 수(상한 넘으면 표시), 씨앗(`idea`), 사실 확인 필요(`unsure`)
* 앞 검토 흔적(`prev`): 이전 문장, 남긴 메모, 반영 방식. 앞 구간 탭은 손댄 줄만 먼저 보임
* 다른 시도(`alt`)로 바꾸기, 직접 고치기와 메모. 저장은 artifact 저장소(db) 컬렉션 `data.collection`의 `p<쌍 번호>` 문서(`text`, `note`, `useAlt`, `a`, `b`)
* 범주 이름(`itemLabel`), 제목(`title`), 글자 수 상한(`maxLen`)은 데이터에서 받습니다

## 데이터 만들기
저장소 루트에서 실행합니다. 작업 파일은 저장소 밖(세션 임시 폴더나 `$MYUNGLI_LOCAL_DIR/writing/`)에 둡니다.

```bash
T=docs/identity/writing/tools/pair_review
# 1. 브리프 재료 JSON(결과 목록, cases, pairs)이나 mlw 생성물에서 첫 데이터
python3 $T/build.py init materials.json --item-label 취미 --title "친구와 나 한 줄, 구간별 검토" \
  --collection pairs-r1 --direction direction.md --out work/data.json
# 2. 줄을 채우거나 고친 overlay를 합침: [{"i", "line", "case"?, "alt"?, "unsure"?, "prev": {"kind", "note"?}}]
#    prev.kind: note(메모 보고 새로 씀), text(직접 고친 문장), alt(고른 다른 시도), long(글자 수 넘어 줄임),
#    same(같은 꼴이라 함께 고침), keep(그대로 둠), final(마지막 점검)
python3 $T/build.py apply work/data.json overlay.json --collection pairs-r2 --current 2 \
  --status "1=검토 끝, 반영함" --status "2=검토할 차례" --clear-prev --out work/data.json
# 3. 원고용 반환 형식
python3 $T/build.py export work/data.json --out work/pairs.json
```

명령마다 끝에 공통 검사(글자 수, D93 글자, 점수 말, 끝 문장부호, 같은 줄)를 출력하고, 문제가 있으면 종료 코드 1입니다.

## 페이지 올리기와 의견 읽기(claude-artifacts)
1. `index.html`과 `data.json`을 한 artifact로 올립니다(`publish_files`, 처음이면 `guide`의 pages 주제를 먼저 읽음). db 능력은 주인만 읽고 쓰는 규칙(`read: owner`, `write: owner`)으로 선언합니다.
2. 사용자가 구간을 마쳤다고 하면 `db_list`로 그 회차 컬렉션을 읽습니다. `text`는 직접 고친 문장(잠가 둘 줄), `note`는 메모, `useAlt`는 다른 시도 선택입니다.
3. 회차마다 컬렉션 이름을 바꿉니다(`pairs-r2`, `pairs-r3`). 앞 회차 의견이 다음 화면에 섞이지 않습니다.
