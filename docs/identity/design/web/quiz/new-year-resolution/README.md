# 셀프 테스트 2: 신년 목표 (WB2-2, #1471)

`social.myungli-diary.app`의 신년 목표 테스트(주소 `/test/new-year-resolution`)를 web이 구현하는 기준입니다(#1472). 설계는 지휘 메모 `docs/specs/2026-11-30-wb2-quiz-program-design.md`(공통)와 `docs/specs/2026-12-01-wb2-new-year-resolution-design.md`(신년 목표)이고, 문장은 writing 확정 원고 `docs/identity/writing/social/new-year-resolution.ko.yaml`(R54, W90)을 씁니다. web은 생성물 `docs/identity/writing/generated/social/new-year-resolution/ko.json`을 읽습니다.

* **v2(`new-year-resolution-v2`, AQ1, AQ2):** 이 명세를 바탕으로 아래만 다릅니다. v1은 바꾸지 않습니다.
  * 앱 유도 버튼은 [`../app-button.md`](../app-button.md)를 따릅니다(V146).
  * 문항 진행 칸은 문항 수만큼 `repeat(12, 1fr)`입니다. 줄 폭, 칸 사이 4, 정사각, 색 차례, 지금 칸 표시는 그대로이고 칸만 커집니다(412폭 17.1px). 줄이 약 8px 높아져 문항 쪽지가 그만큼 내려갑니다(V147). 진행 글은 writing `progress`("12문항 중 n번째").
  * 생년월일 장 자리(마지막 문항 뒤), 글 자리 상한과 넘칠 때 처리, 소품 규칙은 [`../v2.md`](../v2.md)를 따릅니다(AQ2, V148).
  * 결과지는 아래 "v2 결과지"이고, 글 자리는 아래 "v2 글 자리" 표입니다.
* 시안: [`artifacts/2026-12-02-wb2-resolution/`](../../../artifacts/2026-12-02-wb2-resolution/)(`b1.html` 화면을 해시로, `index.html` 그림 검수). 시안 기록 `design-wb2-resolution`.
* 시안 파일: `b1.html`(해시로 화면과 결과지 상태), `sheet.html`(결과지 상태 비교), `share.html`(공유 그림 틀). 정확한 값의 기준은 시안 파일이고, 이 문서는 web이 구현할 때 지킬 수치와 규칙입니다. 결정 행 V142, V143(확정 원고와 실측), V144(참여 숫자).
* `b1.html`은 문장을 원고 생성물(`copy.json`, 위 ko.json으로 가는 링크)에서 그대로 읽습니다. 해시 뒤 `.<결과 id>`로 그 결과(예 `#result-basic.work-proof`), 끝에 `!nostats`면 참여 숫자 없는 모습입니다.

## 용어 (사용자 2026-12-03, 2차 2026-12-04 #1497, 원고 W90)
화면 글에는 "결심"을 쓰지 않고 "신년 목표"로 씁니다. 판정(메모 2절 판정 5)은 그대로이고, 화면에서 부르는 이름과 표시만 바꿉니다.

| 메모의 말 | 화면에서 부르는 이름(원고 키) | 표시 |
| --- | --- | --- |
| 테스트 이름 | "2027 신년 목표 테스트"(`title`, 결과지 머리). 시작 쪽지는 윗줄 "2027정미년"(`startYear`)과 제목 "신년 목표/추천 받기"(`startTitle`) | |
| 목표 두 칸 | "올해의 추천 목표"(`goalsTitle`) | |
| 주 결심(1위), 곁 결심(2위) | "1위"(`goalRank1`), "2위"(`goalRank2`). 이름표는 출처가 아니라 자리 | 기본 |
| 운 대상(1위 또는 2위) | 사주가 추천한 카드 | 그 카드에만 금색 도장 "사주/추천"(`sealLuck`)과 금빛 번짐 |
| 일치 | "올해의 원픽"(`goalMatch`) | 넓은 쪽지 한 장, 큰 금색 도장 "사주/추천"(`sealMatch`), 반짝이, 축하 한 줄(`match`). 가장 특별하게 |
| 운, 답 | "사주", "응답"(막대 `barLuck` "내 사주", `barAnswer` "내 응답") | |
| 두 결심 엮기 | "둘 다 해볼까요?"(`weaveTitle`) | 띠 쪽지의 작은 제목 |
| 질문에서 드러난 지키는 방식 | "내 실천 스타일"(`styleTitleMine`), 남의 결과는 "이 결과의 실천 스타일"(`styleTitleOther`) | |
| 같이 할 친구 | "올해 같이 하면 좋은 메이트"(`friendsTitle`)와 설명 한 줄(`friendsDesc`) | |
| 대상 7 | 건강, 재력, 성취, 성장, 여행, 관계, 마음(`targets[].name`) | |
| 방식 7 | 갓생러, 루틴형, 인증러, 기록형, 모임러, 작심삼삼삼일형, 걍생러(`ways[].name`) | |
| 대상 × 방식 조합(예: body × routine) | 화면에 쓰지 않음 | 결과 이름과 그림만 |

* 화면에서 뺀 자리(W90 ④): 시작 안내 `startNote`, 문항 아래 안내 `qFoot`, 잠긴 칸 설명 `lockNow`, 일치 막대 이름 `barMatch`(일치면 막대 이름 줄을 비움).
* `/`는 줄바꿈 자리(`startTitle`, `startDesc`, `waitText`, `sealLuck`, `sealMatch`, `year.*.text`), `{이름:조사}`는 받침에 따라 조사를 고르는 자리입니다(`why`). 시안의 `josa()`가 같은 규칙입니다.

## 결과지 글 자리
시작, 대기, 결과지, 공유 그림의 글 자리입니다. **확정 원고의 모든 값(결과 49, 같이 하기 42, 축하 7, 갈린 이유 49가지, 일간 10, 문항 20과 선택지 모두)을 시안에 얹어 360폭과 390폭에서 실측했고 모두 들어갑니다**(2026-12-07, 도구 [`tools/quiz_fit.py`](../../../tools/quiz_fit.py)). 글자 수는 지금 원고에서 가장 긴 문구이고, 상한은 줄 폭과 줄 수입니다. 원고를 바꾸면 이 도구로 다시 잽니다(넘치면 종료 코드 1).

| 칸(원고 키) | 글꼴 | 줄 폭 360 / 390폭 | 줄 | 지금 가장 긴 문구 |
| --- | --- | --- | --- | --- |
| 결과지 머리 `title` | 손글씨 17px | 한 줄(줄바꿈 없음) | 1 | 14자 |
| 저장 버튼 `saveImage` | 본문 13px | 한 줄 | 1 | 7자 |
| 친구가 보냄 띠 `sharedBand` | 손글씨 20px | 띠 안 한 줄 | 1 | 11자 |
| 결과 이름 `results[].name` | 손글씨 30~34px(폭 따라 `clamp(30px, 8.7vw, 34px)`) | 246 / 276px | 2 | 18자 "매일 스트레칭으로 다리 찢기 성공" |
| 한 줄 장면 `results[].scene` | 본문 16px | 246 / 276px | 2 | 35자 |
| 참여 비율 스티커(자리 채움, writing #1504) | 손글씨 18px | 한 줄, 251px 안 | 1 | 16자 "이 결과는 참여자의 1% 미만" |
| 칸 제목 `goalsTitle` `styleTitleMine` `styleTitleOther` `luckTitle` `friendsTitle` | 손글씨 18px | 324 / 354px | 1 | 15자 |
| 메이트 설명 `friendsDesc` | 본문 14px, `--sub`, 균형 줄바꿈 | 324 / 354px | 2 | 30자(지금 한 줄) |
| 목표 카드 이름표 `goalRank1` `goalRank2` | 본문 13.5px | 122 / 137px | 1 | 2자 |
| 목표 카드 큰 글자(대상 이름) | 손글씨 44px, 왼쪽 정렬 | 한 줄 | 1 | 2자(대상 이름 고정) |
| 사주 도장 `sealLuck` | 손글씨 16px | 지름 58 원 안 | 2(`/`에서) | 줄마다 2자 |
| 일치 이름표 `goalMatch` | 손글씨 20px | 252 / 282px | 1 | 6자 |
| 일치 도장 `sealMatch` | 손글씨 20px | 지름 84 원 안 | 2(`/`에서) | 줄마다 2자 |
| 축하 줄 `match` | 손글씨 23px, 가운데 | 252 / 282px | 2 | 29자 |
| 같이 하기 제목 `weaveTitle` | 손글씨 15px | 284 / 314px | 1 | 9자 |
| 같이 하기 `weave[].line`(42) | 손글씨 22px | 281 / 313px | 2 | 34자 |
| 1월 첫 주 제목 `firstTitle` | 손글씨 18px | 236 / 266px | 1 | 14자 |
| 1월 첫 주 `results[].first` | 손글씨 23px | 236 / 266px | 2 | 24자 |
| 실천 스타일 이름 `ways[].name` | 손글씨 30px | 256 / 286px | 1 | 7자 "작심삼삼삼일형" |
| 실천 스타일 설명 `ways[].style` | 본문 15.5px | 256 / 286px | 4 | 73자 |
| 근거 답 머리 `answersTitle` | 손글씨 19px | 한 줄 | 1 | 8자 |
| 근거 답 문항 `questions[].text` | 본문 13.5px | 295 / 325px | 3 | 62자 |
| 근거 답 선택지 `questions[].options[].text` | 손글씨 20px | 295 / 325px | 2 | 27자 |
| 정미년과 나 `yearTitle`, 일간 `dayLabel` | 손글씨 20px, 본문 13px | 달력 머리 양 끝 | 1 | 6자, 7자 |
| 정미년 풀이 `year.*.text`(10) | 본문 14px, 가운데 균형 줄바꿈 | 284 / 314px | 3(`/`에서 한 번 꺾음) | 45자 |
| 막대 이름 `barAnswer` `barLuck` | 본문 12.5px | 4.4em 칸 | 1 | 4자 |
| 막대 범례 `barLegend` | 본문 12px | 한 줄 | 1 | 9자 |
| 갈린 이유 `why`(세 경우 × 대상 쌍) | 손글씨 21px | 284 / 314px | 3 | 36자(조사 넣은 뒤) |
| 라이브러리 안내 `sajuNotice` | 본문 13.5px | 284 / 314px | 2 | 35자 |
| 앱 버튼 `appButton` | 손글씨 20px(사주 칸 안 버튼) | 284 / 314px | 1 | 18자 |
| 잠긴 칸 `lockTitle`, 버튼 `lockButton` | 손글씨 20px | 276 / 306px | 2, 1 | 36자, 13자 |
| 메이트 이름 `results[].name` | 손글씨 17px | 135 / 150px(사진 폭) | 3 | 18자(지금 두 줄) |
| 공유 버튼 `shareButton` | 손글씨 22px | 324 / 354px | 1 | 13자 |
| 나도 해 보기 `meTooTitle`, `meTooText`, `meTooButton` | 손글씨 18px, 본문 15.5px, 손글씨 22px | 264 / 294px | 1, 3, 1 | 7자, 49자, 7자 |
| 누적 참여자(자리 채움, writing #1504) | 본문 13.5px, `--sub`, 가운데 | 시작 324 / 354px, 나도 해 보기 264 / 294px | 1 | 20자 "지금까지 123,456명이 참여했어요" |
| 다시 하기 `retry` | 손글씨 19px | 한 줄 | 1 | 12자 |
| 시작 윗줄 `startYear` | 손글씨 26px | 쪽지 안 161px | 1 | 7자 "2027정미년" |
| 시작 제목 `startTitle` | 손글씨 44px | 쪽지 안 161px | 2(`/`에서) | 줄마다 5자 |
| 시작 소개 `startDesc`, 라벨 `startMeta`, 버튼 `startButton` | 본문 17px, 손글씨 21px, 손글씨 22px | 324 / 354px, 테이프 248px, 버튼 | 2, 1, 1 | 33자, 14자, 4자 |
| 결과 대기 `waitText` | 손글씨 26px | 쪽지 안 96px | 2(`/`에서) | 줄마다 5자 |
| 문항 진행 `progress` | 본문 13px | 한 줄 | 1 | "20문항 중 20번째" |
| 저장 그림, OG 머리 `saveHeader` | 손글씨 56px, 34px | 테이프 라벨 한 줄 | 1 | 11자 |
| 저장 그림, OG 이름과 장면 | 손글씨 88, 70px / 본문 40, 31px | 쪽지 안 두 줄씩 | 2, 2 | 결과지와 같은 원고. 49개 모두 두 줄 안이고 저장 그림 쪽지가 출처 위에서 멈춤(실측 도구) |
| 저장 그림 출처 `imageSource` | 본문 34px | 한 줄 | 1 | 18자 "명리일기 2027 신년 목표 테스트" |

* 쪽지 위에 얹는 글은 쪽지 그림의 위 접착띠(약 36px)와 오른쪽 아래 말린 귀퉁이(약 56×56)에 닿지 않게 여백을 둡니다. 실측 도구가 글자 상자와 이 두 영역의 겹침도 봅니다. 그래서 1월 첫 주와 실천 스타일 쪽지의 아래 안쪽 여백을 58로, 목표 카드 큰 글자를 왼쪽 정렬로 두었습니다.
* 지휘가 #1509에 적은 글자 수 넘침(결과 이름 16자, 같이 하기 30자, 축하 줄 26자 등)은 옛 상한 표의 글자 수 셈이고, 실제 폭으로 재면 위 칸 조정(결과 이름 글꼴 폭 따라 줄임, 축하 쪽지 옆 여백 14로, 사주 칸 버튼 20px, 갈린 이유와 정미년 풀이 세 줄) 뒤 모두 들어갑니다. writing에 돌려보낼 줄은 없습니다.
* 저장 그림 출처는 원고 `imageSource`("명리일기 2027 신년 목표 테스트")를 씁니다. 전의 "앱 이름만"(사용자 2026-12-03)보다 뒤에 사용자가 R54에서 모든 줄을 확정했고 신년 취미와도 같은 형식입니다. 1080폭에서 앱 아이콘과 한 줄로 들어갑니다.

## 참여 숫자 (D148, #1505, V144)
결과 비율("이 결과는 참여자의 K%")과 누적 참여자("지금까지 N명이 참여했어요")를 붙이는 자리입니다. 문구는 writing #1504가 정하고, 위 문장은 메모의 말로 둔 자리 채움입니다. 숫자는 결과 화면이 뜬 뒤 따로 받으므로(메모 3절), **숫자가 늦게 오거나 오지 않아도 다른 칸이 움직이지 않는 자리**에 둡니다.

| 자리 | 모양 | 숫자가 없을 때 |
| --- | --- | --- |
| 결과 비율: 1칸 사진 위 스티커(기본, 친구가 보냄, 내 결과 모두. 결과별 공개 값) | 노란 테이프 라벨(`tape-yellow` 9칸, 좌우 26px), 손글씨 18px 한 줄, −4도. 폴라로이드 왼쪽 −12, 아래 52(이름 쪽지가 덮는 34 위)에 `position: absolute`. 숫자가 오면 톡 튀어나옴(`pop`, 움직임 줄이기면 바로) | 스티커를 그리지 않음. 사진만 |
| 누적 참여자: 시작 화면 버튼 아래 | 본문 13.5px `--sub` 가운데 한 줄, 버튼 아래 −8(시작 칸 사이 22에서) | **줄 높이(1.5em)는 늘 비워 둡니다.** 시작 화면은 세로 가운데 정렬이라 줄이 늦게 붙으면 전체가 반 줄 올라가기 때문입니다. 글자는 없어 빈칸으로 보이지 않습니다 |
| 누적 참여자: "나도 해 보기" 쪽지 버튼 아래(기본, 친구가 보냄) | 같은 글꼴, 버튼 아래 10 | 줄을 그리지 않음. 이 쪽지가 결과지 마지막 칸이라 늦게 붙어도 위가 밀리지 않습니다 |

* 비율과 누적을 내 결과 사주 칸이나 공유 그림에는 넣지 않습니다(메모 1절의 두 숫자만, 공유 그림은 주 결과만).
* 화면 읽기 도구: 스티커는 사진 `alt` 뒤가 아니라 그 자체 글로 읽힙니다(`aria-hidden` 두지 않음). 숫자가 늦게 붙어도 `aria-live`로 알리지 않습니다(부가 정보).

## 화면 (톤: B1 쪽지, 사용자 2026-12-03)
크림 종이 위에 실물 포스트잇, 마스킹 테이프, 문구 소품을 붙이는 톤입니다. 앱 색과 글꼴은 맞추지 않습니다(outpost). 라이트 고정.

### 공통
| 항목 | 값 |
| --- | --- |
| 바탕 | `#f8f4ea` 위에 [`props/paper.webp`](props/paper.webp) 512px 반복 |
| 글꼴 | 제목과 손글씨 Gaegu 700, 본문 고운돋움(Gowun Dodum) 400 |
| 색 | 글 `#2b2523`, 보조 `#6b5f5a`, 빨강 `#ff5c5c`(버튼), 진한 빨강 `#e5484d`(마커, 칸 제목) |
| 폭 | 최대 430, 안쪽 18 |
| 소품 | 이 폴더의 [`props/`](props/) webp 17장(바탕 종이 말고는 투명): 종이 `paper`, 쪽지 `note-yellow`, `note-peach`, `note-mint`, `note-lavender`, 테이프 `tape-yellow`, `tape-coral`, `tape-mint`, `tape-lavender`, `tape-kraft`, `tape-white`, 소품 `clip`, `pin`, `magnet`, `star`, `heart`, `pencil`. web은 여기서 읽고, 시안(`artifacts/2026-12-02-wb2-resolution/props`)은 이 폴더로 가는 링크입니다 |
| 쪽지 | `border-image` 9칸(`slice 118 fill`, 폭 64px). **위 접착띠 약 36px, 오른쪽 아래 말린 귀퉁이 약 56×56에 글과 버튼을 두지 않습니다.** 쪽지를 크게 늘이면 두 영역도 같은 비율로 커집니다(폭 150px이면 84, 131) |
| 주 버튼 | 높이 54 이상, 모서리 16, 빨강 바탕 흰 글 Gaegu 22px, 아래 3px 진한 빨강 그림자(누르면 눌림) |
| 마커 선 | SVG 선을 그리는 움직임. 그리기 전에는 투명하게 두고(둥근 선 끝이 점으로 남지 않게) 그릴 때만 보이게 합니다 |
| 움직임 | 쪽지는 위에서 떨어져 붙고(0.62초 스프링), 테이프는 눌려 붙고, 스티커는 톡 튀어나옴. 결과지는 칸이 화면에 들어올 때 차례로 붙음. `prefers-reduced-motion`이면 움직임 없이 바로 보임 |

### 시작
* 쪽지 네 장이 겹쳐 떨어지고(연보라, 민트, 복숭아, 맨 위 노랑) 노랑 쪽지에 윗줄 `startYear`(손글씨 26px 진한 빨강)와 제목 `startTitle`(손글씨 44px, `/`에서 두 줄). 제목 밑 마커 줄
* 소개 `startDesc`(본문 17px, `/`에서 두 줄), 노란 테이프 라벨 `startMeta`, 주 버튼 `startButton`, 그 아래 누적 참여자 줄(위 "참여 숫자"). 시작 화면의 생년월일 안내 줄은 뺐습니다(W90, 생년월일 장의 `birthIntro`가 맡음)
* 별, 하트 스티커와 연필이 마지막에 붙음

### 문항
* 진행: 20칸 작은 쪽지(답한 칸은 노랑, 복숭아, 민트, 연보라 차례로 채움), 지금 칸 1.35배와 빨간 펜 동그라미, 오른쪽 `progress`("20문항 중 n번째")
* 문항 쪽지(노랑, 위 테이프, 오른쪽 클립): "Q n" 손글씨 18px 진한 빨강, 문항 손글씨 29px
* 선택지: 색종이 조각(노랑, 복숭아, 민트, 연보라, 흰색 차례, 살짝 기울임), 본문 16.5px. 고르면 빨간 마커 밑줄과 체크가 그려지고 하트 스티커가 붙으며 나머지는 0.45로 흐려짐. 0.65초 뒤 쪽지가 한 장씩 오른쪽 위로 떼어지고, 다음 문항이 왼쪽에서 날아 들어옴. 문항 아래 안내 줄은 없습니다(W90)
* 생년월일 장, 문항 진행 규칙은 신년 취미와 같습니다(메모 머리말)

### 결과 대기
노랑 쪽지 한 장에 `waitText`(손글씨 26px, `/`에서 두 줄)와 연필이 끄적이는 움직임.

### 결과지
**상태는 기본 위에 얹습니다**(신년 취미와 같은 규칙). 추천 목표 두 칸, 둘 다 해볼까요, 근거 답, 사주 칸은 응답과 생년월일에서 나온 값이라 공유 링크로 건너오지 않아 내 결과에서만 보입니다.

| 상태 | 근거 | 보이는 것 |
| --- | --- | --- |
| 기본 | 근거 없음(검색이나 다른 결과에서 넘어옴 등) | 1 결과(참여 비율 스티커), 5 1월 첫 주, 6 실천 스타일(성향만, `styleTitleOther`), 8 메이트(사진만), "나도 해 보기" 쪽지 |
| 친구가 보냄 | 주소에 공유 표시가 있고 내 결과가 아님 | 기본 + 맨 위 산호색 테이프 띠 `sharedBand` |
| 내 결과 | 이 탭의 결과 id가 이 페이지와 같음 | 머리 오른쪽 이미지 저장, 1~9칸 모두(아래). 판정에 따라 3칸과 7칸이 넷으로 갈림 |

| 칸 | 모양 |
| --- | --- |
| 머리 | 왼쪽 `title` 손글씨 17px, 오른쪽(내 결과만) 흰 알약 버튼 `saveImage` 13px |
| 1 결과 | 폴라로이드(폭 86%, 안쪽 10, 아래 30, −2.2도, 위 양쪽 테이프), 그림 `aspect-ratio 1/1.08` `object-fit cover` `object-position 50% 50%`, 왼쪽 아래 참여 비율 스티커. 그 아래에 겹친 노랑 쪽지(위 −34 겹침, 1.6도, 안쪽 40, 22, 58, 22): 이름 손글씨 30~34px 두 줄과 마커 밑줄, 장면 본문 16px, 오른쪽 위 별. **대상 × 방식 조합은 쓰지 않음**. 390×844 첫 화면에 사진과 이름 쪽지가 다 들어옴 |
| 3 올해의 추천 목표 | 칸 제목 `goalsTitle`. 정사각 쪽지 두 장 2열(사이 16, −3도와 2.5도, 첫 장 핀, 둘째 자석): 이름표 `goalRank1`/`goalRank2` 본문 13.5px, 대상 손글씨 44px 왼쪽 정렬(말린 귀퉁이를 피함). 첫 장이 1위(결과 id의 대상). **사주가 추천한 카드에만** 오른쪽 위 금색 도장 스티커(지름 58, 손글씨 16px `sealLuck`, 12도)와 금빛 번짐. 응답에서 온 카드는 표시 없음 |
| 3 일치 | 넓은 노랑 쪽지 한 장(옆 바깥 여백 14, 위 산호 테이프): 이름표 `goalMatch` 손글씨 20px 진한 빨강, 대상 손글씨 76px, 축하 줄 `match` 손글씨 23px. 오른쪽 위 큰 금색 도장(지름 84, `sealMatch`), 반짝이 다섯, 금빛 번짐, 하트. 가장 특별한 표시 |
| 4 둘 다 해볼까요 | 흰 띠 쪽지(양 끝 테이프): 작은 제목 `weaveTitle` 손글씨 15px, 문장 `weave`(1위 대상 main, 2위 대상 side) 손글씨 22px. 일치면 이 칸 없이 3칸의 축하 줄 |
| 5 1월 첫 주 | 복숭아 쪽지(클립, 연필, 안쪽 40, 32, 58, 20): 제목 `firstTitle` 손글씨 18px 진한 빨강, 문장 `first` 손글씨 23px |
| 6 실천 스타일 | 칸 제목 `styleTitleMine`(남의 결과 `styleTitleOther`). 연보라 쪽지(핀, 안쪽 40, 34, 58, 22): 이름 손글씨 30px, 설명 `style` 본문 15.5px. 내 결과만 `answersTitle`과 줄 노트 카드 세 장(문항 번호 손글씨 15px 진한 빨강, 문항 본문 13.5px, 내 답 손글씨 20px에 연보라 마커 밑줄) |
| 7 사주로 본 나의 2027 | 칸 제목 `luckTitle`. 탁상 달력 한 장(위 스프링 고리 넷, 복숭아 머리띠 왼쪽 `yearTitle`, 오른쪽 `dayLabel`): 정(丁), 기(己) 두 칸(십성 손글씨 22px, 대상 민트 알약), 정미년 풀이 `year.*.text` 본문 14px 가운데 균형 줄바꿈, 점수 막대(이름 줄은 대상 이름과 그 아래 `barAnswer`/`barLuck`, 응답 노랑, 사주 민트, 사주 가점 0.1은 산호 빗금, 범례 `barLegend`. 일치면 막대 하나에 아래 이름 줄 없음), 갈린 이유 `why` 손글씨 21px 세 줄까지, 안내 `sajuNotice` 13.5px, 주 버튼 `appButton`(손글씨 20px) |
| 7 잠김(생년월일 없음) | 칸 제목 `luckTitle`. 점선 테두리 반투명 쪽지(위 흰 테이프): `lockTitle` 손글씨 20px, 밑줄 입력, 조용한 버튼 `lockButton`. 두 번째 카드 설명 줄은 없습니다(W90) |
| 8 메이트 | 칸 제목 `friendsTitle`, 그 아래 설명 `friendsDesc`(본문 14px `--sub`, 위 −2, 아래 14, 균형 줄바꿈, 두 줄까지). 폴라로이드 두 장 2열(−3도, 2.5도, 위 테이프, 그림 1:1, 이름 손글씨 17px). 누르면 그 결과 페이지. 내 결과만 아래 주 버튼 `shareButton`과 알림 한 줄(`role="status"`) |
| 기본, 친구 | 8칸 아래 노랑 쪽지: 제목 `meTooTitle`, 안내 `meTooText` 본문 15.5px, 주 버튼 `meTooButton` → 시작, 그 아래 누적 참여자 줄 |
| 9 다시 하기 | 내 결과만. 버튼이 아니라 맨 아래 가운데 손글씨 링크(19px, 회전 화살표 아이콘, 연한 마커 밑줄) `retry` |

## v2 결과지 (AQ2, #1609)
결과지를 "지킬 수 있는 목표 추천"으로 다시 세웁니다(D153 ③④). 결과 이름은 연말에 이룬 성과, 실천 스타일은 그 목표를 고른 근거, 1월 첫 주는 첫걸음입니다. 그래서 칸 차례를 결과 → 추천 목표 → 실천 스타일(근거) → 1월 첫 주(첫걸음)로 둡니다. 위 "결과지" 표의 모양 중 여기 적지 않은 것은 그대로입니다.

| 상태 | 칸 차례 |
| --- | --- |
| 기본, 친구가 보냄 | 머리, 1 결과, 3 실천 스타일(`styleTitleOther`), 4 1월 첫 주, "나도 해 보기" 쪽지. 친구가 보냄은 맨 위 띠 `sharedBand` |
| 내 결과 | 머리(저장 버튼), 1 결과, 2 올해의 추천 목표(또는 일치), 3 실천 스타일(`styleTitleMine`), 4 1월 첫 주, 5 사주로 본 나의 2027(생년월일 없으면 잠김), 6 친구 초대, 7 다시 하기 |

**뺀 칸(F6~F8):** "둘 다 해볼까요?"(`weaveTitle`, `weave`), "이렇게 답했어요"(`answersTitle`과 근거 답 카드), 메이트(`friendsTitle`, `friendsDesc`, 폴라로이드 두 장과 그 아래 공유 버튼). 이 원고 키는 v2 화면에서 읽지 않습니다.

| 칸 | 모양 |
| --- | --- |
| 1 결과 | 사진과 이름 쪽지는 위 "결과지" 1칸 그대로이고, 사진 위 테이프와 별 자리는 [`../v2.md`](../v2.md) 3절입니다. 이름 쪽지 안 차례: 이름(마커 밑줄) → **장면 머리말** `sceneLead`(Gaegu 700 17px, 진한 빨강 `#e5484d`, 한 줄, 위 10) → 장면 `scene`(본문 16px, 줄 높이 1.45, 위 2). 머리말은 1월 첫 주 제목 `firstTitle`과 같은 "작은 빨간 머리" 모양이라 아래 문장이 무엇인지(목표를 이룬 연말의 나) 알려 줍니다(F5). 360×740에서 이름 쪽지 끝이 약 612로 첫 화면 안입니다 |
| 2 올해의 추천 목표 | 칸 제목 `goalsTitle`. 쪽지 두 장 2열(사이 16, −3도와 2.5도, 첫 장 핀, 둘째 자석)은 그대로이고, 정사각 대신 **폭 이상의 높이**(`min-height`가 폭과 같음)로 두 장이 같은 높이로 늘어납니다. 안쪽 40, 16, 58, 16(위 접착띠와 말린 귀퉁이를 피함). 카드 안 차례: 이름표 `goalRank1`/`goalRank2`(본문 13.5px `--sub`) → **동사형 대상 이름** `targets[].name`(Gaegu 700 24px, 줄 높이 1.15, 왼쪽 정렬, 위 4, 두 줄까지) → **구체 목표 이름**(본문 14px, 줄 높이 1.45, 위 8, 세 줄까지). 구체 목표 이름은 그 카드의 대상과 이 결과의 실천 스타일이 만나는 결과의 이름입니다. 1위 카드는 이 결과의 이름, 2위 카드는 2위 대상 × 이 결과 방식의 결과 이름입니다(F4 (3)). 사주 추천 카드의 금색 도장과 금빛 번짐은 그대로 |
| 2위 카드 링크 | 2위 카드 전체가 그 구체 목표의 결과 페이지로 가는 링크입니다(공유 표시 없음, 메이트 칸이 하던 둘러보기 길). 초점 표시는 카드 바깥 3px `#2b2523` 고리. 1위 카드는 지금 페이지라 링크가 아닙니다 |
| 2 일치 | 넓은 쪽지 한 장은 그대로. 안 차례: 이름표 `goalMatch` → 동사형 대상 이름(Gaegu 700 44px, 줄 높이 1.1, 두 줄까지, 전의 76px 두 글자 대신) → 구체 목표 이름(이 결과 이름, 본문 16px, 위 6) → 축하 줄 `match`(위 10). 도장, 반짝이, 하트는 그대로 |
| 3 실천 스타일 | 연보라 쪽지 그대로. 근거 답 카드는 없습니다 |
| 4 1월 첫 주 | 복숭아 쪽지 그대로 |
| 5 사주로 본 나의 2027 | 탁상 달력 그대로이고 막대 이름 줄만 바뀝니다. 대상 이름이 길어져(최대 "일에서 인정받기") 막대 옆 4.4em 칸에 들어가지 않으므로, **막대마다 위에 이름 줄**을 둡니다: 왼쪽 대상 이름(본문 13.5px `--ink`), 사이 6, `barAnswer`/`barLuck`(본문 12.5px `--sub`), 오른쪽 끝 값. 그 아래 막대가 줄 폭 전체입니다(높이, 색, 빗금 그대로). 일치면 이름 줄에 대상 이름만. 십성 칸 아래 대상 알약은 칸 폭까지 늘고 넘치면 줄입니다(`luck.target`) |
| 6 친구 초대 | 칸 제목 없이 주 버튼 하나 `shareButton`(빨강, 위 28). 누르면 공유 표시를 붙인 이 결과 주소와 `shareText`를 보냅니다(전의 메이트 칸 버튼과 같은 일). 아래 가운데 알림 한 줄(`role="status"`, 본문 13.5px `--sub`, 비면 자리 없음). 하단 앱 막대는 이 버튼이 화면에 들어오면 숨습니다(`app-button.md`의 `shareButton`) |
| 7 다시 하기 | 그대로 |

## v2 글 자리 (AQ2, F12)
상한의 근거와 넘칠 때 처리, 확인 방법은 [`../v2.md`](../v2.md) 2절입니다. 표의 사실은 [`slots-v2.json`](slots-v2.json)이고 `python3 docs/identity/design/tools/quiz_slots.py --write`가 이 표를 만듭니다. 상한(자)은 한글 '가' 기준 어림값(띄어쓰기도 한 자)이고, 판정은 실제로 그린 줄 수입니다.

<!-- quiz-slots-v2:start (tools/quiz_slots.py --write) -->
| 자리(`data-slot`) | 원고 키 | 나오는 상태 | 글꼴 | 줄 폭 360 / 412 | 줄 | 상한(자) 360 / 412 | 넘칠 때 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `start.year` | `ui.startYear` | start | Gaegu 700 26px | 161 / 161 | 1 | 7 / 7 | 한 줄, 넘으면 20px까지 줄임, 그래도 넘으면 말줄임. |
| `start.title` | `ui.startTitle` | start | Gaegu 700 44px | 164 / 164 | 2 | 8 / 8 | 줄바꿈, 2줄 넘으면 34px까지 줄임, 그래도 넘으면 끝 줄 말줄임. `/`에서 꺾음, 상한은 두 줄 합 |
| `start.desc` | `ui.startDesc` | start | 고운돋움 17px | 324 / 376 | 2 | 40 / 48 | 줄바꿈, 2줄 넘으면 끝 줄 말줄임. `/`에서 꺾음 |
| `start.meta` | `ui.startMeta` | start | Gaegu 700 21px | 248 / 248 | 1 | 14 / 14 | 한 줄, 넘으면 16px까지 줄임, 그래도 넘으면 말줄임. 테이프 라벨 안 |
| `start.button` | `ui.startButton` | start | Gaegu 700 22px | 312 / 364 | 2 | 34 / 40 | 줄바꿈, 2줄 넘으면 18px까지 줄임, 그래도 넘으면 끝 줄 말줄임. |
| `start.count` | `ui.statCount` | start | 고운돋움 13.5px | 324 / 376 | 1 | 26 / 30 | 한 줄, 넘으면 11px까지 줄임, 그래도 넘으면 말줄임. 숫자 123,456을 넣고 잼 |
| `question.progress` | `ui.progress` | question | 고운돋움 13px | 120 / 120 | 1 | 10 / 10 | 한 줄, 넘으면 11px까지 줄임, 그래도 넘으면 말줄임. |
| `question.text` | `questions[].text` | question | Gaegu 700 29px | 275 / 327 | 4 | 44 / 52 | 줄바꿈, 4줄 넘으면 24px까지 줄임, 그래도 넘으면 끝 줄 말줄임. |
| `question.option` | `questions[].options[].text` | question | 고운돋움 16.5px | 262 / 314 | 2 | 34 / 40 | 줄바꿈, 2줄 넘으면 14px까지 줄임, 그래도 넘으면 끝 줄 말줄임. |
| `birth.back` | `ui.back` | birth | Gaegu 700 19px | 80 / 80 | 1 | 5 / 5 | 한 줄, 넘으면 15px까지 줄임, 그래도 넘으면 말줄임. |
| `birth.title` | `ui.aboutTitle` | birth | Gaegu 700 30px | 324 / 376 | 2 | 26 / 30 | 줄바꿈, 2줄 넘으면 24px까지 줄임, 그래도 넘으면 끝 줄 말줄임. |
| `birth.intro` | `ui.birthIntro` | birth | 고운돋움 16px | 324 / 376 | 3 | 66 / 75 | 줄바꿈, 3줄 넘으면 끝 줄 말줄임. |
| `birth.label` | `ui.birthLabel`, `ui.timeLabel` | birth, result-mine-nobirth | 고운돋움 13px | 120 / 120 | 1 | 10 / 10 | 한 줄, 넘으면 11px까지 줄임, 그래도 넘으면 말줄임. |
| `birth.choice` | `ui.solar`, `ui.lunar`, `ui.leapMonth`, `ui.timeUnknown` | birth, result-mine-nobirth | 고운돋움 15px | 80 / 80 | 1 | 5 / 5 | 한 줄, 넘으면 12px까지 줄임, 그래도 넘으면 말줄임. |
| `birth.privacy` | `ui.birthPrivacy` | birth, result-mine-nobirth | 고운돋움 13px | 276 / 328 | 3 | 69 / 81 | 줄바꿈, 3줄 넘으면 끝 줄 말줄임. |
| `birth.error` | `ui.birthErrorInvalid`, `ui.birthErrorNoLunar`, `ui.birthErrorRange` | birth, result-mine-nobirth | 고운돋움 13px | 276 / 328 | 2 | 46 / 54 | 줄바꿈, 2줄 넘으면 끝 줄 말줄임. |
| `birth.next` | `ui.aboutNext` | birth | Gaegu 700 22px | 312 / 364 | 2 | 34 / 40 | 줄바꿈, 2줄 넘으면 18px까지 줄임, 그래도 넘으면 끝 줄 말줄임. |
| `birth.skip` | `ui.aboutSkip` | birth | Gaegu 700 22px | 312 / 364 | 2 | 34 / 40 | 줄바꿈, 2줄 넘으면 18px까지 줄임, 그래도 넘으면 끝 줄 말줄임. `birth.next`와 같은 크기, 같은 모양 |
| `wait.text` | `ui.waitText` | wait | Gaegu 700 26px | 96 / 96 | 2 | 8 / 8 | 줄바꿈, 2줄 넘으면 20px까지 줄임, 그래도 넘으면 끝 줄 말줄임. `/`에서 꺾음 |
| `result.head` | `ui.title` | result-basic, result-shared, result-mine-birth, result-mine-nobirth, result-match | Gaegu 700 17px | 190 / 242 | 1 | 13 / 17 | 한 줄, 넘으면 13px까지 줄임, 그래도 넘으면 말줄임. 내 결과의 저장 버튼 옆(가장 좁은 경우) |
| `result.save` | `ui.saveImage` | result-mine-birth, result-mine-nobirth, result-match | 고운돋움 13px | 100 / 100 | 1 | 8 / 8 | 한 줄, 넘으면 11px까지 줄임, 그래도 넘으면 말줄임. |
| `result.band` | `ui.sharedBand` | result-shared | Gaegu 700 20px | 290 / 342 | 1 | 17 / 20 | 한 줄, 넘으면 15px까지 줄임, 그래도 넘으면 말줄임. |
| `result.stat` | `ui.statShare`, `ui.statShareRare` | result-basic, result-shared, result-mine-birth, result-mine-nobirth, result-match | Gaegu 700 18px | 251 / 251 | 1 | 17 / 17 | 한 줄, 넘으면 14px까지 줄임, 그래도 넘으면 말줄임. |
| `result.name` | `results[].name` | result-basic, result-shared, result-mine-birth, result-mine-nobirth, result-match | Gaegu 700 31.3~34px | 248 / 300 | 2 | 18 / 20 | 줄바꿈, 2줄 넘으면 24px까지 줄임, 그래도 넘으면 끝 줄 말줄임. 글꼴 `clamp(30px, 8.7vw, 34px)` |
| `result.sceneLead` | `ui.sceneLead` | result-basic, result-shared, result-mine-birth, result-mine-nobirth, result-match | Gaegu 700 17px | 247 / 299 | 1 | 17 / 21 | 한 줄, 넘으면 14px까지 줄임, 그래도 넘으면 말줄임. 새 칸(F5) |
| `result.scene` | `results[].scene` | result-basic, result-shared, result-mine-birth, result-mine-nobirth, result-match | 고운돋움 16px | 247 / 299 | 3 | 48 / 60 | 줄바꿈, 3줄 넘으면 끝 줄 말줄임. |
| `result.blockTitle` | `ui.goalsTitle`, `ui.styleTitleMine`, `ui.styleTitleOther`, `ui.luckTitle` | result-basic, result-shared, result-mine-birth, result-mine-nobirth, result-match | Gaegu 700 18px | 324 / 376 | 1 | 21 / 25 | 한 줄, 넘으면 14px까지 줄임, 그래도 넘으면 말줄임. |
| `goal.rank` | `ui.goalRank1`, `ui.goalRank2` | result-mine-birth, result-mine-nobirth | 고운돋움 13.5px | 122 / 148 | 1 | 9 / 12 | 한 줄, 넘으면 11px까지 줄임, 그래도 넘으면 말줄임. |
| `goal.target` | `targets[].name` | result-mine-birth, result-mine-nobirth | Gaegu 700 24px | 122 / 148 | 2 | 12 / 14 | 줄바꿈, 2줄 넘으면 19px까지 줄임, 그래도 넘으면 끝 줄 말줄임. 동사형 대상 이름(F4 (3)) |
| `goal.name` | `results[].name` | result-mine-birth, result-mine-nobirth | 고운돋움 14px | 122 / 148 | 3 | 27 / 33 | 줄바꿈, 3줄 넘으면 끝 줄 말줄임. 카드의 구체 목표 이름(그 대상 x 내 실천 스타일의 결과 이름) |
| `goal.seal` | `ui.sealLuck` | result-mine-birth | Gaegu 700 16px | 44 / 44 | 2 | 6 / 6 | 줄바꿈, 2줄 넘으면 13px까지 줄임, 그래도 넘으면 끝 줄 말줄임. 지름 58 도장 안, `/`에서 꺾음 |
| `match.label` | `ui.goalMatch` | result-match | Gaegu 700 20px | 252 / 304 | 1 | 15 / 18 | 한 줄, 넘으면 16px까지 줄임, 그래도 넘으면 말줄임. |
| `match.target` | `targets[].name` | result-match | Gaegu 700 44px | 252 / 304 | 2 | 12 / 16 | 줄바꿈, 2줄 넘으면 34px까지 줄임, 그래도 넘으면 끝 줄 말줄임. |
| `match.name` | `results[].name` | result-match | 고운돋움 16px | 252 / 304 | 2 | 34 / 40 | 줄바꿈, 2줄 넘으면 끝 줄 말줄임. |
| `match.cheer` | `match.*` | result-match | Gaegu 700 23px | 252 / 304 | 2 | 26 / 32 | 줄바꿈, 2줄 넘으면 19px까지 줄임, 그래도 넘으면 끝 줄 말줄임. |
| `match.seal` | `ui.sealMatch` | result-match | Gaegu 700 20px | 64 / 64 | 2 | 6 / 6 | 줄바꿈, 2줄 넘으면 16px까지 줄임, 그래도 넘으면 끝 줄 말줄임. 지름 84 도장 안, `/`에서 꺾음 |
| `style.name` | `ways[].name` | result-basic, result-shared, result-mine-birth, result-mine-nobirth, result-match | Gaegu 700 30px | 257 / 309 | 1 | 10 / 12 | 한 줄, 넘으면 24px까지 줄임, 그래도 넘으면 말줄임. |
| `style.text` | `ways[].style` | result-basic, result-shared, result-mine-birth, result-mine-nobirth, result-match | 고운돋움 15.5px | 257 / 309 | 4 | 72 / 84 | 줄바꿈, 4줄 넘으면 끝 줄 말줄임. |
| `first.title` | `ui.firstTitle` | result-basic, result-shared, result-mine-birth, result-mine-nobirth, result-match | Gaegu 700 18px | 236 / 288 | 1 | 15 / 19 | 한 줄, 넘으면 14px까지 줄임, 그래도 넘으면 말줄임. |
| `first.text` | `results[].first` | result-basic, result-shared, result-mine-birth, result-mine-nobirth, result-match | Gaegu 700 23px | 237 / 289 | 2 | 24 / 30 | 줄바꿈, 2줄 넘으면 19px까지 줄임, 그래도 넘으면 끝 줄 말줄임. |
| `luck.yearTitle` | `ui.yearTitle` | result-mine-birth, result-match | Gaegu 700 20px | 180 / 232 | 1 | 10 / 14 | 한 줄, 넘으면 16px까지 줄임, 그래도 넘으면 말줄임. |
| `luck.dayLabel` | `ui.dayLabel` | result-mine-birth, result-match | 고운돋움 13px | 90 / 90 | 1 | 7 / 7 | 한 줄, 넘으면 11px까지 줄임, 그래도 넘으면 말줄임. |
| `luck.stem` | `year.*.stem` | result-mine-birth, result-match | 고운돋움 13px | 115 / 141 | 1 | 9 / 11 | 한 줄, 넘으면 11px까지 줄임, 그래도 넘으면 말줄임. |
| `luck.god` | `year.*.ding`, `year.*.ji` | result-mine-birth, result-match | Gaegu 700 22px | 115 / 141 | 1 | 6 / 7 | 한 줄, 넘으면 17px까지 줄임, 그래도 넘으면 말줄임. |
| `luck.target` | `targets[].name` | result-mine-birth, result-match | 고운돋움 13px | 99 / 125 | 1 | 8 / 10 | 한 줄, 넘으면 11px까지 줄임, 그래도 넘으면 말줄임. 십성 칸 아래 민트 알약(안쪽 8씩) |
| `luck.yearText` | `year.*.text` | result-mine-birth, result-match | 고운돋움 14px | 284 / 336 | 3 | 66 / 78 | 줄바꿈, 3줄 넘으면 끝 줄 말줄임. `/`에서 한 번 꺾음 |
| `luck.barName` | `targets[].name` | result-mine-birth, result-match | 고운돋움 13.5px | 180 / 232 | 1 | 14 / 18 | 한 줄, 넘으면 11px까지 줄임, 그래도 넘으면 말줄임. 막대 위 이름 줄(../v2.md, 막대 옆 4.4em 칸에서 옮김) |
| `luck.barLabel` | `ui.barAnswer`, `ui.barLuck` | result-mine-birth | 고운돋움 12.5px | 60 / 60 | 1 | 5 / 5 | 한 줄, 넘으면 10px까지 줄임, 그래도 넘으면 말줄임. |
| `luck.legend` | `ui.barLegend` | result-mine-birth, result-match | 고운돋움 12px | 284 / 336 | 1 | 26 / 30 | 한 줄, 넘으면 10px까지 줄임, 그래도 넘으면 말줄임. |
| `luck.why` | `why.*` | result-mine-birth, result-match | Gaegu 700 21px | 284 / 336 | 3 | 48 / 57 | 줄바꿈, 3줄 넘으면 17px까지 줄임, 그래도 넘으면 끝 줄 말줄임. 대상 이름을 넣은 뒤의 길이 |
| `luck.notice` | `ui.sajuNotice` | result-mine-birth, result-match | 고운돋움 13.5px | 284 / 336 | 3 | 69 / 81 | 줄바꿈, 3줄 넘으면 끝 줄 말줄임. |
| `luck.app` | `ui.appButton` | result-mine-birth, result-match | Gaegu 700 20px | 218 / 270 | 2 | 26 / 32 | 줄바꿈, 2줄 넘으면 16px까지 줄임, 그래도 넘으면 끝 줄 말줄임. 앱 아이콘 28과 사이 10을 뺀 폭 |
| `lock.title` | `ui.lockTitle` | result-mine-nobirth | Gaegu 700 20px | 276 / 328 | 3 | 48 / 60 | 줄바꿈, 3줄 넘으면 16px까지 줄임, 그래도 넘으면 끝 줄 말줄임. |
| `lock.button` | `ui.lockButton` | result-mine-nobirth | Gaegu 700 20px | 264 / 316 | 2 | 32 / 38 | 줄바꿈, 2줄 넘으면 16px까지 줄임, 그래도 넘으면 끝 줄 말줄임. |
| `invite.button` | `ui.shareButton` | result-mine-birth, result-mine-nobirth, result-match | Gaegu 700 22px | 312 / 364 | 2 | 34 / 40 | 줄바꿈, 2줄 넘으면 18px까지 줄임, 그래도 넘으면 끝 줄 말줄임. 친구 초대 버튼(F8) |
| `invite.status` | `ui.linkCopiedNotice`, `ui.linkFailed`, `ui.savedNotice`, `ui.saveFailed` | result-mine-birth, result-mine-nobirth, result-match | 고운돋움 13.5px | 324 / 376 | 2 | 52 / 60 | 줄바꿈, 2줄 넘으면 끝 줄 말줄임. |
| `meToo.title` | `ui.meTooTitle` | result-basic, result-shared | Gaegu 700 18px | 264 / 316 | 1 | 17 / 21 | 한 줄, 넘으면 14px까지 줄임, 그래도 넘으면 말줄임. |
| `meToo.text` | `ui.meTooText` | result-basic, result-shared | 고운돋움 15.5px | 264 / 316 | 4 | 72 / 88 | 줄바꿈, 4줄 넘으면 끝 줄 말줄임. |
| `meToo.button` | `ui.meTooButton` | result-basic, result-shared | Gaegu 700 22px | 264 / 316 | 2 | 28 / 34 | 줄바꿈, 2줄 넘으면 18px까지 줄임, 그래도 넘으면 끝 줄 말줄임. |
| `meToo.count` | `ui.statCount` | result-basic, result-shared | 고운돋움 13.5px | 264 / 316 | 1 | 21 / 25 | 한 줄, 넘으면 11px까지 줄임, 그래도 넘으면 말줄임. |
| `result.retry` | `ui.retry` | result-mine-birth, result-mine-nobirth, result-match | Gaegu 700 19px | 250 / 300 | 1 | 16 / 19 | 한 줄, 넘으면 15px까지 줄임, 그래도 넘으면 말줄임. |
| `appBar.text` | `ui.appButton` | result-basic, result-shared, result-mine-birth, result-mine-nobirth, result-match | Gaegu 700 20px | 228 / 280 | 2 | 26 / 34 | 줄바꿈, 2줄 넘으면 16px까지 줄임, 그래도 넘으면 끝 줄 말줄임. 하단 앱 막대(../app-button.md) |
| `save.header` | `ui.saveHeader` | save | Gaegu 700 56px | 860 / 860 | 1 | 18 / 18 | 한 줄, 넘으면 44px까지 줄임, 그래도 넘으면 말줄임. 1080x1920, 테이프 라벨(좌우 안쪽 80) |
| `save.name` | `results[].name` | save | Gaegu 700 88px | 714 / 714 | 2 | 18 / 18 | 줄바꿈, 2줄 넘으면 70px까지 줄임, 그래도 넘으면 끝 줄 말줄임. |
| `save.scene` | `results[].scene` | save | 고운돋움 40px | 714 / 714 | 2 | 38 / 38 | 줄바꿈, 2줄 넘으면 끝 줄 말줄임. |
| `save.source` | `ui.imageSource` | save | 고운돋움 34px | 900 / 900 | 1 | 29 / 29 | 한 줄, 넘으면 28px까지 줄임, 그래도 넘으면 말줄임. 앱 아이콘 64와 사이 20을 뺀 폭 |
| `og.header` | `ui.saveHeader` | og | Gaegu 700 34px | 560 / 560 | 1 | 20 / 20 | 한 줄, 넘으면 28px까지 줄임, 그래도 넘으면 말줄임. 1200x630 |
| `og.name` | `results[].name` | og | Gaegu 700 70px | 568 / 568 | 2 | 18 / 18 | 줄바꿈, 2줄 넘으면 56px까지 줄임, 그래도 넘으면 끝 줄 말줄임. |
| `og.scene` | `results[].scene` | og | 고운돋움 31px | 568 / 568 | 2 | 40 / 40 | 줄바꿈, 2줄 넘으면 끝 줄 말줄임. |
| `ogStart.year` | `ui.startYear` | og-start | Gaegu 700 40px | 452 / 452 | 1 | 13 / 13 | 고정 그림(원고가 바뀌면 design이 다시 그림). 첫 주소 og 그림(README "v2 테스트 첫 주소 OG") |
| `ogStart.title` | `ui.startTitle` | og-start | Gaegu 700 92px | 452 / 452 | 2 | 10 / 10 | 고정 그림(원고가 바뀌면 design이 다시 그림). `/`에서 꺾음 |
| `ogStart.meta` | `ui.startMeta` | og-start | Gaegu 700 32px | 420 / 420 | 1 | 16 / 16 | 고정 그림(원고가 바뀌면 design이 다시 그림). 테이프 라벨 |
<!-- quiz-slots-v2:end -->

## 공유 그림
주 결과(그림, 이름, 한 줄)만 담습니다. 목표 두 칸, 운, 생년월일, 조합 태그는 넣지 않습니다(메모 3절). 라이트 고정. 시안 `share.html#save`, `share.html#og`(해시 뒤 `.<결과 id>`).

### 이미지 저장 (1080×1920)
* 종이 바탕(`paper.webp` 1024px 반복). 위 가운데 노란 테이프 라벨 `saveHeader` 손글씨 56px, −2도, 위 96
* 폴라로이드: 왼쪽 160, 위 250, 폭 760, 안쪽 28(아래 76), −2도, 그림 3:4. 위 양쪽 테이프(230×66)
* 이름 쪽지: 노랑 9칸(테두리 폭 150), 왼쪽 120, 오른쪽 110, 위 1190, 1.2도. 이름 손글씨 88px 두 줄과 마커 밑줄, 한 줄 본문 40px 두 줄까지. 글은 쪽지 위에서 98, 아래에서 140 이상 떨어짐(접착띠 84, 귀퉁이 131). 오른쪽 위 별, 왼쪽 아래 연필
* 아래 가운데 출처: 앱 아이콘 64(모서리 22%)와 `imageSource`("명리일기 2027 신년 목표 테스트") 본문 34px 한 줄, 아래 72. 이름 두 줄, 한 줄 두 줄인 가장 긴 경우에도 쪽지가 출처 위에서 멈춤(시안 실측)
* web 구현: 브라우저 안에서 그림(canvas 등)으로 그리고, 글꼴과 그림이 다 불러와진 뒤 그립니다. 휴대폰은 Web Share(파일), 안 되면 내려받기(신년 취미와 같음)

### 링크 미리보기 OG (1200×630)
* 왼쪽 폴라로이드: 왼쪽 64, 위 52, 폭 340, 안쪽 14(아래 40), −4도, 그림 3:4, 위 산호 테이프
* 오른쪽 위 노란 테이프 라벨 `saveHeader` 손글씨 34px(왼쪽 540, 위 26, −2도)
* 오른쪽 이름 쪽지: 노랑 9칸(테두리 폭 120), 왼쪽 470, 오른쪽 56, 위 108, 1도. 이름 손글씨 70px 두 줄(76px이면 가장 긴 이름이 세 줄), 한 줄 본문 31px 두 줄까지. 오른쪽 위 별
* 사진 아래 연필(폭 190, 왼쪽 150, 위 540, −8도)
* 출처: 왼쪽 480, 아래 30, 앱 아이콘 40과 "명리일기" 본문 23px(OG는 앱 이름만, 원고 키 없음)
* 빌드 때 결과 49개마다 만듭니다


### v2 테스트 첫 주소 OG (1200×630, AQ2)
`new-year-resolution-v2` 첫 주소(`/test/new-year-resolution-v2/`)의 `og:image`는 [`og-start.jpg`](og-start.jpg)입니다(F11, E10, V149). 결과 페이지 OG(위)와 따로이고 v1 첫 주소에는 쓰지 않습니다(E13).

* 파일: JPEG 1200×630, 품질 88(107KB). web은 빌드에 그대로 싣고 `og:image`, `og:image:width` 1200, `og:image:height` 630, `og:image:alt`(페이지 제목 `ui.title`)를 둡니다. `og:image`는 절대 주소입니다(결과 OG와 같음).
* 그림: B1 쪽지 톤. 왼쪽에 결과 그림 폴라로이드 세 장(결승선 `body-godsaeng`, 여행 셀카 `travel-proof`, 모닥불 `people-routine`, 폭 252, −9도, −2도, 8도, 위 마스킹 테이프), 오른쪽 노란 포스트잇(왼쪽 610, 위 64, 540×430, 1.4도, 9칸 테두리 64)에 `startYear` 손글씨 40px 진한 빨강과 `startTitle` 손글씨 92px 두 줄(`/`에서)과 빨간 마커 밑줄, 쪽지 아래 노란 테이프 라벨 `startMeta` 손글씨 32px(−3도). 별, 하트, 연필, 왼쪽 아래 앱 아이콘 40과 "명리일기" 본문 23px
* 글은 writing 원고 `startYear`, `startTitle`, `startMeta`를 그대로 그린 고정 그림입니다. 이 문구가 바뀌면 design이 [`../../../artifacts/2026-12-09-aq2-og-start/build.py`](../../../artifacts/2026-12-09-aq2-og-start/build.py)로 다시 만듭니다(원고 생성물에서 읽음). 글은 낱말 단위로 꺾고(`keep-all`), 소품과 겹치지 않습니다.

## 결과 그림
| 항목 | 값 |
| --- | --- |
| 목록 | [`results.json`](results.json): 대상 7개(`id`, 이름) × 결과 7개(`id`, 이름, 그림 경로, Stitch 프로젝트와 화면 id). 이름은 writing 확정 원고(R54)의 `results[].name` |
| 파일 | `results/<결과 id>.webp`, 49장 |
| 크기 | 720×960(세로 3:4), webp 품질 82, 장당 평균 56KB(최대 126KB) |
| 결과 id | 메모 1절 그대로 `<대상 id>-<방식 id>`(`body-routine`, `money-restart`) |
| 그림 안 | 같은 캐릭터 하나가 결과마다 나오고, 대상의 사물 하나와 방식의 소품 하나를 둠. 글자, 숫자, 상표 없음 |

* **확정 원고에 맞춰 다시 그림**(#1509, V143, 2026-12-07, 사용자 검수 끝 2026-12-08): R54에서 결과 이름과 장면이 바뀌어 49장을 새로 그렸습니다. 42장은 프로젝트 하나에서 짧은 지시문으로, 7장은 먼저 긴 지시문으로 받은 묶음 2~4에서 왔습니다(`results.json`). 모두 896×1200 원본을 자르지 않고 줄였습니다. 1차로 받은 47장 중 책상 앞 정면 구도가 15장이라 결과 문장의 장소로 11장을 다시 그렸고, 다리 찢기 자세가 어색한 장은 앞에서 본 다리 찢기로, 글자(여권, 도장 카드), 숫자(달력), 노란 후드, 찌푸린 얼굴, 실제 명소를 닮은 풍경이 나온 장도 다시 그렸습니다.
  * **사용자 1차 검수**(2026-12-08, 검수 페이지의 다시 그림 표시와 코멘트): 13장을 다시 그렸습니다. 실내에서 신발을 신은 장(6장), 끊긴 요가 매트, 의자 없이 의자에 앉은 자세(양반다리로), 이불을 뚫고 나온 다리와 켜진 불, 한쪽이 이상한 눈, 팔 세 개, 구멍이 너무 크고 동전이 쌓인 저금통, 낡은 기차, 중고 거래 장면("중고 거래 앱은 당근이 유명하니 아이콘을 그대로 가져오지 말고 당근을 상징으로"라는 코멘트에 따라 휴대폰 화면에 주황 당근 그림만)입니다. 매트 이음선과 천장에서 내려온 가는 세로선 두 장은 생성 뒤 OpenCV inpaint로 지웠습니다(`results.json`의 `retouch`).
  * **사용자 2차 검수**(2026-12-08): 다시 그린 13장을 승인했습니다. 나머지 36장에서 집 안인데 운동화를 신은 9장을 제안했고, 카페처럼 신발을 신을 수 있는 실내로 보이는 장은 사용자가 빼서 4장(money-easy, money-restart, study-log, travel-restart)을 양말 차림으로 다시 그렸습니다. 여권 표지에 다시 생긴 PASSPORT 글자와 세로선 하나는 inpaint로 지웠습니다. 신발 기준은 집 안이면 양말, 카페, 사무실, 공방, 탈것처럼 신발을 신고 들어가는 곳이면 운동화입니다.
* **이전 판 확정**(사용자 2026-12-03, 3차 검수 뒤, 원고 전 판): 49장. 측정값은 720×960 webp 장당 평균 46KB(최대 84KB), 선명도(라플라시안 분산) 묶음별 680~736으로 고릅니다. 화풍은 두 결(9:16에서 자른 그림과 첫 3:4 묶음은 색연필 결이 진하고 배경 소품이 많음, 나중 두 프로젝트는 매끈하고 여백이 넓음)이 섞여 있으나, 결과지는 한 장씩 보이므로 맞추지 않고 확정했습니다.
* **캐릭터**(사용자 2026-12-03, 메모 5절 고침은 지휘에 요청함): 새싹 머리 단발, 민트 후드, 남색(#2F3E5C) 조거 팬츠, 흰 양말. 바깥 장면은 코랄 운동화, 실내 장면은 양말만(이전 판). R54 판도 같습니다. 처음에는 짧은 지시문에 운동화를 적어 실내에서도 신발을 신었고, 사용자 검수(2026-12-08)에서 고쳤습니다. 모임 결과의 친구 둘은 포니테일에 버터색 스웨터와 갈색 바지, 곱슬머리에 코랄 스웨터와 회색 바지. 하의 색을 정하지 않으면 다리가 피부색으로 그려지니 지시에서 빼지 않습니다.
* **유사 캐릭터 점검**(2026-12-03, 웹 검색과 카카오, LINE 상품 6건 직접 확인): 머리 위 떡잎은 카카오와 LINE에만 10종 넘게 쓰인 흔한 모티프이고, 사람, 단발, 머리 위 떡잎, 민트 후드를 함께 가진 캐릭터는 찾지 못했습니다. 가장 가까운 것은 카카오 "말랑한 새싹씨"(떡잎, 점 눈, 볼)이나 사람이 아닌 덩어리 몸이라 혼동 위험은 낮습니다. 인스타그램 개인 작가는 로그인 문제로 보지 못했으니 출시 전에 대표 그림을 역이미지 검색합니다.
* **방식의 소품**: 갓생은 빽빽한 계획표와 스톱워치, 루틴은 알람 시계, 인증은 휴대폰 사진, 기록은 공책, 모임은 친구 둘, 작심삼일은 사흘 지우고 새로 동그라미 친 탁상 달력(숫자 없음), 걍생은 늘어진 자세.
* **비율은 3:4**(사용자 2026-12-03). Stitch에 9:16을 시키면 가운데를 3:4쯤 그린 뒤 위아래를 덧그려 흐린 잔상이 생겨서, 3:4로 그립니다. 9:16 공유 그림은 이 그림을 종이에 붙인 사진처럼 얹는 틀로 만듭니다(지휘 메모 5절의 9:16은 고침 요청).
* 표시는 `object-fit: cover`이고 결과지 사진 칸(1:1.08)은 `object-position: 50% 50%`.
* **바탕 잔무늬**: Stitch 그림의 빈 벽과 바닥에는 약 30~50px 간격의 사선이나 가로 격자 잔무늬가 생깁니다. 손그림 질감이 아니라 생성 과정에서 생기는 규칙 무늬라 지시 문장으로는 없어지지 않습니다. 그래서 49장 모두 [`tools/flat_background.py`](../../../tools/flat_background.py)(sigma 16)로 빈 바탕만 고르게 폈습니다. 새로 그린 그림도 같은 도구를 거칩니다. 기본 Python이 3.13을 넘으면 scipy 1.14.1 wheel이 없어 빌드가 실패하니 `uv run --python 3.12 ...`로 돌립니다.
* **다시 그릴 때**(Stitch, 기기 종류 `AGNOSTIC`, 지시에 `Portrait 3:4`, 2026-12-07 R54 판에서 바꿈):
  * **한 번에 한 장씩** 보내고, 앞 장이 돌아온 뒤에 다음 장을 보냅니다. 한 메시지에 둘 이상 보내면 `The caller does not have permission`으로 거절됩니다.
  * **지시문은 짧게** 씁니다. 화풍과 캐릭터 몸 묘사(체형, 다리, 발, 양말, "맨다리 없음")를 길게 적은 지시문은 같은 오류로 입구에서 거절됩니다. 장면 한두 문장만 보내면 통과하고, Stitch가 스스로 화풍과 캐릭터를 풀어 씁니다. 그래서 첫 장부터 같은 프로젝트에 모아 그리고, 지시문은 "이 프로젝트 앞 그림과 같은 화풍, 같은 주인공(민트 후드, 남색 조거, 코랄 운동화, 새싹 단발)" 한 줄 + 장면 + "모든 부분을 칠함"으로 씁니다. 앞 그림이 캐릭터 참조로 붙어 주인공이 같게 나옵니다. R54 판은 앞서 긴 지시문으로 받은 10장을 빼고 모두 한 프로젝트에서 그렸습니다(`results.json`의 `stitchProject`).
  * 거절되면 같은 지시문을 다시 보내지 않고 장면을 줄여 다른 요청으로 보냅니다.
  * **실내 장면은 캐릭터 줄의 신발을 `white socks, no shoes`로 바꿉니다.** 이 짧은 문구는 거절되지 않았습니다. 이불, 탁자에 가려 발이 안 보이는 장면은 하의와 발을 아예 적지 않습니다(적으면 Stitch가 운동화를 채워 넣기도 합니다).
  * **침대에서 자는 장면**("sleeps", "asleep in bed", "몸 전체를 이불 아래")은 거절됩니다. "눈을 감고 쉬며 베개에 머리를 두고 이불을 덮음"처럼 풀어 쓰면 통과합니다.
  * 혼자 나오는 장면은 "Only one person in the picture"를 넣습니다. 빼면 바로 앞에 그린 장면의 친구나 소품이 섞여 들어온 적이 있습니다.
  * **번짐**: Stitch는 첫 그림과, 그때그때 고른 앞 그림 하나를 참조로 붙입니다. 그래서 고칠 장을 같은 장면 문장으로 다시 보내면 앞 판을 거의 그대로 베끼고(자세, 매트 이음선, 신발까지), 바로 앞에 그린 다른 결과의 소품이 섞이기도 합니다. 한 번 베낀 결과가 나오면 문장을 덧붙이지 말고 장소, 시점, 자세를 바꿔 구도째 새로 적습니다. 같은 대상 줄의 두 결과가 같은 방, 같은 자세가 되지 않았는지도 봅니다(people-easy와 people-restart가 한때 같은 소파 그림이 됨). 장당 세 번을 넘기면 멈추고 보고합니다.
  * 장면은 결과 문장의 장소로 정하고 책상 앞 정면 구도는 몇 장만 씁니다. 사물이 뜨지 않게 하려고 책상 장면을 여러 장에 쓰면 49장 중 15장이 같은 구도가 됩니다.
  * "Friendly faces with soft relaxed eyebrows"를 넣습니다. 빼면 주인공과 곱슬머리 친구의 눈썹이 찌푸려져 화난 얼굴처럼 보이는 장이 많습니다.
  * 달력, 여권, 간판처럼 글자가 들어가기 쉬운 물건은 "숫자 없음", "민무늬 표지"를 장면 문장 안에 직접 적습니다.
  * 노트북은 "로고 없는 민무늬 뚜껑", 탈것은 "실제 차종을 닮지 않은 장난감 같은 버스"로 적습니다(상표 금지).
  * 지시 문장은 `results.json`의 프로젝트와 화면 id로 Stitch에서 찾습니다.
