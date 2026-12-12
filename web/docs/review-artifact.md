# 문장 검토 도구 artifact (#1622, D153 ⑥)

셀프 테스트 v2 두 퀴즈(`new-year-resolution-v2`, `new-year-hobby-v2`)의 화면 문장을 상태별 실제 화면으로 띄우고, 문장마다 고침, 재생성, 피드백 요청을 남기는 도구입니다. 본판은 claude.ai artifact이고 요청은 그 artifact의 DB에 쌓입니다. staging `social.staging.myungli-diary.app/review/`와 로컬 빌드에도 같은 도구가 있고(요청은 그 브라우저 localStorage), prod 빌드에는 없습니다(`check-dist`가 막음).

| 항목 | 값 |
| --- | --- |
| artifact | https://claude.ai/artifact/CHbcTzPtokeemuMwWzD8wA (비공개, 공유는 사용자가 공유 메뉴에서) |
| slug | `5b65c172-bc06-45df-b236-446146837951` |
| DB | 선언 `{"db": {}}`, 컬렉션 `review-requests` |
| 코드 | 변환 `social/src/review/artifact.ts`, 빌드 `social/scripts/review-artifact.ts`, 저장 `social/src/review/store.ts`, 화면 `social/src/review/harness.ts`, 짝 문장 목록 `social/src/review/pair-view.ts`, 요청 자취와 보기 `social/src/review/trail.ts`, `trail-view.ts` |
| 검사 | 단위 `social/test/review-artifact.test.ts`, `review-store.test.ts`, `review-pair-list.test.ts`, `review-trail.test.ts`, e2e `e2e/review-artifact.spec.ts`(artifact 흉내 서버 `e2e/artifact-server.ts`, 47297) |

## 요청 문서
요청 하나가 문서 하나입니다. 생년월일은 저장하지 않습니다(내 결과 상태를 만들 때 쓰는 생년월일은 iframe 안 페이지 메모리에만 있음).

| 필드 | 뜻 |
| --- | --- |
| `testId` | `new-year-resolution-v2` 또는 `new-year-hobby-v2` |
| `state` | 검토 상태 id(`start`, `q1`~, `birth`, `result-default`, `result-mine-match` 등, `social/src/review/plan.ts`) |
| `resultId` | 결과지 상태면 결과 id, 아니면 `null` |
| `key` | 원고 키(writing 생성물 경로, 예 `ui.startYear`, `results.hiking.title`) |
| `kind` | `edit`(고침), `regen`(재생성), `feedback`(피드백) |
| `original`, `text`, `memo` | 화면 문장, 고친 문장, 메모 |
| `createdAt` | 작성 시각(ISO, UTC) |
| `status` | `open`(처리 전), `done`(처리함) |

## 빌드와 게시
`web/`에서 합니다. 원고가 바뀌면 다시 빌드해 다시 게시합니다.

1. `WEB_ORIGIN=http://127.0.0.1:47291 SOCIAL_ORIGIN=http://127.0.0.1:47296 pnpm --filter social build:review-artifact`  
   staging, 로컬 origin 빌드여야 검토 도구가 있습니다(prod origin이면 스크립트가 멈춤). `pnpm e2e:build`도 같은 폴더를 만듭니다.
2. 산출물은 `web/.local/review-artifact/`(git 밖, 약 250개), 게시 목록은 `web/.local/review-artifact-batches.json`입니다. 한 묶음이 `publish_files` 한 번(256개 이하)입니다.
3. 게시: `publish_files`에 slug, `base_version`(`get_artifact`의 version)을 줍니다.
   * 바뀐 파일이 적으면(검토 도구만 고침 등) `list_files`의 sha256과 로컬 `shasum -a 256`을 비교해 바뀐 파일만 기본 `patch`로 보내고, 이름이 바뀌어 안 쓰는 옛 파일은 `remove`로 지웁니다.
   * 원고처럼 많이 바뀌면 `mode: "replace"`로 묶음의 `files`를 통째로 보냅니다. 묶음이 둘 이상이면 첫 묶음만 `replace`, 나머지는 `patch`입니다.
4. 게시 뒤 `read_declaration`으로 `db`가 남았는지 보고, 없으면 `declare_capabilities`로 `{"db": {}}`를 다시 선언합니다. DB 문서는 게시와 상관없이 남습니다.
5. 게시 결과의 version을 Issue나 PR에 적습니다.

artifact 서버의 제약과 대응(빌드가 처리):
* 파일이 `https://<slug>.frame.claudeusercontent.com/_f/<게시 버전>/` 아래에서 열려 `/`로 시작하는 주소가 깨집니다. 페이지마다 머리 맨 앞에 뿌리를 가리키는 `<base>`(transition persist)와 뿌리 경로 전역값(`config/routes.ts`의 `siteRoot()`)을 넣고 HTML 안 주소를 뿌리 기준으로 바꿉니다.
* `_`로 시작하는 이름은 서버 몫이라 `_astro/`는 `assets/`로, `_`로 시작하는 파일은 `x-`로 바꿉니다.
* 페이지별 첫 화면 글꼴 부분 집합은 빼고 전체 글꼴만 담습니다(같은 글꼴이라 화면은 같음).
* 참여 집계 API(`/v1/`)는 막혀 숫자 칸은 그리지 않습니다.

## 저장 위치
페이지가 `claude.use("db")`를 받으면 artifact DB, `claude`가 없거나 15초 안에 DB를 못 받으면 이 브라우저 localStorage(`myungli-review:<testId>`)에 둡니다. 모은 요청 칸 위에 "저장 위치: artifact DB(Claude가 읽음)" 또는 "저장 위치: 이 브라우저"로 보입니다. DB 모드에서는 요청마다 빼기만 있고 모두 지우기는 없습니다.

## 생년월일 있음 상태(#1639)
생년월일은 페이지 메모리에만 있어 결과로 갈 때 ClientRouter 대신 일반 이동이 되면 사라집니다. artifact 안에서는 결과 HTML을 fetch로 받지 못해 일반 이동이 되었고, 그래서 생년월일 있음 상태가 생년월일 없는 결과지로 그려졌습니다. harness는 결과지가 생년월일 없이 열리면 결과지의 생년월일 칸에 같은 날짜를 넣어 다시 판정합니다(같은 답과 생년월일이라 같은 결과). e2e는 결과 HTML fetch를 막은 경우와 아닌 경우 모두 상태 이름에 맞는 칸(사주 칸, 일치 또는 둘 추천, 이유 문구)을 단언합니다.

## 요청 자취와 보기(AQ6)
요청이 있는 줄마다 세 칸을 한 줄에 보입니다. 다시 검토할 때 무엇을 요청했고 지금 어떻게 바뀌었는지 한눈에 보려는 것입니다.

| 칸 | 내용 |
| --- | --- |
| 이전 | 그 줄의 첫 요청을 남길 때 화면 문장(`original`) |
| 요청 | 그 줄의 요청 전부, 작성 시각 순. 종류, "처리 전" 또는 "처리됨"(`status`), 시각, 고친 문장, 메모. 앞 요청을 반영한 뒤 다시 남긴 요청이면 "그때 문장"도 |
| 지금 | 지금 문장. 화면 문장 목록은 화면에서 읽은 글, 짝 문장 목록은 원고 짝 문장, 모은 요청 칸은 원고 문장(치환 자리는 틀 그대로). 머리 표시는 "바뀜", "그대로"(이전 문장이 지금 원고에 그대로 들어맞음, 붉게), "원고에 없음" |

* 줄은 원고 키로 찾습니다. 쉼표로 이어 저장한 키(같은 문장이 여러 키)는 키 하나로도 걸립니다. 상태가 달라도 같은 키면 같은 줄입니다.
* 위 막대의 "보기"가 화면 문장 목록과 짝 문장 목록에 함께 걸립니다. "조치한 것만"(기본, 요청이 있는 줄), "전체", "요청 없는 것만". 짝 문장 목록의 예전 "요청 없는 것만" 칸은 이 보기로 옮겼습니다(거르기 수는 그대로). 요청을 넣은 직후에는 보던 줄이 사라지지 않고, 보기나 상태를 다시 고를 때 반영합니다.
* 모은 요청 칸은 저장한 키별로 묶어 같은 세 칸을 보이고, 요청마다 빼기가 있습니다.

## 친구와 나 칸 짝 고르기
신년 취미의 "내 결과, 친구 링크로 와서 풂" 상태를 고르면 "친구 결과" 칸과 이전, 다음 버튼이 보입니다. 기본은 내 결과와 다른 첫 결과이고, 내 결과와 같은 결과(자기 자신과의 짝)도 고를 수 있습니다. 상태를 연 뒤 친구 결과를 바꾸면 그 짝으로 다시 그립니다. 요청 문서는 그대로이고, 짝 문장의 `key`가 `pairs[a|b].line`이라 짝이 구분됩니다(짝 문장 1,225개가 모두 달라 키 하나로만 찾아짐, `review-copy-index.test.ts`).

## 짝 문장 목록(빠른 검토)
신년 취미 검토 화면 위 막대의 "짝 문장 목록(빠른 검토)" 버튼으로 엽니다(짝 문장이 없는 신년 목표에는 버튼이 없음). 화면 흐름(답 고르기, 결과 그리기)을 타지 않고 원고 `pairs[]`의 짝 문장 1,225개를 표로 보입니다. 짝 문장에는 치환 자리와 빗금이 없어 화면 글이 원고 값 그대로입니다(`review-pair-list.test.ts`가 대조).

* 행: 내 결과 이름, 친구 결과 이름, 짝 문장, 요청 표시(예 `요청 2: 고침 1, 피드백 1 (처리됨 1)`), "요청", "화면으로 보기". 내 결과별로 묶습니다.
* 거르기: "내 결과"(전체 또는 결과 하나), 위 막대의 "보기", 검색(문장과 결과 이름, 빈칸 무시). 요청이 있는 짝은 문장 칸에 이전, 요청, 지금 자취를 보입니다. 전체는 짝마다 한 행이고 내 결과는 원고의 `a`, 결과 하나를 고르면 그 결과가 든 짝 49행이고 내 결과는 그 결과입니다.
* "요청": 행 아래에 종류(고침, 재생성, 피드백), 새 문장, 메모 칸을 펼쳐 "요청에 넣기"로 저장합니다. 문서는 화면 흐름의 "내 결과, 친구 링크로 와서 풂" 상태에서 그 짝 문장으로 남길 때와 같습니다(`state: "result-mine-friend"`, `resultId`는 행의 내 결과, `key: "pairs[a|b].line"`, `original`은 짝 문장, 저장은 같은 `store.ts`). 요청 표시는 화면 흐름에서 남긴 요청까지 원고 키로 셉니다. 보기 거르기는 요청을 남긴 뒤 거르기를 다시 할 때 반영합니다(보던 행이 바로 사라지지 않게).
* "화면으로 보기": 화면 보기로 돌아가 친구 링크 상태를 그 내 결과와 친구 결과로 엽니다.
* 코드: 행 만들기와 거르기, 요청 문서 `social/src/review/pair-list.ts`, 표 `social/src/review/pair-view.ts`. 1,225행을 다시 그리는 데 약 70ms라 가상 스크롤은 두지 않습니다.

## 요청 읽기(writing, 지휘)
`db_query`로 읽습니다. 테스트별 처리 전 요청:

```json
{
  "slug": "5b65c172-bc06-45df-b236-446146837951",
  "collection": "review-requests",
  "where": { "testId": "new-year-hobby-v2", "status": "open" }
}
```

신년 목표는 `"testId": "new-year-resolution-v2"`입니다. 상태 하나만 보려면 `where`에 `"state": "result-mine-match"`를 더하고, 오래된 순은 `"orderBy": "createdAt"`(정렬하면 한 쪽 최대 `limit`개, 기본 100)입니다. 처리한 요청은 `db_write`로 그 문서의 `status`를 `done`으로 바꿉니다. 문서 id는 `db_query` 결과의 `id`이고, 다른 필드는 읽은 값 그대로 함께 씁니다. 검토 도구 목록에는 `done`도 "처리됨"으로 남습니다.
