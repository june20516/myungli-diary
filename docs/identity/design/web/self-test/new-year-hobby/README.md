# 셀프 테스트 1: 신년 취미 (WB2-1, #1417)

`social.myungli-diary.app`의 신년 취미 테스트를 web이 구현하는 기준입니다(#1418). 설계는 지휘 메모 `docs/specs/2026-11-30-wb2-self-test-program-design.md`(공통)와 `docs/specs/2026-11-30-wb2-new-year-hobby-design.md`(신년 취미)이고, 문장은 writing #1416 원고를 씁니다.

* 시안: [`artifacts/2026-11-30-wb2-hobby/`](../../../artifacts/2026-11-30-wb2-hobby/)(`a-diary.html`, `b-club.html`, `c-collection.html` 세 방향을 해시로, `index.html` 비교판). 시안 기록 `design-wb2-hobby`.
* 시안과 이 문서가 다르면 이 문서가 기준입니다. 시안 안의 문장은 모두 자리 문구입니다.
* 토큰 이름은 `web/packages/tokens/tokens.css` 변수 그대로입니다. 글꼴은 토큰의 `--font-family-sentence`(Gowun Dodum)와 `--font-family-ui`(Pretendard)입니다.

## 결과 그림
| 항목 | 값 |
| --- | --- |
| 목록 | [`results.json`](results.json): 대분류 7개(`id`, 이름) × 결과 7개(`id`, 이름, 그림 경로, Stitch 화면 id) |
| 파일 | `results/<결과 id>.webp`, 49장 |
| 크기 | 720×1290(세로 9:16), webp 품질 78, 장당 약 52KB |
| 결과 id | 영문 소문자와 하이픈(`office-band`, `home-cafe`). web 결과 주소 `/test/new-year-hobby/result/<결과 id>`에 그대로 쓰는 것을 제안합니다 |
| 그림 안 | 글자, 숫자, 상표, 얼굴 없음. 아래 1/3은 글자가 얹히는 단순한 면 |

* 표시는 `object-fit: cover`입니다. 작은 칸(3:4)으로 자를 때는 `object-position: 50% 30%`(주인공 사물이 위 가운데에 있음).
* 그림을 다시 만들 때는 같은 Stitch 프로젝트("명리일기 social 신년 취미 결과지")에서 같은 지시 문장으로 그립니다(화풍 참조가 이어짐). 지시 문장은 `results.json`의 화면 id로 Stitch에서 찾습니다.

## 화면
방향을 고르는 중입니다(2026-11-30). 처음 낸 스토리 카드 안은 사용자가 다른 방향을 요청했고, 사주를 판정에 섞는 설계 변경(PR #1422)을 반영한 세 방향(A 새해 다이어리 한 장, B 취미 클럽 회원증, C 49가지 취미 도감)을 시안에 올렸습니다. 고른 방향으로 시작, 문항, 결과 대기, 결과지(상태 넷: 내 결과, 친구 링크로 와서 마침, 생년월일 건너뜀, 공유로 열어 봄), 49가지 둘러보기, OG 틀(1200×630, 1, 2칸만)의 간격, 크기, 토큰 이름을 이 절에 씁니다.

생년월일 입력 칸 바로 아래에는 "이 브라우저 안에서만 계산하고 어디에도 보내거나 저장하지 않음" 안내를 둡니다(메모 2절, 문장은 writing).
