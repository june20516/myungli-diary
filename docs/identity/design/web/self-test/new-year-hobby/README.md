# 셀프 테스트 1: 신년 취미 (WB2-1, #1417)

`social.myungli-diary.app`의 신년 취미 테스트를 web이 구현하는 기준입니다(#1418). 설계는 지휘 메모 `docs/specs/2026-11-30-wb2-self-test-program-design.md`(공통)와 `docs/specs/2026-11-30-wb2-new-year-hobby-design.md`(신년 취미)이고, 문장은 writing #1416 원고를 씁니다.

* 시안: [`artifacts/2026-11-30-wb2-hobby/`](../../../artifacts/2026-11-30-wb2-hobby/)(`hobby.html` 화면 일곱 개를 해시로, `og.html` OG 틀, `index.html` 비교판). 시안 기록 `design-wb2-hobby`.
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

## 화면 공통
* 한 열, 최대 폭 480 가운데. 좌우 여백 `--space-16`. 바탕 `--color-bg-base`, 기본 글자 Pretendard 16px, 줄 높이 1.55, `word-break: keep-all`.
* 위 막대: 높이 56, 왼쪽에 앱 아이콘 28(모서리 7)과 "명리일기"(`--type-label-lg`), 오른쪽에 44×44 아이콘 버튼(결과지는 공유).
* 버튼: 높이 52, `--radius-full`, `--type-label-lg`. 주 버튼은 `--color-action-primary` 바탕과 `--color-action-on-primary` 글자, 테두리 버튼은 1.5px `--color-action-primary` 안쪽 선, 조용한 버튼은 `--color-bg-sheet` 바탕과 `--border-width-hairline` `--color-line` 안쪽 선.
* 칸(시트): `--color-bg-sheet`, `--radius-lg`, 안쪽 여백 `--space-24`, 칸 사이 `--space-16`. 칸 제목 `--type-title`, 아래 설명 한 줄 `--type-body-ui` `--color-text-secondary`, 위 간격 `--space-4`.
* 다크: 토큰이 `prefers-color-scheme`로 바뀝니다. 그림과 결과 카드 위 글자색은 테마와 상관없이 같습니다.
* 포커스 `:focus-visible` 2px `--color-action-primary`, 바깥 간격 3px. 움직임은 결과 대기 하나이고 `prefers-reduced-motion`이면 멈춥니다.
* 사용자에게 보이는 글에 긴 대시, 범위 대시, 가운뎃점을 쓰지 않습니다(D93).

## 시작
* 바탕 `--gradient-today`(화면 전체). 위 막대 아래에 결과 카드 세 장 부채(높이 `clamp(260px, 44svh, 380px)`, 카드 폭 42%, 9:16, `--radius-lg`, `--shadow-raised`, 양옆 카드 ±8도 기울임, 가운데 카드 앞). 세 장은 대분류가 다른 결과로 고릅니다(시안은 클라이밍, 뜨개질, 와인).
* 제목 `--font-family-sentence` 32px 줄 높이 1.25 가운데, 설명 `--color-text-secondary`, 사실 알약 셋(높이 30, `--color-chip-bg`, hairline `--color-badge-ordinary-border`, `--type-label-md`): 문항 수, 걸리는 시간, 결과 수.
* 맨 아래 주 버튼 "시작하기"(아래 여백 `--space-24` + safe area).
* **친구 링크로 들어옴:** 위 막대 아래에 친구 결과 띠(시트 바탕, `--radius-lg`, `--shadow-raised`, 안쪽 `--space-12`, 왼쪽 그림 56 폭 3:4 `--radius-sm`, 작은 설명 `--type-caption-md`와 한 줄 `--type-label-lg`).

## 문항
* 위: 44 뒤로 버튼, 가운데 "n / 13"(`--type-label-md`, 고정폭 숫자). 아래 진행 막대 높이 4, `--color-line` 위에 `--color-action-primary`.
* 문항 `--font-family-sentence` 26px 줄 높이 1.4, `text-wrap: balance`, 위 `--space-48` 아래 `--space-32`, 좌우 `--space-24`.
* 선택지: 세로로 사이 `--space-12`. 최소 높이 56, 안쪽 `--space-16` `--space-20`, `--radius-lg`, 시트 바탕에 hairline `--color-line`, 16px 굵기 500 왼쪽 맞춤. 고르면 2px `--color-action-primary` 안쪽 선과 `--color-ohaeng-wood-bg` 바탕을 0.25초 보인 뒤 다음 문항으로 넘어갑니다. "다음" 버튼은 없고, 뒤로 가서 고른 것을 바꿉니다.

## 결과 대기
* 가운데에 9:16 카드 세 장 덱(폭 160, 양옆 카드 ∓7도), 맨 앞 카드가 1.2초 주기로 살짝 들렸다 내려옵니다. 아래 한 줄 `--type-sentence-card` `--color-text-secondary`, `role="status"`. 약 1초 뒤 결과 주소로 갑니다.

## 결과지
신년 취미 메모 3절의 일곱 칸입니다.

1. **결과 카드(스토리 카드):** 좌우 `--space-16`, 9:16, `--radius-xl`, `--shadow-raised`. 그림을 꽉 채우고 위에 그라데이션 두 겹: 아래에서 `rgb(27 27 26 / 0.86)` 0% → `0.6` 26% → 0 52%, 위에서 `0.32` 0% → 0 16%. 글자는 흰색.
   * 위 줄(위 `--space-16`, 좌우 `--space-20`, `--type-caption-md`, 불투명도 0.92): 왼쪽 테스트 이름, 오른쪽 "명리일기". 캡처한 그림만 퍼져도 어디서 왔는지 보이게 합니다.
   * 아래 묶음(좌우와 아래 `--space-24`): 대분류 알약(높이 26, 흰색 18% 바탕, 흰색 36% 1px 안쪽 선, `--type-caption-md`), 이름 `--font-family-sentence` 44px 줄 높이 1.15(위 `--space-12`), 한 줄 `--type-sentence-card`(위 `--space-8`, 두 줄까지).
   * 한 줄의 글 폭은 390 화면에서 310px(17px 고운돋움 한글 줄당 약 18자)이고 두 줄까지입니다. writing 원고는 이 안에 들어야 합니다(OG는 660px, 34px로 줄당 약 19자라 같은 문장이 두 줄 안).
   * 390×844에서 카드가 첫 화면 안에 다 들어옵니다(위 막대 56 + 카드 636). 이 첫 화면 캡처가 곧 공유 그림입니다.
2. **친구와 나**(친구 링크로 들어와 마친 사람만, 결과 카드 바로 아래): 두 결과 작은 카드(친구, 나)와 같이 할 취미 한 줄. 짝 규칙과 문구는 나중에 정합니다(메모 8절).
3. **왜 너인지:** 성향 2~3줄. 줄마다 `--type-sentence-body`, 위아래 `--space-12`, 줄 사이 hairline `--color-line`.
4. **이번 주 첫걸음:** 시트 바탕 대신 `--gradient-today`. 문장 `--type-sentence-card`, 위 `--space-12`.
5. **같이 할 친구:** 작은 카드 2열(사이 `--space-12`, 위아래 `--space-16`): 그림 3:4 `--radius-md`, 대분류 `--type-caption-md` `--color-text-secondary`, 이름 `--type-label-lg`. 누르면 그 결과 페이지. 아래 주 버튼 "친구야 같이할래?"(공유 아이콘 20).
6. **내 사주로 보기:**
   * 입력: 양력과 음력 segmented(바탕 `--color-bg-base`, 고른 쪽 시트 바탕), 생년월일, 태어난 시각과 "모름" 체크. 입력 칸 높이 48, `--radius-md`, 글자 16px(iOS 확대 방지), hairline `--color-badge-ordinary-border`. 이름표 `--type-label-md` `--color-text-secondary`.
   * 계산 버튼 바로 위에 "이 기기 안에서만 계산" 안내 한 줄(`--type-caption-md` `--color-text-secondary`).
   * 결과(입력 아래, hairline 구분선 뒤 `--space-24`, 묶음 사이 `--space-20`):
     * 오행 분포는 앱 컴포넌트 `ohaeng-bar`(`components/saju.json`) 그대로: 한 줄 비례 막대(높이 10, 칸 사이 2, 칸마다 `--color-swatch-border` 1px 안쪽 선, 0개는 칸 없음)와 범례 5칸(견본 12, 이름과 개수 `--type-caption-md`, 0개는 견본 불투명도 0.35와 개수 `--color-text-secondary`). 순서 목, 화, 토, 금, 수. 색 `--color-ohaeng-<wood|fire|earth|metal|water>-swatch`.
     * 올해 채울 취미: 그림 96 폭 3:4와 오른쪽 글(모자란 기운 견본과 이름 `--type-caption-md`, 취미 이름 `--type-title`, 한 줄 설명). 누르면 그 결과 페이지.
     * 2027 정미년과 나: `--gradient-today` 상자(`--radius-md`, 안쪽 `--space-20`), 작은 제목 `--type-caption-md`, 문장 `--type-sentence-card`.
     * 공개 라이브러리 안내 한 줄(`--type-caption-md` `--color-text-secondary`)과 테두리 버튼 "앱에서 자세히 보기".
7. **더 보기:** 조용한 버튼 둘, 다시 하기와 49가지 둘러보기(사이 `--space-12`). 맨 아래 작은 링크 줄(앱 소개, 처리방침), 44 높이.

## 49가지 둘러보기
* 제목 `--type-display`. 대분류마다 작은 제목(`--type-label-lg` `--color-text-secondary`)과 3열 작은 카드(사이 `--space-16` `--space-12`, 그림 3:4, 이름). 내 결과는 그림에 2px `--color-action-primary` 고리(2px 간격).

## OG 이미지 (1200×630)
결과지 1, 2칸만 담습니다(메모 3절). 링크 미리보기가 가운데를 잘라도 이름이 남도록 세로 카드를 왼쪽에 그대로 둡니다.

* 바탕 `--gradient-today` 라이트 값 고정(OG는 다크가 없음).
* 왼쪽(왼쪽 여백 80): 그림 300×533, 모서리 28, `--shadow-raised` 라이트 값.
* 오른쪽(사이 64, 오른쪽 여백 96, 세로 가운데): 대분류 알약(높이 44, 흰색 70% 바탕, 1px `--color-neutral-300` 안쪽 선, Pretendard 500 22px), 이름 Gowun Dodum 96px 줄 높이 1.1(위 24), 한 줄 Gowun Dodum 34px 줄 높이 1.5 `--color-neutral-700`(위 20, 두 줄까지), 아래 앱 아이콘 40과 테스트 이름 Pretendard 600 24px `--color-sage-700`(위 40).
* 결과 49개마다 빌드 때 만듭니다. 오른쪽 글 자리는 660px이고, 가장 긴 이름 "직장인 밴드"가 96px에서 451px(시안 실측, 2026-11-30)이라 49개 모두 한 줄입니다.
