# 셀프 테스트 1: 신년 취미 (WB2-1, #1417)

`social.myungli-diary.app`의 신년 취미 테스트를 web이 구현하는 기준입니다(#1418). 설계는 지휘 메모 `docs/specs/2026-11-30-wb2-quiz-program-design.md`(공통)와 `docs/specs/2026-11-30-wb2-new-year-hobby-design.md`(신년 취미)이고, 문장은 writing #1416 원고를 씁니다.

* **v2(`new-year-hobby-v2`, AQ1, AQ2):** 이 명세를 바탕으로 아래만 다릅니다. v1은 바꾸지 않습니다.
  * 앱 유도 버튼은 [`../app-button.md`](../app-button.md)를 따릅니다(V146).
  * 생년월일 장은 마지막 문항 뒤로 옮기고 진행 칸 맨 앞 동그라미를 뺍니다. 글 자리 상한과 넘칠 때 처리, 소품 규칙은 [`../v2.md`](../v2.md)를 따릅니다(AQ2, V148). 글 자리는 아래 "v2 글 자리" 표입니다.
  * AQ5(D158): 진행 칸 맨 뒤 생년월일 칸과 지금 위치 모양, 결과지 맨 아래 안내는 [`../v2.md`](../v2.md) 4, 5절입니다. 추천 이유 목록과 친구와 나 그림은 아래 "v2 결과지 (AQ5)"와 "친구와 나 그림"입니다.
* 시안: [`artifacts/2026-11-30-wb2-hobby/`](../../../artifacts/2026-11-30-wb2-hobby/)(`a-diary.html` 화면을 해시로, `share.html` 공유 그림, `index.html` 비교판). 시안 기록 `design-wb2-hobby`.
* 시안과 이 문서가 다르면 이 문서가 기준입니다. 시안 안의 문장은 모두 자리 문구입니다.
* 2026-12-01 사용자 검토(web #1451)로 바뀐 문항 진행, 저장 버튼, 결과지 상태는 시안에 그리지 않았습니다. 이 문서와 web 화면이 기준입니다(#1453).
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

## 화면 (톤: 새해 다이어리 한 장, 사용자 2026-11-30)
결과가 "2027년 다이어리 첫 장"입니다. 줄 친 종이, 테이프로 붙인 사진, 오행 도장이 재료입니다. 시안 `a-diary.html`의 해시: `#start` `#about` `#q` `#wait` `#result`(내 결과) `#result-friend` `#result-friend-low` `#result-skip` `#result-visitor`(지금의 친구가 보냄).

### 데이터가 오가는 길
| 동작 | 데이터 | 남는 곳 |
| --- | --- | --- |
| 생년월일 입력, 사주 계산 | 생년월일, 시각 | 페이지 메모리만(서버, 분석, 로그, 주소, 저장소, 쿠키 없음, 메모 2절) |
| 오행 도장, 모자란 기운 | 공용 모듈의 오행 분포(엔진 `element_weights`와 같은 셈법, 소수 한 자리) | 페이지 메모리. 도장과 판정이 같은 값을 씀 |
| 문항 답, 판정 | 답 13개 | 페이지 메모리. 결과 주소에는 결과 id만 |
| 이미지 저장 | 결과 그림, 대분류, 이름, 한 줄 | 브라우저가 그린 그림을 공유 시트나 내려받기로 넘김. 사주, 생년월일은 넣지 않음 |
| 친구 링크 | 보낸 사람 결과 id | 주소의 쿼리. 받은 사람이 마치면 두 결과를 보임. 받은 사람 결과가 보낸 사람에게 돌아가는 길은 없음 |
| 공유 표시 | 6칸 공유 버튼이 보내는 주소의 쿼리 값 | 주소. 내 결과가 아닌 사람에게만 "친구가 보냄" 띠를 얹는 근거(메모 3절) |
| 새로 고침 구별 | 결과 id, 답 13개 | 이 탭의 sessionStorage(생년월일, 사주 값 없음, 탭을 닫으면 사라짐, 메모 2절) |

### 종이(모든 화면 공통)
* 화면 바깥 바탕 `--color-neutral-100`, 종이는 최대 폭 480 가운데, `--color-bg-sheet`.
* 줄: 34px 간격(이하 "줄"), 1px `--color-line`, 위 14px에서 시작. 왼쪽 여백선: 왼쪽 36px에 1px `--color-coral-300`.
* 안쪽 여백: 왼쪽 52, 오른쪽 `--space-20`, 아래 `--space-48`. 글은 줄에 맞춰 줄 높이를 34px(또는 그 배수)로 둡니다.
* 머리(높이 56, 위 18): 왼쪽 제목 `--font-family-sentence` 20px, 오른쪽 "신년 취미 테스트" `--type-label-md` `--color-text-secondary`.
* 사진: 흰 테두리(10, 10, 12), `--shadow-raised`, −2도. 테이프 88×26 두 장(왼쪽 세이지 `rgb(184 206 188 / 0.72)` −24도, 오른쪽 코랄 `rgb(232 187 180 / 0.72)` 22도, 모서리에서 위 −12, 옆 −18).
* 버튼은 높이 52 `--radius-full`(주: `--color-action-primary`, 조용한: 시트 바탕에 hairline `--color-line`), 버튼 묶음 사이 `--space-12`, 위 한 줄.
* 작은 안내 `--type-caption-md` `--color-text-secondary` 줄 높이 1.6. 다크는 다루지 않습니다(종이 톤 고정). 기기가 어두운 모드여도 social 페이지는 `<html data-color-scheme="light">`로 밝은 토큰을 씁니다(토큰 생성기의 다크 블록이 이 속성을 가진 페이지를 건너뜀, web #1451). 종이와 폴라로이드가 재료라 검은 종이는 이 톤이 아닙니다. 랜딩은 기기 설정을 따릅니다.

### 시작
* 사진 세 장을 겹쳐 붙임(높이 290): 폭 52%, 4:5, 흰 테두리 8, `--shadow-raised`. 왼쪽 −7도(아래로 28), 가운데 2도(왼쪽 24%, 앞), 오른쪽 8도(아래로 36). 대분류가 다른 결과 셋(시안은 등산, 뜨개질, 와인), 테이프 두 장.
* 제목 `--font-family-sentence` 44px, 줄 높이 두 줄(68), `text-wrap: balance`. 설명 고운돋움 18px 한 줄 높이.
* 주 버튼 "시작하기" 하나 → 먼저 나에 대해.

### 먼저, 나에 대해 (생년월일)
* 머리: 왼쪽 "이전"(44 높이), 오른쪽 작은 안내. 제목 고운돋움 26px 줄 높이 51, 설명 한 줄.
* 칸 두 줄: 이름표(`--type-label-md` `--color-text-secondary`)와 밑줄 입력(1.5px `--color-text-primary`, 고운돋움 18px, 높이 33). 생년월일(필수 아님), 태어난 시각(선택).
* **입력 칸 바로 아래** 안내 한 줄: 이 브라우저 안에서만 계산하고 어디에도 보내거나 저장하지 않음(문장은 writing). 입력 칸의 `aria-describedby`로 잇습니다.
* 주 버튼 "다음", 조용한 버튼 "생년월일 없이 하기". 둘 다 문항으로. 문항에서 돌아온 경우 답은 그대로 두고, 아직 답하지 않은 첫 문항으로 갑니다(모두 답했으면 마지막 문항).

### 문항
* 머리: "이전" 버튼은 없습니다. 진행 칸을 눌러 앞뒤로 옮겨 갑니다(사용자 검토 2026-12-01, web #1451).
* **진행 칸:** 왼쪽에 맞춰 칸 하나 22×32(누르는 자리), 사이 2. 안의 네모 14×14, 1.5px `--color-text-primary` 테두리, 모서리 3.
  * 답한 문항: `--color-action-primary`로 채움(지난 칸이 아니라 답한 칸 기준).
  * 지금 문항: 1.4배(0.2초), 2px `--color-action-primary` 테두리, 바깥에 종이색 2px 틈과 `--color-coral-500` 고리(1.5px). 칸에 `aria-current="step"`.
  * 누를 수 있는 칸은 답한 문항과 그다음 안 한 문항 하나까지. 나머지는 흐리게(0.35, `disabled`). 칸마다 `aria-label` "13문항 중 n번째", 바뀌면 `aria-live`로 알림.
  * **맨 앞 동그라미(먼저, 나에 대해):** 네모 앞에 같은 22×32 자리, 안에 지름 12 원(1.5px `--color-text-primary` 테두리, 생년월일을 넣었으면 `--color-action-primary`로 채움). 언제나 누를 수 있고 "먼저, 나에 대해"로 갑니다(`aria-label`은 writing 새 키, 자리 문구 "생년월일 고치기"). 동그라미라 문항 칸과 구별됩니다. 첫 문항에서 생년월일로 돌아가는 유일한 길이라 둡니다(design 판단 2026-12-01, #1453).
* 문항 고운돋움 26px 줄 높이 51, 위 한 줄. 선택지는 위 한 줄부터 세로로, 사이 `--space-8`: 최소 높이 51, 위아래 안쪽 `--space-4`, 왼쪽 동그라미 20(1.5px 테두리), 글 고운돋움 18px.
* 고르면 동그라미가 `--color-action-primary`로 차고(안쪽 3px 종이색 고리), **글자에만** 줄마다 아래 10px 형광펜(`rgb(246 213 209 / 0.9)`, 글 양옆 4px, `box-decoration-break: clone`)이 0.3초 동안 왼쪽에서 그어집니다. 다 그은 뒤 0.35초 쉬고(고른 뒤 0.65초) 다음 문항으로 넘어갑니다. "다음" 버튼은 없습니다.

### 결과 대기
* 머리 아래 `--space-48`, 결과 사진(폭 62%)이 위 60px에서 −12도로 떨어져 −2도로 붙고(0.9초, `cubic-bezier(0.2, 0.8, 0.3, 1.2)`), 0.85초에 테이프가 나타납니다. 아래 한 줄 `role="status"`. 약 1초 뒤 결과지로. `prefers-reduced-motion`이면 움직임 없이 붙은 그림.

### 결과지
메모 3절의 칸 순서이고, "더 보기"에는 다시 하기만 둡니다(49가지 둘러보기는 뺌, 사용자 2026-11-30).

**상태는 기본 위에 얹습니다**(메모 3절, 사용자 2026-12-01, #1453). 가장 아무것도 아닌 상태를 먼저 그리고, 근거가 있을 때만 특별한 상태를 얹습니다. "내 결과가 아니면 모두 친구가 보냄"이 아닙니다(내 결과에서 다른 결과로 넘어간 경우도 기본).

| 상태 | 근거 | 보이는 것 |
| --- | --- | --- |
| 기본 | 없음(검색이나 다른 글로 들어옴, 탭을 닫았다 다시 엶, 내 결과에서 다른 결과로 넘어감, 다시 판정한 뒤 뒤로 가기) | 1 결과, 4 왜 너인지, 5 첫걸음, 6 같이 할 친구(폴라로이드만), 7칸 자리에 "나도 해 보기". 띠, 이미지 저장, 6칸 공유 버튼, 사주 칸, 다시 하기는 없음. 머리 오른쪽은 안내 글 |
| 친구가 보냄 | 주소에 공유 표시가 있고 내 결과가 아님 | 기본 + 맨 위 띠. "나도 해 보기"는 친구 링크(`?with=<이 결과 id>`)로 시작 |
| 내 결과 | 페이지 메모리나 이 탭 기록의 결과 id가 이 페이지와 같음(메모 2절) | 기본에서 "나도 해 보기"를 빼고, 머리 오른쪽 이미지 저장, 6칸 공유 버튼, 7 사주가 보탠 것(생년월일이 없거나 새로 고침이면 입력 권유), 8 다시 하기 |
| 친구와 나 | 친구 링크로 시작해 마친 내 결과 | 내 결과 + 3칸 |

시안 해시와 맞대면 `#result-visitor`가 친구가 보냄, `#result-skip`이 생년월일 없는 내 결과입니다. 기본 상태는 시안에 따로 없습니다(친구가 보냄에서 띠를 뺀 모습).


1. **결과, 한 줄(큰 폴라로이드):** 머리("2027년 첫 장") 아래 `--space-16`. 폭 92% 가운데, 흰 바탕 안쪽 12(아래 0), `--shadow-raised`, −1.5도. 그림 3:4 `object-position: 50% 35%`. 위 가운데 테이프(−3도, 위 −14). 아래 글(안쪽 위 12, 옆 4, 아래 20): 대분류 `--type-caption-md` 600 `--color-coral-600`, 이름 고운돋움 40px 줄 높이 1.2, 한 줄 고운돋움 17px 줄 높이 1.5(위 4, 두 줄까지). 이 폴라로이드가 첫 화면 안에 다 들어옵니다(390×844).
2. **이미지 저장**(내 결과, 친구와 나): 저장 줄은 없습니다(사용자 검토 2026-12-01, web #1451). 머리줄 오른쪽 안내 글 자리에 작은 버튼(writing `saveImage`): 안쪽 4, 10, `--radius-full`, 1.5px `--color-action-primary` 안쪽 테두리, 글 `--color-action-primary` `--type-caption-md` 600 한 줄, 머리 세로 가운데. 그릴 동안 0.6 흐림. 이 버튼이 보이면 안내 글은 숨깁니다. 결과 알림은 폴라로이드 아래 가운데 한 줄(`role="status"`, 비면 자리 없음). "링크 보내기"는 6칸 공유 버튼(writing `shareButton`)으로 합쳤습니다.
3. **친구와 나**(친구 링크로 와서 마친 사람만, 메모 3-1절, #1431): 시안 `a-diary.html#result-friend`(코딩과 베이킹 81%), `#result-friend-low`(뜨개질과 스키 9%).
   * 폴라로이드 두 장 2열(친구 왼쪽, 나 오른쪽): 6칸 "같이 할 친구"와 같은 틀(흰 바탕 안쪽 6, 아래 10, −3도와 2.5도, 그림 1:1). 이름 줄은 "친구, <취미>"와 "나, <취미>". 친구 쪽을 누르면 친구 결과 페이지.
   * **궁합 퍼센트**(이 칸의 중심, 결과지에서 가장 큰 숫자): 폴라로이드 아래 `--space-8`, 가운데 정렬. 위 줄에 "우리 궁합" `--type-label-md` `--color-text-secondary`(줄 높이 한 칸), 아래 줄에 숫자와 척도 스티커를 한 줄로(사이 `--space-8`, 세로 가운데). 숫자 고운돋움 64px `--color-action-primary` `tabular-nums`, 줄 높이 줄 두 칸(68). "%"는 28px(왼쪽 2). 범위 1~99, 한 자리 숫자도 같은 틀(낮은 퍼센트도 색과 크기를 바꾸지 않음). 화면 읽기 도구에는 "우리 궁합 81% 찰떡 궁합!"(이모지 빼고).
   * **척도 스티커**(사용자 2026-11-30, 표시 이름은 "궁합" 그대로): `--color-gold-50` 바탕, 1px `--color-gold-200`, `--radius-sm`, 안쪽 2, 8, 고운돋움 16px 줄 높이 1.5, −3도, 그림자 `0 2px 6px rgb(43 43 42 / 0.08)`, 줄바꿈 없음. 문구 오른쪽에 공백과 이모지 하나(이모지는 `aria-hidden`, 시스템 글꼴이라 기기마다 모양이 다름).
     * 구간 넷(퍼센트가 1,225쌍 순위라 쌍이 약 4분의 1씩): 75~99 "찰떡 궁합! 💞", 50~74 "잘 맞는 사이 😊", 25~49 "이 정도면 그럭저럭 🙃", 1~24 "꽤 다른 우리.. 🌗"(사용자 문구, writing이 다듬을 수 있음).
     * 길이: 360폭(줄 폭 288px)에서 네 문구 모두 16px로 들어갑니다(가장 긴 "이 정도면 그럭저럭 🙃"과 두 자리 숫자가 270px). 줄을 넘으면 글자를 1px씩 줄여 최소 13px까지. 13px로도 넘는 문구는 쓰지 않습니다(16px 기준 공백 포함 약 11자, 13px 기준 약 14자).
   * **같이 해 볼 일 한 줄:** 고운돋움 18px 줄 높이 한 줄(34), 가운데 정렬, `text-wrap: balance`, 두 줄까지(해요체 36자 이내, 문장은 writing). 쌍마다 고정이고 두 결과 id로만 정해집니다(서버, 생년월일 없음).
   * 계산(퍼센트, 쌍 한 줄 고르기)은 메모 3-1절이고 web 몫입니다.
4. **왜 너인지:** 줄마다 고운돋움 16px 한 줄 높이, 앞에 6px 코랄 점(`--color-coral-500`). 생년월일이 있으면 마지막에 사주 한 줄을 더합니다. 그 줄의 글은 모자란 기운의 `--color-ohaeng-<기운>-glyph`, 점은 지름 10 원에 `-bg` 채움과 `-glyph` 1.5px 안쪽 테두리입니다(web #1451). `-fg`와 `-swatch`는 도장 바탕 위 색이라 흰 종이에서 수(fg가 거의 흰색)와 금(swatch가 흰색)이 보이지 않습니다.
5. **이번 주 첫걸음:** 권유 문장 한 줄, 고운돋움 18px 한 줄 높이(체크 없음, 사용자 2026-11-30).
6. **같이 할 친구:** 폴라로이드 두 장 2열(사이 `--space-20`): 흰 바탕 안쪽 6(아래 10), `--shadow-raised`, −3도와 2.5도, 그림 1:1, 이름 고운돋움 17px. 누르면 그 결과 페이지(공유 표시를 붙이지 않음). 내 결과일 때만 아래 주 버튼(writing `shareButton`, 공유 표시를 붙인 이 결과 주소를 보냄, 전의 "링크 보내기"와 같은 일)와 그 아래 가운데 알림 한 줄(`role="status"`).
7. **사주가 보탠 것**(메모 4절):
   * 오행 도장 다섯(목, 화, 토, 금, 수 순서, 사이 `--space-12`): 지름 52 원, 2px 테두리와 글자 `--color-ohaeng-<기운>-fg`, 바탕 `--color-ohaeng-<기운>-bg`, 이름 고운돋움과 값 Pretendard 11px, 기울기 −8, 4, −3, 6, −5도.
   * **값은 오행 분포(엔진 `element_weights` 셈법, 소수 한 자리)**입니다. 판정의 모자란 기운과 같은 값이라 겉 글자 개수를 쓰지 않습니다(`core/docs/manseryeok-cases.md` 오행 분포 셈법). 시각을 알면 합이 10.5, 모르면 시주 두 자리를 뺀 값입니다.
   * **가장 적은 기운(모자란 기운)** 도장에 2px `--color-coral-500` 손 동그라미(바깥 7px, −8도). 값이 0이 아닐 수 있습니다. 가장 적은 값이 여럿이면 판정과 같은 순서(목, 화, 토, 금, 수)로 하나만.
   * `role="img"` 이름: "목 0.3, 화 3.6, 토 2.4, 금 2.7, 수 1.5, 모자란 기운 목"처럼 값과 모자란 기운.
   * 모자란 기운이 결과에 어떻게 들어갔는지 한 줄. 기운 이름에 2px `--color-coral-500` 손 동그라미(−4도).
   * 2027 정미년과 나: 1.5px 점선 `--color-gold-500`, `--radius-md`, 흰색 70% 바탕, 안쪽 12, 16, 작은 제목 `--type-caption-md` 600 `--color-gold-700`.
   * 공개 라이브러리 안내 한 줄과 **주 버튼**(앱으로, writing `appButton`, 사용자 검토 2026-12-01: 더 강조).
   * **생년월일 건너뜀:** 이 칸이 입력 권유로 바뀝니다(밑줄 입력, 바로 아래 같은 안내, 테두리 버튼 "사주 섞어 다시 보기").
   * **기본, 친구가 보냄:** 이 칸 대신 "나도 해 보기"(안내 한 줄과 생년월일 안내, 주 버튼). 친구가 보냄이면 결과지 맨 위(머리 바로 아래, 폴라로이드 위)에 누구 결과인지 알리는 띠(사용자 2026-11-30, 문장은 writing `sharedBand`): `--color-gold-50` 바탕, 1px `--color-gold-200`, `--radius-sm`, 안쪽 8, 12, 고운돋움 16px 줄 높이 1.5, −0.8도, 그림자 `0 2px 6px rgb(43 43 42 / 0.08)`.
8. **다시 하기**(내 결과만): 조용한 버튼 하나 → 시작.

## v2 결과지 (AQ5, D158)
위 "결과지"에서 v2만 아래처럼 바꿉니다. v1은 그대로입니다.

### 이 취미를 추천하는 이유 (F21, D158 ④)
**목록으로 둡니다(design Ruling AQ5-DS1, Palate).** 원고(`results[].why[]`)가 이미 줄마다 나뉜 목록이고, 이 칸의 처음 명세(위 결과지 4칸)도 줄 앞 점 목록이며, 사주 줄은 오행 점으로 같은 목록에 붙습니다. 문장 끝 아이콘은 결과지에 없던 새 모양이라 고르지 않았습니다. 덩어리로 보인 까닭은 목록 표시가 보이지 않았기 때문입니다: 줄 앞 점이 글 칸 왼쪽 바깥 16px(`left: -16px`)에 있어 왼쪽 코랄 여백선 위에 겹쳐 묻혔고, 줄이 종이 줄 칸과 같은 높이라 한 문단처럼 읽혔습니다(2026-12-11 staging 실측).

| 항목 | 값 |
| --- | --- |
| 목록 | `ul`과 `li`(지금 마크업 그대로). 항목 수는 성향 줄 2~3개(`why.line`의 `items`) + 생년월일이 있으면 사주 줄 1개(`why.saju`) |
| 점 자리 | 점을 **글 칸 안쪽**에 둡니다. 항목 왼쪽 안쪽 여백 18, 점은 그 18 칸의 가운데(가로 6, 첫 줄 세로 가운데). 여백선(왼쪽 바깥)과 겹치지 않습니다 |
| 성향 줄 점 | 지름 6 원 `--color-coral-500`(지금 색 그대로) |
| 사주 줄 점 | 지름 10 원, `--color-ohaeng-<기운>-bg` 채움과 `-glyph` 1.5px 안쪽 테두리(지금 그대로), 점 가운데가 성향 줄 점과 같은 세로줄 |
| 글 | 고운돋움 16px, 줄 높이 한 줄 칸(`--rule`), 두 줄로 꺾이면 둘째 줄도 점 오른쪽 18에서 시작(매달린 들여쓰기). 줄 폭 270 / 322(`why.line`, `why.saju`) |
| 사이 | 항목 사이 따로 띄우지 않습니다(종이 줄 칸에 맞춤). 항목 경계는 점과 매달린 들여쓰기가 보입니다 |

* 확인(web e2e, 360×740과 412×915, 생년월일 있음과 없음): 점(`li::before`) 상자가 보이고(폭과 높이 > 0, `opacity` 1), 여백선과 글 칸 밖(`ul` 상자 왼쪽 밖)에 있지 않으며, 항목마다 점이 하나이고, 두 줄 항목의 둘째 줄 글 시작이 첫 줄 글 시작과 같은지(`Range.getClientRects()` 왼쪽 차 1px 이하).

### 친구와 나 그림 버튼 (F22, D158 ⑤)
'친구와 나'(3칸) 맨 아래, 같이 해 볼 일 한 줄 아래에 버튼 하나를 둡니다. 누르면 아래 "친구와 나 그림"을 그려 넘깁니다.

| 항목 | 값 |
| --- | --- |
| 자리 | 같이 해 볼 일 한 줄 아래 한 줄 칸(`--rule`) 띄움, 폭 100% |
| 모양 | 테두리 버튼(생년월일 장 두 버튼, `noBirthButton`과 같은 모양): 높이 52, `--radius-full`, 1.5px `--color-action-primary` 안쪽 테두리, 글 `--color-action-primary` Pretendard 600 14px, 바탕 종이색. 그 아래 6칸 공유 버튼(채운 주 버튼)보다 가볍게 둡니다 |
| 글 | writing 새 키 `pairSaveImage`(자리 문구 "우리 궁합 이미지로 저장"), 글 자리 `pair.save` |
| 그리는 동안 | 0.6 흐림, 다시 누르지 못함(머리 저장 버튼과 같음) |
| 알림 | 버튼 아래 가운데 한 줄 `role="status"`(`--type-caption-md`, `--color-text-secondary`, 비면 자리 없음). 글은 결과 저장과 같은 `savedNotice`, `saveFailed` |
| 넘기는 방식(AQ6 F29로 고침) | 차례대로 시도합니다. ① 파일과 글을 함께 공유 시트로(`navigator.canShare({ files, text })`가 참이면 `navigator.share({ files, text })`) ② 안 되면 파일만(`canShare({ files })`, 결과 저장과 같음) ③ 공유가 없으면 내려받기. 사용자가 공유 시트를 닫으면(`AbortError`) 다음 단계로 가지 않고 알림도 없습니다. 그 밖의 공유 실패는 다음 단계로 갑니다. 글은 writing 새 키 `pairShareText`(아래 "공유 글")를 채운 문장 뒤에 띄어쓰기 하나와 **내 결과 공유 주소**(6칸 공유 버튼이 보내는 주소, 공유 표시 포함)를 붙인 것입니다. 받는 앱(카카오톡 등)이 글을 버리고 그림만 받을 수 있습니다. 파일 이름 `2027-pair-<친구 결과 id>-<내 결과 id>.png` |
| 공유 글(AQ6 F29) | writing 새 키 `pairShareText`(자리 문구 "우리 궁합 {n}%! 너도 해 보고 나랑 맞춰 볼래?"), 자리 채움 `{n}`은 화면의 궁합 퍼센트. 받는 사람의 메신저에 그림과 함께 가는 한 문장이라 화면에 그리지 않고 글 자리도 없습니다. 주소는 web이 뒤에 붙이므로 원고에 넣지 않습니다 |
| 표시 | 버튼에 `data-save-pair-image`. 친구와 나 상태에서만 있습니다(다른 상태에는 DOM에도 없음, 조건부 렌더는 `&&`나 삼항으로) |

### AQ6 고침 (Ledger #1726, Frago #1729)
줄바꿈 구 묶음은 [`../v2.md`](../v2.md) 6절, 화면 안 앱 버튼(F25, F27, F28)은 [`../app-button.md`](../app-button.md) "화면 안 앱 버튼", 친구와 나 그림 주소 빼기와 공유 순서(F29)는 위 "친구와 나 그림 버튼"과 아래 "친구와 나 그림"입니다.

**척도 스티커 이모지(사용자 피드백 `ui.pairScaleTopEmoji` "텍스트랑 이모지 줄 나눠지지 않게"):** 스티커(`.scale`)는 바깥에 `white-space: nowrap`이 있어도, 안의 문구 칸이 글 자리 `pair.scale`(`shrink`)이라 v2 공통 CSS `:where([data-overflow="shrink"]) { display: block }`로 블록이 되어 이모지가 다음 줄로 내려갑니다. 스티커를 **한 줄 가로 묶음**으로 둡니다.

| 항목 | 값 |
| --- | --- |
| 스티커 | `display: inline-flex; align-items: baseline; gap: 0.25em; white-space: nowrap; max-width: 100%`(모양, 기울기, 줄이기 규칙은 그대로) |
| 문구 칸(`pair.scale`) | `min-width: 0`(넘치면 이 칸만 말줄임), 블록이어도 가로 묶음 안이라 이모지와 같은 줄 |
| 이모지 칸 | `flex: none`, `aria-hidden`(지금 그대로). 문구와 이모지 사이 띄어쓰기 글자는 두지 않고 `gap`이 사이를 맡음 |

* 글 자리 `pair.scale`의 폭은 이모지와 사이를 뺀 **문구 칸 폭** 143 / 197입니다(AQ6-DS7, web 실측: 스티커 줄 폭에서 두 자리 숫자, 이모지 약 21px, 사이 0.25em을 뺌). 전의 160 / 212는 이모지까지 글로 채운 값이라 한 줄 묶음에서는 상한 길이 글이 들어가지 않았습니다. 상한은 9 / 13자이고 지금 문구 네 개는 두 폭 모두 16px 한 줄입니다(가장 긴 "이 정도면 그럭저럭" 약 127px, `quiz_slots.py --copy`).
* 확인(web e2e, 360×740과 412×915, 네 구간 문구 모두, 2절 상한 초과 문구 포함): 문구 칸과 이모지 칸의 `getBoundingClientRect()` 세로 가운데 차가 2px 이하(같은 줄), 이모지 칸 왼쪽이 문구 칸 오른쪽 이상, 스티커가 줄(`.row`) 밖으로 넘치지 않음.

**서핑 결과 그림(사용자 피드백 `results[surfing].name` "보드가 콩깍지만"):** 보드가 사람 키의 몇 배로 그려져 있던 그림을 다시 그렸습니다(2026-12-11, 같은 Stitch 프로젝트 "명리일기 social 신년 취미 결과지", 화면 `6c5e8974c77943929166ff5b992679c4`). 물가 모래에 세운 보드 옆에 등을 보이고 선 사람이 한 손을 보드에 얹은 장면이고, 보드 끝이 머리와 거의 같은 높이, 폭은 어깨쯤입니다(실제 쇼트보드 약 1.8m와 사람 키의 비율). 아래 1/3은 젖은 모래, 글자와 얼굴 없음, 720×1290 webp 품질 78로 다른 그림과 같은 틀입니다. 3:4(`50% 35%`)와 1:1 폴라로이드로 잘라도 사람과 보드가 다 들어갑니다. 첫 요청(보드를 옆구리에 낀 장면)은 보드가 사람 키의 절반쯤으로 작게 나와 쓰지 않았습니다.

## 참여 숫자 (D148, #1505, V144)
결과 비율("이 결과는 참여자의 K%")과 누적 참여자("지금까지 N명이 참여했어요")의 자리입니다. 문구는 writing #1504가 정하고 위 문장은 메모의 말입니다. 숫자는 결과 화면이 뜬 뒤 따로 받으므로(메모 `docs/specs/2026-12-04-wb2-result-stats-design.md` 3절) **늦게 오거나 오지 않아도 다른 칸이 움직이지 않는 자리**에 둡니다. 신년 목표와 같은 원칙이고 모양만 이 톤입니다.

| 자리 | 모양 | 숫자가 없을 때 |
| --- | --- | --- |
| 결과 비율: 1칸 큰 폴라로이드 그림 위 스티커(기본, 친구가 보냄, 내 결과, 친구와 나 모두. 결과별 공개 값) | 척도 스티커와 같은 재료: `--color-gold-50` 바탕, 1px `--color-gold-200`, `--radius-sm`, 안쪽 2, 8, 고운돋움 16px 줄 높이 1.5, −3도, 그림자 `0 2px 6px rgb(43 43 42 / 0.08)`, 줄바꿈 없음. **그림 왼쪽 아래 모서리**(그림 아래 끝에서 위로 14, 폴라로이드 왼쪽에서 −8)에 `position: absolute`로 겹쳐 붙임(그림을 감싼 상자를 기준으로). 숫자가 오면 0.3초 동안 커지며 나타남(`prefers-reduced-motion`이면 바로). 한 줄에 안 들어가면 척도 스티커처럼 1px씩 줄여 최소 13px | 스티커를 그리지 않음 |
| 누적 참여자: 시작 화면 "시작하기" 버튼 아래 | `--type-caption-md` `--color-text-secondary`, 가운데 한 줄, 줄 높이 한 칸(34, 줄에 맞춤), 버튼 바로 아래 줄 | 줄을 그리지 않음. 시작 화면은 위에서부터 흐르는 배치라 맨 아래 줄이 늦게 붙어도 위가 밀리지 않습니다 |
| 누적 참여자: 결과지 "나도 해 보기"(기본, 친구가 보냄) 버튼 아래 | 같은 글꼴, 버튼 바로 아래 줄 | 줄을 그리지 않음. 이 칸이 결과지 마지막이라 위가 밀리지 않습니다 |

* 길이(2026-12-07 실제 글꼴로 잼): 비율 스티커는 360폭 그림 폭(약 240px) 안 한 줄이고, 가장 긴 경우 "이 결과는 참여자의 1% 미만"(16자)이 고운돋움 16px로 185px입니다. 누적 줄은 줄 폭 288px 한 줄이고 "지금까지 123,456명이 참여했어요"(20자)가 13px로 180px(캡션 12px이면 더 좁음)입니다. writing 문구가 이보다 길어지면 다시 잽니다.
* 사주 칸과 공유 그림(저장, OG)에는 넣지 않습니다.

## 공유 그림
결과지 1칸(그림, 대분류, 이름, 한 줄)만 담고 사주와 생년월일은 넣지 않습니다. 라이트 값 고정. 시안 `share.html#save`, `share.html#og`(해시 뒤 `.<결과 id>`로 그 결과).

### 이미지 저장 (1080×1920)
* 바탕 흰색에 줄 72px 간격 2px `--color-neutral-200`, 왼쪽 92px에 2px `--color-coral-300` 여백선.
* "2027년 첫 장" 고운돋움 52px(왼쪽 132, 위 120).
* 폴라로이드: 왼쪽 120, 위 260, 폭 860, 안쪽 30(아래 0), 그림자 `0 8px 32px rgb(43 43 42 / 0.16)`, −1.5도. 그림 3:4. 글 안쪽 32, 10, 52: 대분류 32px 600 `--color-coral-600`, 이름 고운돋움 104px 줄 높이 1.15(위 8), 한 줄 고운돋움 44px 줄 높이 1.5(위 12, 두 줄까지). 테이프 240×66(왼쪽 420, 위 222, −3도).
* 아래 출처: 왼쪽 132, 아래 96, 앱 아이콘 64(모서리 22%)와 "명리일기 2027 신년 취미 테스트" Pretendard 600 36px `--color-sage-700`.
* web 구현: 브라우저 안에서 그림(canvas 등)으로 그리고, 글꼴과 그림이 다 불러와진 뒤 그립니다. 휴대폰은 Web Share(파일), 안 되면 내려받기.

### 친구와 나 그림 (1080×1920, AQ5, F22)
'친구와 나' 칸을 이야기 크기 한 장으로 그립니다. 담는 것은 그 칸(두 폴라로이드, 우리 궁합 퍼센트와 척도 스티커, 같이 해 볼 일 한 줄)과 두 사람의 결과 이름(폴라로이드 이름 줄)입니다. **테스트 주소는 그림에 넣지 않습니다**(AQ6 F29: 그림 안 주소는 누를 수 없어 쓸모없고 지저분함). 주소는 공유할 때 글에 붙습니다(위 "넘기는 방식"). 사주, 생년월일, 참여 숫자는 넣지 않습니다. 종이와 아래 출처는 결과 저장 그림과 같습니다. 라이트 값 고정.

| 요소 | 값 |
| --- | --- |
| 종이 | 결과 저장 그림과 같음(흰색, 줄 72px 간격 2px `--color-neutral-200`, 왼쪽 92px 2px `--color-coral-300` 여백선) |
| 머리 | `pairTitle`("친구와 나") 고운돋움 52px, 왼쪽 132, 위 120(결과 저장 "2027년 첫 장"과 같은 자리). 글 자리 `pairSave.title` |
| 폴라로이드 두 장 | 위 290, 폭 400, 왼쪽 장(친구) 왼쪽 110과 −3도, 오른쪽 장(나) 왼쪽 570과 2.5도. 흰 바탕 안쪽 20(아래 28), 그림자 `0 8px 32px rgb(43 43 42 / 0.16)`. 그림 360×360(1:1, 화면 폴라로이드와 같은 `object-position`). 그림 아래 16에 이름 `pairFriendName`, `pairMyName`("친구, <취미>", "나, <취미>") 고운돋움 40px 줄 높이 1.3, 가운데, 두 줄까지(`pairSave.name`). 장마다 위 가운데 테이프 150×44(결과 저장 그림의 테이프 그림, 위 −20, −3도와 4도) |
| 우리 궁합 | `pairLabel` Pretendard 600 36px `--color-text-secondary`, 가운데, 위 900(`pairSave.label`) |
| 퍼센트 | 고운돋움 200px `--color-action-primary` `tabular-nums`, "%"는 88px(왼쪽 4, 같은 글자 바닥선), 한 줄 가운데, 위 960, 줄 높이 220 |
| 척도 스티커 | 퍼센트 아래 가운데(위 1210). 화면 척도 스티커와 같은 재료를 키움: `--color-gold-50` 바탕, 2px `--color-gold-200`, 모서리 12, 안쪽 8, 24, 폭 최대 840, 고운돋움 48px, −3도, 그림자 `0 4px 12px rgb(43 43 42 / 0.08)`. 문구 오른쪽에 공백과 이모지(시스템 글꼴, 기기마다 모양이 다름). 넘치면 40px까지 줄임(`pairSave.scale`) |
| 같이 해 볼 일 | 쌍 한 줄 `pairs[].line` 고운돋움 48px 줄 높이 1.5, 가운데, `text-wrap: balance`와 같은 균형 꺾기, 폭 840(왼쪽 120~960), 위 1370, 두 줄까지(`pairSave.line`) |
| 출처 | 결과 저장 그림과 같음(왼쪽 132, 아래 96, 앱 아이콘 64, `imageSource` Pretendard 600 36px `--color-sage-700`, `save.source`) |

* 세로 자리는 가장 긴 경우(이름 두 줄씩, 쌍 한 줄 두 줄)에도 겹치지 않게 잡았습니다: 폴라로이드 끝 약 860(기울기 포함), 우리 궁합 900~944, 퍼센트 960~1180, 스티커 1210~1290(기울기 포함 약 1300), 같이 해 볼 일 1370~1514, 출처 1760~1824(주소 줄을 뺀 자리는 비워 둠, 출처 자리는 그대로).
* 글 넘침은 [`../v2.md`](../v2.md) 2절 규칙을 캔버스 `measureText`로 따릅니다(글 자리는 아래 "v2 글 자리" 표의 `save-pair` 상태).
* web 구현: 결과 저장 그림과 같은 길(브라우저 캔버스, 글꼴과 두 결과 그림을 다 불러온 뒤 그림). 두 그림은 화면 폴라로이드와 같은 파일입니다.
* 확인(web e2e): 친구와 나 상태에서 버튼을 누르면 1080×1920 PNG가 만들어지고(공유가 없는 브라우저에서 내려받기 경로, 파일 이름), 그림을 그릴 때 쓴 글에 두 이름 줄, 퍼센트, 척도 문구, 쌍 한 줄이 있고 테스트 주소(`social.`이나 `/test/`가 든 글), 생년월일, 사주 글이 없는지(그리기 함수에 넘긴 글 목록으로 단언). 공유(AQ6 F29): `navigator.share`와 `canShare`를 바꿔 끼워 ① 파일과 글을 받는 경우 `share`에 `files` 하나와 `text`(채운 `pairShareText` + 공백 + 내 결과 공유 주소)가 넘어감 ② 글과 함께는 거절하고 파일만 받는 경우 `files`만 넘어감 ③ `share`가 없으면 내려받기(파일 이름) ④ `AbortError`면 내려받기가 일어나지 않음.

### 링크 미리보기 OG (1200×630)
* 바탕 흰색에 줄 56px 간격, 왼쪽 470px 여백선(저장 그림과 같은 색).
* 왼쪽 폴라로이드: 왼쪽 70, 위 46, 폭 330, 안쪽 14(아래 46), −4도, 그림 4:5. 테이프 120×34(왼쪽 170, 위 28, −8도).
* 오른쪽 글(왼쪽 520, 오른쪽 72, 위 112): 대분류 26px 600 줄 높이 56, 이름 고운돋움 96px 줄 높이 112, 한 줄 고운돋움 34px 줄 높이 56(두 줄까지). 아래(왼쪽 520, 아래 44) 앱 아이콘 40과 "2027 신년 취미 테스트" Pretendard 600 24px `--color-sage-700`.
* 빌드 때 결과 49개마다 만듭니다.


### v2 테스트 첫 주소 OG (1200×630, AQ2)
`new-year-hobby-v2` 첫 주소(`/test/new-year-hobby-v2/`)의 `og:image`는 [`og-start.jpg`](og-start.jpg)입니다(F11, E10, V149). 결과 페이지 OG(위)와 따로이고 v1 첫 주소에는 쓰지 않습니다(E13).

* 파일: JPEG 1200×630, 품질 88(80KB). web은 빌드에 그대로 싣고 `og:image`, `og:image:width` 1200, `og:image:height` 630, `og:image:alt`(페이지 제목 `ui.title`)를 둡니다. `og:image`는 절대 주소입니다(결과 OG와 같음).
* 그림: 새해 다이어리 한 장. 흰 종이에 56px 줄, 왼쪽 470에 코랄 여백선(결과 OG와 같은 종이). 왼쪽에 시작 화면과 같은 사진 세 장(등산, 뜨개질, 와인, 흰 테두리, 4:5, −7도, 2도, 8도, 세이지와 코랄 테이프), 오른쪽 글(왼쪽 520, 오른쪽 72, 위 112): `resultHeader` 고운돋움 28px, `title` 고운돋움 76px 줄 높이 112 두 줄, `startDesc` 고운돋움 32px. 아래 앱 아이콘 40과 "명리일기" Pretendard 600 24px `--color-sage-700`
* 글은 writing 원고 `resultHeader`, `title`, `startDesc`를 그대로 그린 고정 그림입니다. 이 문구가 바뀌면 design이 [`../../../artifacts/2026-12-09-aq2-og-start/build.py`](../../../artifacts/2026-12-09-aq2-og-start/build.py)로 다시 만듭니다(원고 생성물에서 읽음). 글은 낱말 단위로 꺾고(`keep-all`), 소품과 겹치지 않습니다.

## 글 길이 (writing #1416에 알림, 2026-11-30 시안 실측)
| 자리 | 폭 | 한 줄에 들어가는 한글(띄어쓰기 없이) | 줄 |
| --- | --- | --- | --- |
| 결과지 폴라로이드의 한 줄(고운돋움 17px) | 262px | 16자 | 두 줄까지 |
| 이미지 저장의 한 줄(44px) | 781px | 19자 | 두 줄까지 |
| OG의 한 줄(34px) | 608px | 19자 | 두 줄까지 |
| 결과지 이름(40px) | 262px | 7자 | 한 줄(가장 긴 "직장인 밴드"가 한 줄) |
| 친구와 나의 같이 해 볼 일 한 줄(고운돋움 18px) | 318px | 19자 | 두 줄까지(36자 이내면 띄어쓰기 없이도 두 줄 안) |

결과지 폴라로이드가 가장 좁아, 한 줄은 이 자리 두 줄(줄당 16자) 안이면 세 곳 모두 들어갑니다.

## v2 글 자리 (AQ2, F12)
상한의 근거와 넘칠 때 처리, 확인 방법은 [`../v2.md`](../v2.md) 2절입니다. 표의 사실은 [`slots-v2.json`](slots-v2.json)이고 `python3 docs/identity/design/tools/quiz_slots.py --write`가 이 표를 만듭니다. 상한(자)은 한글 '가' 기준 어림값(띄어쓰기도 한 자)이고, 판정은 실제로 그린 줄 수입니다. 위 "글 길이" 표(2026-11-30 시안 실측)는 v1 기준으로 남깁니다.

<!-- quiz-slots-v2:start (tools/quiz_slots.py --write) -->
| 자리(`data-slot`) | 원고 키 | 나오는 상태 | 글꼴 | 줄 폭 360 / 412 | 줄 | 상한(자) 360 / 412 | 넘칠 때 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `head.title` | `ui.resultHeader` | start, birth, result-basic, result-shared, result-mine-birth, result-mine-nobirth, result-pair | 고운돋움 20px | 150 / 200 | 1 | 8 / 10 | 한 줄, 넘으면 16px까지 줄임, 그래도 넘으면 말줄임. |
| `head.tag` | `ui.headerTag` | start, question, result-basic, result-shared | Pretendard 13px | 130 / 130 | 1 | 11 / 11 | 한 줄, 넘으면 11px까지 줄임, 그래도 넘으면 말줄임. |
| `start.title` | `ui.title` | start | 고운돋움 44px | 288 / 340 | 2 | 14 / 16 | 줄바꿈, 2줄 넘으면 34px까지 줄임, 그래도 넘으면 끝 줄 말줄임. |
| `start.desc` | `ui.startDesc` | start | 고운돋움 18px | 288 / 340 | 2 | 34 / 40 | 줄바꿈, 2줄 넘으면 끝 줄 말줄임. |
| `start.button` | `ui.startButton` | start | Pretendard 14px | 248 / 300 | 2 | 40 / 48 | 줄바꿈, 2줄 넘으면 12px까지 줄임, 그래도 넘으면 끝 줄 말줄임. |
| `start.count` | `ui.statCount` | start | Pretendard 12px | 288 / 340 | 1 | 27 / 32 | 한 줄, 넘으면 10px까지 줄임, 그래도 넘으면 말줄임. 숫자 123,456을 넣고 잼 |
| `question.text` | `questions[].text` | question | 고운돋움 26px | 288 / 340 | 4 | 48 / 56 | 줄바꿈, 4줄 넘으면 22px까지 줄임, 그래도 넘으면 끝 줄 말줄임. |
| `question.option` | `questions[].options[].text` | question | 고운돋움 18px | 219 / 273 | 3 | 39 / 48 | 줄바꿈, 3줄 넘으면 15px까지 줄임, 그래도 넘으면 끝 줄 말줄임. 세 줄까지(AQ6-DS6, 사용자 고침 questions[2].options[1]이 360폭 18px 세 줄). 다른 선택지는 지금처럼 한두 줄 |
| `birth.title` | `ui.aboutTitle` | birth | 고운돋움 26px | 288 / 340 | 2 | 24 / 28 | 줄바꿈, 2줄 넘으면 22px까지 줄임, 그래도 넘으면 끝 줄 말줄임. |
| `birth.intro` | `ui.birthIntro` | birth | 고운돋움 18px | 288 / 340 | 3 | 51 / 60 | 줄바꿈, 3줄 넘으면 끝 줄 말줄임. |
| `birth.label` | `ui.birthLabel`, `ui.timeLabel` | birth, result-mine-nobirth | Pretendard 13px | 120 / 120 | 1 | 10 / 10 | 한 줄, 넘으면 11px까지 줄임, 그래도 넘으면 말줄임. |
| `birth.choice` | `ui.solar`, `ui.lunar`, `ui.leapMonth`, `ui.timeUnknown` | birth, result-mine-nobirth | Pretendard 13px | 80 / 80 | 1 | 7 / 7 | 한 줄, 넘으면 11px까지 줄임, 그래도 넘으면 말줄임. |
| `birth.privacy` | `ui.birthPrivacy` | birth, result-basic, result-shared, result-mine-nobirth | Pretendard 12px | 288 / 340 | 3 | 81 / 96 | 줄바꿈, 3줄 넘으면 끝 줄 말줄임. |
| `birth.error` | `ui.birthErrorInvalid`, `ui.birthErrorNoLunar`, `ui.birthErrorRange` | birth, result-mine-nobirth | Pretendard 12px | 288 / 340 | 2 | 54 / 64 | 줄바꿈, 2줄 넘으면 끝 줄 말줄임. |
| `birth.next` | `ui.aboutNext` | birth | Pretendard 14px | 248 / 300 | 2 | 40 / 48 | 줄바꿈, 2줄 넘으면 12px까지 줄임, 그래도 넘으면 끝 줄 말줄임. |
| `birth.skip` | `ui.aboutSkip` | birth | Pretendard 14px | 248 / 300 | 2 | 40 / 48 | 줄바꿈, 2줄 넘으면 12px까지 줄임, 그래도 넘으면 끝 줄 말줄임. `birth.next`와 같은 크기, 같은 모양 |
| `wait.text` | `ui.waitText` | wait | 고운돋움 18px | 288 / 340 | 2 | 34 / 40 | 줄바꿈, 2줄 넘으면 끝 줄 말줄임. |
| `result.save` | `ui.saveImage` | result-mine-birth, result-mine-nobirth, result-pair | Pretendard 12px | 120 / 120 | 1 | 11 / 11 | 한 줄, 넘으면 10px까지 줄임, 그래도 넘으면 말줄임. |
| `result.band` | `ui.sharedBand` | result-shared | 고운돋움 16px | 264 / 316 | 1 | 18 / 21 | 한 줄, 넘으면 13px까지 줄임, 그래도 넘으면 말줄임. |
| `result.stat` | `ui.statShare`, `ui.statShareRare` | result-basic, result-shared, result-mine-birth, result-mine-nobirth, result-pair | 고운돋움 16px | 220 / 220 | 1 | 15 / 15 | 한 줄, 넘으면 13px까지 줄임, 그래도 넘으면 말줄임. |
| `result.category` | `results[].category` | result-basic, result-shared, result-mine-birth, result-mine-nobirth, result-pair | Pretendard 12px | 234 / 282 | 1 | 22 / 27 | 한 줄, 넘으면 10px까지 줄임, 그래도 넘으면 말줄임. |
| `result.name` | `results[].name` | result-basic, result-shared, result-mine-birth, result-mine-nobirth, result-pair | 고운돋움 40px | 234 / 282 | 1 | 6 / 7 | 한 줄, 넘으면 30px까지 줄임, 그래도 넘으면 말줄임. |
| `result.scene` | `results[].scene` | result-basic, result-shared, result-mine-birth, result-mine-nobirth, result-pair | 고운돋움 17px | 234 / 281 | 2 | 30 / 36 | 줄바꿈, 2줄 넘으면 끝 줄 말줄임. |
| `result.sectionTitle` | `ui.whyTitle`, `ui.stepTitle`, `ui.friendsTitle`, `ui.sajuTitle`, `ui.pairTitle` | result-basic, result-shared, result-mine-birth, result-mine-nobirth, result-pair | Pretendard 14px | 288 / 340 | 1 | 23 / 28 | 한 줄, 넘으면 12px까지 줄임, 그래도 넘으면 말줄임. |
| `pair.polName` | `ui.pairFriendName`, `ui.pairMyName` | result-pair | 고운돋움 17px | 123 / 149 | 2 | 14 / 18 | 줄바꿈, 2줄 넘으면 14px까지 줄임, 그래도 넘으면 끝 줄 말줄임. 취미 이름을 넣은 뒤의 길이 |
| `pair.label` | `ui.pairLabel` | result-pair | Pretendard 13px | 288 / 340 | 1 | 25 / 30 | 한 줄, 넘으면 11px까지 줄임, 그래도 넘으면 말줄임. |
| `pair.scale` | `ui.pairScaleTop`, `ui.pairScaleHigh`, `ui.pairScaleMid`, `ui.pairScaleLow` | result-pair | 고운돋움 16px | 143 / 197 | 1 | 9 / 13 | 한 줄, 넘으면 13px까지 줄임, 그래도 넘으면 말줄임. 두 자리 숫자 옆, 이모지(약 21px)와 사이(0.25em)를 뺀 글 칸 폭(V140, AQ6-DS7, web 실측). 이모지는 같은 줄 따로 칸 |
| `pair.line` | `pairs[].line` | result-pair | 고운돋움 18px | 288 / 340 | 2 | 34 / 40 | 줄바꿈, 2줄 넘으면 끝 줄 말줄임. |
| `pair.save` | `ui.pairSaveImage` | result-pair | Pretendard 14px | 256 / 308 | 1 | 21 / 25 | 한 줄, 넘으면 12px까지 줄임, 그래도 넘으면 말줄임. 테두리 버튼 안쪽 16을 뺀 폭(AQ5 F22) |
| `why.line` | `results[].why[]` | result-basic, result-shared, result-mine-birth, result-mine-nobirth, result-pair | 고운돋움 16px | 270 / 322 | 2 | 36 / 44 | 줄바꿈, 2줄 넘으면 끝 줄 말줄임. 항목 2~3개, 앞 점 자리 18을 뺀 폭 |
| `why.saju` | `saju.why.*` | result-mine-birth, result-pair | 고운돋움 16px | 270 / 322 | 2 | 36 / 44 | 줄바꿈, 2줄 넘으면 끝 줄 말줄임. 앞 점 자리 18을 뺀 폭 |
| `step.text` | `results[].step` | result-basic, result-shared, result-mine-birth, result-mine-nobirth, result-pair | 고운돋움 18px | 288 / 340 | 3 | 51 / 60 | 줄바꿈, 3줄 넘으면 끝 줄 말줄임. |
| `friends.name` | `results[].name` | result-basic, result-shared, result-mine-birth, result-mine-nobirth, result-pair | 고운돋움 17px | 123 / 149 | 1 | 7 / 9 | 한 줄, 넘으면 14px까지 줄임, 그래도 넘으면 말줄임. |
| `friends.line` | `results[].friends[].line` | result-basic, result-shared, result-mine-birth, result-mine-nobirth, result-pair | Pretendard 12px | 123 / 149 | 2 | 22 / 28 | 줄바꿈, 2줄 넘으면 끝 줄 말줄임. |
| `share.button` | `ui.shareButton` | result-mine-birth, result-mine-nobirth, result-pair | Pretendard 14px | 248 / 300 | 2 | 40 / 48 | 줄바꿈, 2줄 넘으면 12px까지 줄임, 그래도 넘으면 끝 줄 말줄임. |
| `share.status` | `ui.linkCopiedNotice`, `ui.linkFailed`, `ui.savedNotice`, `ui.saveFailed` | result-mine-birth, result-mine-nobirth, result-pair | Pretendard 12px | 288 / 340 | 2 | 54 / 64 | 줄바꿈, 2줄 넘으면 끝 줄 말줄임. |
| `saju.chip` | `ui.lackChip`, `ui.bonusChip` | result-mine-birth, result-pair | Pretendard 12px | 150 / 150 | 1 | 14 / 14 | 한 줄, 넘으면 10px까지 줄임, 그래도 넘으면 말줄임. |
| `saju.text` | `saju.filled.*`, `saju.stronger.*` | result-mine-birth, result-pair | 고운돋움 18px | 288 / 340 | 4 | 68 / 80 | 줄바꿈, 4줄 넘으면 끝 줄 말줄임. |
| `saju.bonusName` | `results[].name` | result-mine-birth, result-pair | 고운돋움 17px | 123 / 149 | 1 | 7 / 9 | 한 줄, 넘으면 14px까지 줄임, 그래도 넘으면 말줄임. |
| `year.title` | `ui.yearTitle` | result-mine-birth, result-pair | Pretendard 12px | 254 / 306 | 1 | 24 / 29 | 한 줄, 넘으면 10px까지 줄임, 그래도 넘으면 말줄임. |
| `year.text` | `saju.year.*.text` | result-mine-birth, result-pair | 고운돋움 18px | 254 / 306 | 3 | 45 / 54 | 줄바꿈, 3줄 넘으면 끝 줄 말줄임. |
| `saju.notice` | `ui.sajuNotice` | result-mine-birth, result-pair | Pretendard 11px | 288 / 340 | 2 | 60 / 70 | 줄바꿈, 2줄 넘으면 끝 줄 말줄임. 결과지 맨 아래(AQ5 F19) |
| `saju.app` | `ui.appButton` | result-mine-birth, result-pair | Pretendard 14px | 210 / 262 | 2 | 34 / 42 | 줄바꿈, 2줄 넘으면 12px까지 줄임, 그래도 넘으면 끝 줄 말줄임. 앱 아이콘 28과 사이 10을 뺀 폭 |
| `app.inline` | `ui.appButton` | result-basic, result-shared, result-mine-nobirth | Pretendard 14px | 210 / 262 | 2 | 34 / 42 | 줄바꿈, 2줄 넘으면 12px까지 줄임, 그래도 넘으면 끝 줄 말줄임. 사주 칸 밖 앱 버튼(AQ6 F25, ../app-button.md). 앱 아이콘 28과 사이 10을 뺀 폭 |
| `noBirth.text` | `ui.noBirth` | result-mine-nobirth | 고운돋움 18px | 288 / 340 | 3 | 51 / 60 | 줄바꿈, 3줄 넘으면 끝 줄 말줄임. |
| `noBirth.button` | `ui.noBirthButton` | result-mine-nobirth | Pretendard 14px | 248 / 300 | 2 | 40 / 48 | 줄바꿈, 2줄 넘으면 12px까지 줄임, 그래도 넘으면 끝 줄 말줄임. |
| `visitor.text` | `ui.sharedVisitor` | result-basic, result-shared | 고운돋움 18px | 288 / 340 | 4 | 68 / 80 | 줄바꿈, 4줄 넘으면 끝 줄 말줄임. |
| `visitor.button` | `ui.sharedVisitorButton` | result-basic, result-shared | Pretendard 14px | 248 / 300 | 2 | 40 / 48 | 줄바꿈, 2줄 넘으면 12px까지 줄임, 그래도 넘으면 끝 줄 말줄임. |
| `visitor.count` | `ui.statCount` | result-basic, result-shared | Pretendard 12px | 288 / 340 | 1 | 27 / 32 | 한 줄, 넘으면 10px까지 줄임, 그래도 넘으면 말줄임. |
| `result.retry` | `ui.retry` | result-mine-birth, result-mine-nobirth, result-pair | Pretendard 14px | 248 / 300 | 2 | 40 / 48 | 줄바꿈, 2줄 넘으면 12px까지 줄임, 그래도 넘으면 끝 줄 말줄임. |
| `appBar.text` | `ui.appButton` | result-basic, result-shared, result-mine-birth, result-mine-nobirth, result-pair | Pretendard 16px | 224 / 276 | 2 | 32 / 38 | 줄바꿈, 2줄 넘으면 13px까지 줄임, 그래도 넘으면 끝 줄 말줄임. 하단 앱 막대(../app-button.md) |
| `save.header` | `ui.resultHeader` | save | 고운돋움 52px | 820 / 820 | 1 | 17 / 17 | 한 줄, 넘으면 42px까지 줄임, 그래도 넘으면 말줄임. 1080x1920 |
| `save.category` | `results[].category` | save | Pretendard 32px | 780 / 780 | 1 | 28 / 28 | 한 줄, 넘으면 26px까지 줄임, 그래도 넘으면 말줄임. |
| `save.name` | `results[].name` | save | 고운돋움 104px | 780 / 780 | 1 | 8 / 8 | 한 줄, 넘으면 80px까지 줄임, 그래도 넘으면 말줄임. |
| `save.scene` | `results[].scene` | save | 고운돋움 44px | 780 / 780 | 2 | 38 / 38 | 줄바꿈, 2줄 넘으면 끝 줄 말줄임. |
| `pairSave.title` | `ui.pairTitle` | save-pair | 고운돋움 52px | 820 / 820 | 1 | 17 / 17 | 한 줄, 넘으면 42px까지 줄임, 그래도 넘으면 말줄임. 1080x1920 |
| `pairSave.name` | `ui.pairFriendName`, `ui.pairMyName` | save-pair | 고운돋움 40px | 360 / 360 | 2 | 18 / 18 | 줄바꿈, 2줄 넘으면 32px까지 줄임, 그래도 넘으면 끝 줄 말줄임. 취미 이름을 넣은 뒤의 길이 |
| `pairSave.label` | `ui.pairLabel` | save-pair | Pretendard 36px | 840 / 840 | 1 | 26 / 26 | 한 줄, 넘으면 30px까지 줄임, 그래도 넘으면 말줄임. |
| `pairSave.scale` | `ui.pairScaleTop`, `ui.pairScaleHigh`, `ui.pairScaleMid`, `ui.pairScaleLow` | save-pair | 고운돋움 48px | 728 / 728 | 1 | 16 / 16 | 한 줄, 넘으면 40px까지 줄임, 그래도 넘으면 말줄임. 스티커 폭 840에서 양옆 안쪽 24와 이모지 자리 64를 뺀 폭 |
| `pairSave.line` | `pairs[].line` | save-pair | 고운돋움 48px | 840 / 840 | 2 | 38 / 38 | 줄바꿈, 2줄 넘으면 끝 줄 말줄임. |
| `save.source` | `ui.imageSource` | save, save-pair | Pretendard 36px | 820 / 820 | 1 | 26 / 26 | 한 줄, 넘으면 28px까지 줄임, 그래도 넘으면 말줄임. 앱 아이콘 64와 사이를 뺀 폭 |
| `og.category` | `results[].category` | og | Pretendard 26px | 608 / 608 | 1 | 27 / 27 | 한 줄, 넘으면 20px까지 줄임, 그래도 넘으면 말줄임. 1200x630 |
| `og.name` | `results[].name` | og | 고운돋움 96px | 608 / 608 | 1 | 6 / 6 | 한 줄, 넘으면 72px까지 줄임, 그래도 넘으면 말줄임. |
| `og.scene` | `results[].scene` | og | 고운돋움 34px | 608 / 608 | 2 | 38 / 38 | 줄바꿈, 2줄 넘으면 끝 줄 말줄임. |
| `ogStart.head` | `ui.resultHeader` | og-start | 고운돋움 28px | 608 / 608 | 1 | 23 / 23 | 고정 그림(원고가 바뀌면 design이 다시 그림). 첫 주소 og 그림(README "v2 테스트 첫 주소 OG") |
| `ogStart.title` | `ui.title` | og-start | 고운돋움 76px | 608 / 608 | 2 | 16 / 16 | 고정 그림(원고가 바뀌면 design이 다시 그림). |
| `ogStart.desc` | `ui.startDesc` | og-start | 고운돋움 32px | 608 / 608 | 1 | 20 / 20 | 고정 그림(원고가 바뀌면 design이 다시 그림). |
<!-- quiz-slots-v2:end -->
