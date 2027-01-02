# 토스판 글 자리 표

`tools/toss_slots.py --write`가 `slots.json`과 `docs/ia/toss.json`에서 만듭니다. 손으로 고치지 않습니다. 읽는 법은 [`README.md`](README.md)에 있습니다.

## toss-home: 신년 리포트

상태: `first` 산 리포트가 없음, `has-reports` 산 리포트가 있음(최근 두 편을 보임), `resume` 결제했지만 아직 쓰지 않은 티켓이 있음, `load-failed` 주문이나 목록을 받지 못함

| 자리 | 누가 | 하는 말 | 상한(자) | 채움 | 줄 | 스타일 | 폭 320 / 390 | 나오는 상태 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `toss-home.hero.title` | 화면 문구 | 첫머리 제목. 태어난 날로 2027년 한 해를 읽는 리포트임을 말함. "2027년의 366일"처럼 달력의 해와 어긋나는 수는 쓰지 않음 | **30** |  | 3 | `toss.hero` 30 | 280 / 350 | 늘 |
| `toss-home.hero.body` | 화면 문구 | 제목 바로 아래 설명. 사주로 본다는 것, 태어난 날과 성별을 넣으면 나온다는 것(others.body와 같은 말), 2027년 2월 4일(입춘)부터 1년을 본다는 것 | **51** |  | 3 | `type.sentence.card` 17 | 280 / 350 | 늘 |
| `toss-home.resume.title` | 화면 문구 | 돈을 이미 냈고 리포트를 아직 만들지 않았다는 알림 제목 | **34** |  | 2 | `type.subtitle` 16 | 240 / 310 | resume |
| `toss-home.resume.body` | 화면 문구 | 다시 결제하지 않고 만들 수 있다는 설명. 사주를 이미 넣은 사람과 아직 넣지 않은 사람 모두에게 맞는 말 | **60** |  | 3 | `type.body.ui` 14 | 240 / 310 | resume |
| `toss-home.resume.cta` | 화면 문구 | 이어서 만들기 버튼. 이때는 아래에 붙은 하나뿐인 버튼이고 새로 보기와 가격은 보이지 않음 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | resume |
| `toss-home.reports.head` | 화면 문구 | 내 리포트 묶음 제목 | **16** |  | 1 | `type.title` 20 | 280 / 350 | has-reports |
| `toss-home.reports.all.cta` | 화면 문구 | 내 리포트를 모두 보는 링크 | **23** |  | 1 | `type.label.lg` 14 | 280 / 350 | has-reports |
| `toss-home.inside.head` | 화면 문구 | 리포트에 담긴 것 묶음 제목. 바로 아래에 실제 결과가 그대로 놓임 | **32** |  | 2 | `type.title` 20 | 280 / 350 | 늘 |
| `toss-home.inside.note` | 화면 문구 | 아래 예시 문장이 누구의 리포트에서 왔는지 | **44** | year 4, month 2 | 2 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-home.inside.item.title` | 화면 문구 | 담긴 것 하나의 이름 다섯: 특별한 날, 한 해를 한눈에, 하루하루 달력, 열두 달, 일과 돈과 관계와 몸과 마음 (5개) | **17** |  | 1 | `type.subtitle` 16 | 240 / 310 | 늘 |
| `toss-home.inside.item.body` | 화면 문구 | 담긴 것 하나의 설명 한두 문장. 바로 아래 그림이 결과 그대로이므로, 무엇을 알게 되는지를 말함 (5개) | **51** |  | 3 | `type.sentence.body` 15 | 240 / 310 | 늘 |
| `toss-home.inside.read.label` | 화면 문구 | 견본 글 한 단락 위의 작은 말. 바로 아래에 가상 인물의 리포트에서 '일'의 첫 단락이 글자 그대로 놓임. 실제로 읽게 될 글이라는 것 | **44** |  | 2 | `type.caption.lg` 13 | 246 / 316 | 늘 |
| `toss-home.inside.calendar.month.label` | 화면 문구 | 달력 견본이 어느 달인지. 2027년 10월 | **21** |  | 1 | `type.label.md` 13 | 240 / 310 | 늘 |
| `toss-home.others.body` | 화면 문구 | 가족이나 친구의 사주로도 볼 수 있다는 설명. 무엇을 알면 되는지는 hero.body와 같은 말 | **51** |  | 3 | `type.sentence.card` 17 | 280 / 350 | 늘 |
| `toss-home.notice.head` | 화면 문구 | 사기 전에 알 것 묶음 제목 | **20** |  | 1 | `type.subtitle` 16 | 280 / 350 | 늘 |
| `toss-home.notice.item` | 화면 문구 | 사기 전에 알 것: 보관 기한 2029년 2월 4일, 파일로 내려받기, 환불("신청할 수 있어요". 신청하는 곳은 toss-confirm.refund.where.body를 이 줄에 이어 씀), 태어난 시간을 모를 때, 재미와 참고로 보는 풀이, 생성형 AI(양과 스티커는 생성형 AI로 그렸고, 풀이 글도 AI로 써서 다듬은 것을 사주 계산에 맞춰 고름. 살 때마다 새로 쓰는 것처럼 읽히지 않게. 스위치로 뺄 수 있는 줄) (5~6개) | **88** |  | 4 | `type.body.ui` 14 | 264 / 334 | 늘 |
| `toss-home.contact.note` | 화면 문구 | 문의 메일 앞에 두는 말. 메일 주소는 글자로 보이고 누를 수 있음(AQ8-R3) | **44** |  | 2 | `type.body.ui` 14 | 264 / 334 | 늘 |
| `toss-home.legal.terms.link` | 화면 문구 | 이용약관 링크 | **10** |  | 1 | `type.caption.lg` 13 | 120 / 190 | 늘 |
| `toss-home.legal.privacy.link` | 화면 문구 | 개인정보 처리방침 링크 | **20** |  | 2 | `type.caption.lg` 13 | 120 / 190 | 늘 |
| `toss-home.price.note` | 화면 문구 | 버튼 위 가격 한 줄. 가격을 받기 전과 이어서 만들 것이 있을 때는 비움 | **14** | price 9 | 1 | `type.body.ui` 14 | 280 / 350 | 늘 |
| `toss-home.start.cta` | 화면 문구 | 새로 보기 버튼. 산 리포트가 있어도 같은 말. 이어서 만들 것이 있을 때는 보이지 않음 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | 늘 |
| `toss-home.load.failed.note` | 화면 문구 | 내 리포트를 불러오지 못했을 때 안내. 산 것은 그대로 있다고 말함 | **60** |  | 3 | `type.body.ui` 14 | 240 / 310 | load-failed |
| `toss-home.load.retry.cta` | 화면 문구 | 다시 불러오기 버튼 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | load-failed |

## toss-birth: 사주 입력

상태: `empty` 아직 넣지 않음, `filled` 모두 맞게 넣음, `invalid` 틀린 칸이 있음, `time-unknown` 시간을 모름, `resume` 결제한 티켓으로 이어서 만듦, `abroad` 한국 밖 도시를 고름, `checking` 다음을 눌러 확인하는 중, `check-failed` 확인하지 못함

| 자리 | 누가 | 하는 말 | 상한(자) | 채움 | 줄 | 스타일 | 폭 320 / 390 | 나오는 상태 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `toss-birth.title.head` | 화면 문구 | 누구의 2027년을 볼지 묻는 제목 | **26** |  | 2 | `type.display` 24 | 280 / 350 | 늘 |
| `toss-birth.resume.note` | 화면 문구 | 이미 결제했고 사주만 다시 넣으면 된다는 안내 | **60** |  | 3 | `type.body.ui` 14 | 240 / 310 | resume |
| `toss-birth.name.label` | 화면 문구 | 부를 이름 칸 이름표 | **23** |  | 1 | `type.label.lg` 14 | 280 / 350 | 늘 |
| `toss-birth.name.hint` | 화면 문구 | 부를 이름 칸 안 예시 | **16** |  | 1 | `toss.input` 17 | 248 / 318 | 늘 |
| `toss-birth.name.help` | 화면 문구 | 리포트에서 이 이름으로 부른다는 도움말. 별명이나 '엄마'도 된다고 말함 | **50** |  | 2 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-birth.date.label` | 화면 문구 | 생년월일 칸 이름표 | **23** |  | 1 | `type.label.lg` 14 | 280 / 350 | 늘 |
| `toss-birth.calendar.solar.label` | 화면 문구 | 양력 고르기 | **10** |  | 1 | `type.label.lg` 14 | 120 / 155 | 늘 |
| `toss-birth.calendar.lunar.label` | 화면 문구 | 음력 고르기 | **10** |  | 1 | `type.label.lg` 14 | 120 / 155 | 늘 |
| `toss-birth.date.hint` | 화면 문구 | 숫자 여덟 자리 예시 | **16** |  | 1 | `toss.input` 17 | 248 / 318 | 늘 |
| `toss-birth.date.echo` | 화면 문구 | 넣은 숫자를 날짜로 되풀이해 보이는 줄. 틀: 양력이나 음력, 윤달, 연월일 | **10** | date 13 | 1 | `type.body.ui` 14 | 280 / 350 | 늘 |
| `toss-birth.leap.label` | 화면 문구 | 윤달 체크. 음력일 때만 보임 | **20** |  | 1 | `type.body.ui` 14 | 248 / 318 | 늘 |
| `toss-birth.time.label` | 화면 문구 | 태어난 시간 칸 이름표 | **23** |  | 1 | `type.label.lg` 14 | 280 / 350 | 늘 |
| `toss-birth.time.hint` | 화면 문구 | 24시간 숫자 네 자리 예시 | **16** |  | 1 | `toss.input` 17 | 248 / 318 | 늘 |
| `toss-birth.time.echo` | 화면 문구 | 넣은 숫자를 오전과 오후로 되풀이해 보이는 줄 | **13** | time 10 | 1 | `type.body.ui` 14 | 280 / 350 | 늘 |
| `toss-birth.time.unknown.label` | 화면 문구 | 시간을 모름 체크 | **20** |  | 1 | `type.body.ui` 14 | 248 / 318 | 늘 |
| `toss-birth.time.unknown.note` | 화면 문구 | 시간을 몰라도 볼 수 있고 시간 기둥을 뺀 풀이라는 안내 | **75** |  | 3 | `type.caption.lg` 13 | 280 / 350 | time-unknown |
| `toss-birth.gender.label` | 화면 문구 | 성별 칸 이름표 | **23** |  | 1 | `type.label.lg` 14 | 280 / 350 | 늘 |
| `toss-birth.gender.help` | 화면 문구 | 10년 흐름의 방향을 정하는 데 쓴다는 도움말 | **50** |  | 2 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-birth.gender.female.label` | 화면 문구 | 여성 고르기 | **10** |  | 1 | `type.label.lg` 14 | 120 / 155 | 늘 |
| `toss-birth.gender.male.label` | 화면 문구 | 남성 고르기 | **10** |  | 1 | `type.label.lg` 14 | 120 / 155 | 늘 |
| `toss-birth.place.label` | 화면 문구 | 태어난 곳 이름표. 한국 밖 도시를 고른 뒤에만 보임 | **23** |  | 1 | `type.label.lg` 14 | 280 / 350 | abroad |
| `toss-birth.place.help` | 화면 문구 | 한국에서 태어난 것으로 계산한다는 한 줄. 도시를 고르면 사라짐 | **50** |  | 2 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-birth.place.abroad.cta` | 화면 문구 | 한국 밖에서 태어났을 때 누르는 글자 버튼. 도시 고르기를 엶 | **23** |  | 1 | `type.label.lg` 14 | 280 / 350 | 늘 |
| `toss-birth.place.change.cta` | 화면 문구 | 고른 도시를 바꾸는 글자 버튼 | **23** |  | 1 | `type.label.lg` 14 | 280 / 350 | abroad |
| `toss-birth.place.korea.cta` | 화면 문구 | 고른 도시를 지우고 한국 출생으로 되돌리는 글자 버튼 | **23** |  | 1 | `type.label.lg` 14 | 280 / 350 | abroad |
| `toss-birth.privacy.note` | 화면 문구 | 넣은 정보를 리포트를 만들고 다시 보는 데 쓰고 언제든 지울 수 있다는 안내 | **100** |  | 4 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-birth.others.note` | 화면 문구 | 다른 사람의 정보를 넣을 때는 그 사람에게 먼저 알려 달라는 안내 | **75** |  | 3 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-birth.next.cta` | 화면 문구 | 다음 화면(구매 전 확인)으로 가는 버튼 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | 늘 |
| `toss-birth.name-empty.error` | 화면 문구 | 이름을 넣지 않음 | **46** |  | 2 | `type.caption.lg` 13 | 260 / 330 | invalid |
| `toss-birth.name-long.error` | 화면 문구 | 이름이 열 글자를 넘음 | **46** |  | 2 | `type.caption.lg` 13 | 260 / 330 | invalid |
| `toss-birth.name-char.error` | 화면 문구 | 이름에 쓸 수 없는 글자(이모지, 괄호, 제어 문자)가 있음. 무엇을 빼면 되는지 말함 | **46** |  | 2 | `type.caption.lg` 13 | 260 / 330 | invalid |
| `toss-birth.date-invalid.error` | 화면 문구 | 없는 날짜이거나 자리가 모자람 | **46** |  | 2 | `type.caption.lg` 13 | 260 / 330 | invalid |
| `toss-birth.date-range.error` | 화면 문구 | 1900년 1월 31일부터 2099년 12월 31일까지만 됨 | **46** |  | 2 | `type.caption.lg` 13 | 260 / 330 | invalid |
| `toss-birth.date-too-young.error` | 화면 문구 | 리포트를 만드는 날에 만 14세가 되지 않은 사람은 만들 수 없음(AQ8-R2) | **69** |  | 3 | `type.caption.lg` 13 | 260 / 330 | invalid |
| `toss-birth.lunar-invalid.error` | 화면 문구 | 그해에 없는 음력 날짜나 윤달. server가 알려 줌 | **69** |  | 3 | `type.caption.lg` 13 | 260 / 330 | invalid |
| `toss-birth.time-invalid.error` | 화면 문구 | 없는 시각이거나 자리가 모자람. 모르면 모름을 고르게 함 | **46** |  | 2 | `type.caption.lg` 13 | 260 / 330 | invalid |
| `toss-birth.gender-empty.error` | 화면 문구 | 성별을 고르지 않음 | **46** |  | 2 | `type.caption.lg` 13 | 260 / 330 | invalid |
| `toss-birth.check-failed.error` | 화면 문구 | 다음을 눌렀는데 넣은 정보를 확인하지 못함(연결이나 server). 다시 누르게 함(AQ8-R8) | **46** |  | 2 | `type.caption.lg` 13 | 256 / 326 | check-failed |

## toss-city: 한국 밖의 태어난 곳

상태: `default` 찾기 전과 결과, `empty` 결과 없음, `error` 받지 못함

| 자리 | 누가 | 하는 말 | 상한(자) | 채움 | 줄 | 스타일 | 폭 320 / 390 | 나오는 상태 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `toss-city.title.head` | 화면 문구 | 시트 제목 | **13** |  | 1 | `type.title` 20 | 232 / 302 | 늘 |
| `toss-city.close.label` | 화면 문구 | 시트 닫기 글자 버튼 | **3** |  | 1 | `type.label.lg` 14 | 44 / 44 | 늘 |
| `toss-city.search.hint` | 화면 문구 | 찾기 칸 안 예시 | **14** |  | 1 | `toss.input` 17 | 220 / 290 | 늘 |
| `toss-city.empty.body` | 화면 문구 | 결과가 없을 때. 가까운 큰 도시를 찾게 함 | **69** |  | 3 | `type.body.ui` 14 | 280 / 350 | empty |
| `toss-city.error.body` | 화면 문구 | 도시 목록을 받지 못했을 때. 잠시 뒤 다시 하게 함 | **69** |  | 3 | `type.body.ui` 14 | 280 / 350 | error |
| `toss-city.retry.cta` | 화면 문구 | 다시 불러오기 버튼 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | error |

## toss-same: 이미 산 리포트

상태: `ready` 이미 산 것이 완성됨, `making` 이미 산 것을 만드는 중이거나 만들지 못함, `other-calendar` 음력과 양력으로 다르게 넣은 같은 날

| 자리 | 누가 | 하는 말 | 상한(자) | 채움 | 줄 | 스타일 | 폭 320 / 390 | 나오는 상태 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `toss-same.title.head` | 화면 문구 | 같은 사주로 산 리포트가 있다는 제목. 이미 산 리포트의 이름을 씀 | **29** | name 10 | 3 | `type.display` 24 | 280 / 350 | 늘 |
| `toss-same.title.body` | 화면 문구 | 같은 사주로 다시 사도 내용이 거의 같다는 설명 | **51** |  | 3 | `type.sentence.card` 17 | 280 / 350 | 늘 |
| `toss-same.calendar.note` | 화면 문구 | 넣은 날짜와 이미 산 리포트의 날짜가 음력과 양력으로 다르게 적혔지만 같은 날이라는 말. 달력 종류가 다를 때만 보임 | **46** |  | 2 | `type.body.ui` 14 | 280 / 350 | other-calendar |
| `toss-same.view.cta` | 화면 문구 | 이미 산 리포트 보기 버튼 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | 늘 |
| `toss-same.again.cta` | 화면 문구 | 그래도 새로 사기 버튼. 옅은 버튼이지만 숨기지 않음 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | 늘 |

## toss-confirm: 구매 전 확인

상태: `ready` 가격을 받음, `price-loading` 가격을 받는 중, `price-failed` 가격을 받지 못함, `ticket` 결제한 티켓이 있어 돈을 내지 않음, `paying` 결제창이 열려 있음, `not-paid` 결제되지 않고 돌아옴(취소는 말없이 돌아옴), `update-app` 토스 앱이 오래됨, `unsupported` 이 기기나 계정에서 살 수 없음, `offline` 결제하려는데 연결이 끊김

| 자리 | 누가 | 하는 말 | 상한(자) | 채움 | 줄 | 스타일 | 폭 320 / 390 | 나오는 상태 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `toss-confirm.title.head` | 화면 문구 | 이 사람의 리포트가 맞는지 확인하는 제목 | **29** | name 10 | 3 | `type.display` 24 | 280 / 350 | 늘 |
| `toss-confirm.who.edit.cta` | 화면 문구 | 사주 고치기 글자 버튼 | **6** |  | 1 | `type.label.lg` 14 | 72 / 72 | 늘 |
| `toss-confirm.who.birth.value` | 화면 문구 | 사주 한 줄. 틀: 양력이나 음력, 윤달, 날짜, 시각이나 시간 모름 | **17** | date 13, time 10 | 2 | `type.body.ui` 14 | 240 / 310 | 늘 |
| `toss-confirm.who.gender.value` | 화면 문구 | 성별 한 줄 | **20** |  | 1 | `type.body.ui` 14 | 240 / 310 | 늘 |
| `toss-confirm.who.place.value` | 화면 문구 | 도시를 고르지 않았을 때 한국 출생으로 계산한다는 말 | **40** |  | 2 | `type.body.ui` 14 | 240 / 310 | 늘 |
| `toss-confirm.inside.item.label` | 화면 문구 | 담긴 것 넷을 스티커와 함께 짧게. 값 바로 아래, 고지보다 위: 한 해를 한눈에, 일과 돈과 관계와 몸과 마음, 열두 달과 하루하루 달력, 특별한 날 (4개) | **28** |  | 2 | `toss.name` 17 | 208 / 278 | 늘 |
| `toss-confirm.period.head` | 화면 문구 | 풀이하는 기간. 2027년 2월 4일부터 2028년 2월 4일까지 | **34** |  | 2 | `type.subtitle` 16 | 240 / 310 | 늘 |
| `toss-confirm.period.left.body` | 화면 문구 | 오늘 사면 며칠을 보는지 둘. 2027년 2월 4일까지 사면 366일 모두, 그 뒤에 사면 오늘부터 며칠이고 지나온 달은 짧게 돌아본다는 것. 수는 화면이 셈 (2개) | **57** | n 3 | 3 | `type.body.ui` 14 | 240 / 310 | 늘 |
| `toss-confirm.price.label` | 화면 문구 | 가격 이름표 | **10** |  | 1 | `type.body.ui` 14 | 120 / 190 | 늘 |
| `toss-confirm.price.loading.note` | 화면 문구 | 가격을 받는 중 | **20** |  | 1 | `type.body.ui` 14 | 240 / 310 | price-loading |
| `toss-confirm.price.failed.note` | 화면 문구 | 가격을 받지 못해 아직 결제할 수 없음 | **46** |  | 2 | `type.caption.lg` 13 | 260 / 330 | price-failed |
| `toss-confirm.price.retry.cta` | 화면 문구 | 가격 다시 받기 버튼 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | price-failed |
| `toss-confirm.keep.head` | 화면 문구 | 보관 기한 제목. 2029년 2월 4일을 숫자로 적음 | **34** |  | 2 | `type.subtitle` 16 | 240 / 310 | 늘 |
| `toss-confirm.keep.body` | 화면 문구 | 그 뒤에는 지워지며, 파일로 내려받으면 계속 볼 수 있다는 설명 | **60** |  | 3 | `type.body.ui` 14 | 240 / 310 | 늘 |
| `toss-confirm.refund.body` | 화면 문구 | 구매하면 바로 만들기 시작해 그 뒤 청약철회가 제한될 수 있고, 내용에 문제가 있으면 환불을 신청할 수 있다는 안내. 결제 버튼보다 위(AQ8-R3) | **120** |  | 6 | `type.body.ui` 14 | 240 / 310 | 늘 |
| `toss-confirm.refund.where.body` | 화면 문구 | 환불을 신청하는 곳. 아이폰은 Apple, 안드로이드는 토스 앱의 구매내역. 기기에 맞는 하나만 보임. 첫 화면의 고지에도 같은 글 (2개) | **60** |  | 3 | `type.body.ui` 14 | 240 / 310 | 늘 |
| `toss-confirm.minor.body` | 화면 문구 | 미성년자가 법정대리인의 동의 없이 구매하면 본인이나 법정대리인이 취소할 수 있다는 고지. 결제 버튼보다 위(전자상거래법 제13조 제3항) | **80** |  | 4 | `type.body.ui` 14 | 240 / 310 | 늘 |
| `toss-confirm.contact.note` | 화면 문구 | 문의 메일 앞에 두는 말. 리포트 번호를 함께 알려 달라고 함 | **60** |  | 3 | `type.body.ui` 14 | 240 / 310 | 늘 |
| `toss-confirm.pay.note` | 화면 문구 | 결제 버튼 바로 위에 늘 보이는 짧은 한 줄. 결제 뒤에는 청약철회가 제한될 수 있음 | **50** |  | 2 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-confirm.pay.cta` | 화면 문구 | 가격이 든 결제 버튼. 누르면 토스 결제창이 열림 | **9** | price 9 | 1 | `type.subtitle` 16 | 248 / 318 | 늘 |
| `toss-confirm.ticket.note` | 화면 문구 | 이미 결제해서 돈을 내지 않는다는 안내 | **60** |  | 3 | `type.body.ui` 14 | 240 / 310 | ticket |
| `toss-confirm.ticket.cta` | 화면 문구 | 돈을 내지 않고 리포트를 만드는 버튼 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | ticket |
| `toss-confirm.not-paid.note` | 화면 문구 | 결제되지 않았고 다시 할 수 있다는 안내 | **46** |  | 2 | `type.caption.lg` 13 | 260 / 330 | not-paid |
| `toss-confirm.update.note` | 화면 문구 | 토스 앱을 업데이트하면 살 수 있다는 안내 | **69** |  | 3 | `type.caption.lg` 13 | 260 / 330 | update-app |
| `toss-confirm.update.cta` | 화면 문구 | 토스 앱 업데이트 버튼 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | update-app |
| `toss-confirm.unsupported.note` | 화면 문구 | 이 기기나 계정에서 살 수 없는 이유와 살 수 있는 방법 | **92** |  | 4 | `type.caption.lg` 13 | 260 / 330 | unsupported |
| `toss-confirm.offline.note` | 화면 문구 | 연결되면 이어 갈 수 있다는 안내 | **46** |  | 2 | `type.caption.lg` 13 | 260 / 330 | offline |

## toss-order: 결제 확인

상태: `checking` 다시 확인하는 중, `not-granted` 결제됐고 다시 열면 이어짐, `pending` 승인을 기다림, `store-verification` 스토어에 환불을 문의해야 함, `unknown` 결제 여부를 아직 모름

| 자리 | 누가 | 하는 말 | 상한(자) | 채움 | 줄 | 스타일 | 폭 320 / 390 | 나오는 상태 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `toss-order.checking.head` | 화면 문구 | 주문을 확인하는 중 | **26** |  | 2 | `type.display` 24 | 280 / 350 | checking |
| `toss-order.not-granted.head` | 화면 문구 | 결제는 됐고 리포트로 이어진다는 제목 | **39** |  | 3 | `type.display` 24 | 280 / 350 | not-granted |
| `toss-order.not-granted.body` | 화면 문구 | 지금 다시 확인하거나 다음에 열면 이어지고, 다시 결제하지 않아도 됨 | **68** |  | 4 | `type.sentence.card` 17 | 280 / 350 | not-granted |
| `toss-order.pending.head` | 화면 문구 | 결제 승인을 기다린다는 제목 | **39** |  | 3 | `type.display` 24 | 280 / 350 | pending |
| `toss-order.pending.body` | 화면 문구 | 누구의 승인을 기다리는지(App Store나 Google Play, 가족의 승인이 필요하면 보호자), 승인되면 이어지고 다시 결제하지 않는다는 설명 | **85** |  | 5 | `type.sentence.card` 17 | 280 / 350 | pending |
| `toss-order.pending.money.note` | 화면 문구 | 돈이 나갔는지 확인하는 곳. 화면은 알 수 없으므로 나갔다거나 안 나갔다고 단정하지 않음 | **69** |  | 3 | `type.body.ui` 14 | 280 / 350 | pending |
| `toss-order.store.head` | 화면 문구 | 스토어가 결제를 확인하지 못했다는 제목 | **39** |  | 3 | `type.display` 24 | 280 / 350 | store-verification |
| `toss-order.store.body` | 화면 문구 | 돈이 나갔다면 App Store나 Google Play에 환불을 문의하는 방법 | **85** |  | 5 | `type.sentence.card` 17 | 280 / 350 | store-verification |
| `toss-order.unknown.head` | 화면 문구 | 결제가 끝났는지 아직 확인하지 못했다는 제목 | **39** |  | 3 | `type.display` 24 | 280 / 350 | unknown |
| `toss-order.unknown.body` | 화면 문구 | 먼저 다시 확인하고, 결제됐으면 이어진다는 설명 | **68** |  | 4 | `type.sentence.card` 17 | 280 / 350 | unknown |
| `toss-order.contact.note` | 화면 문구 | 계속 이 상태일 때 문의하는 말. 리포트 번호가 아직 없으므로 결제한 날짜와 시각을 알려 달라고 함. 바로 아래 메일 주소 | **69** |  | 3 | `type.body.ui` 14 | 280 / 350 | not-granted, pending, store-verification, unknown |
| `toss-order.check.cta` | 화면 문구 | 다시 확인하기 버튼 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | not-granted, pending, unknown |
| `toss-order.home.cta` | 화면 문구 | 처음 화면으로 가는 옅은 버튼 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | 늘 |

## toss-making: 만드는 중

상태: `making` 만드는 중, `slow` 20초가 넘음, `failed` 만들지 못함, `offline` 상태를 물을 수 없음, `retry-failed` 다시 만들기를 눌렀는데 또 만들지 못함

| 자리 | 누가 | 하는 말 | 상한(자) | 채움 | 줄 | 스타일 | 폭 320 / 390 | 나오는 상태 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `toss-making.making.head` | 화면 문구 | 이 사람의 2027년을 만들고 있다는 제목 | **29** | name 10 | 3 | `type.display` 24 | 280 / 350 | making, slow |
| `toss-making.making.body` | 화면 문구 | 나가도 계속 만들고 내 리포트에서 볼 수 있다는 설명 | **51** |  | 3 | `type.sentence.card` 17 | 280 / 350 | making |
| `toss-making.slow.body` | 화면 문구 | 평소보다 오래 걸리지만 산 것은 그대로라는 설명 | **51** |  | 3 | `type.sentence.card` 17 | 280 / 350 | slow |
| `toss-making.list.cta` | 화면 문구 | 내 리포트로 가는 옅은 버튼 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | 늘 |
| `toss-making.failed.head` | 화면 문구 | 리포트를 만들지 못했다는 제목 | **39** |  | 3 | `type.display` 24 | 280 / 350 | failed, retry-failed |
| `toss-making.failed.body` | 화면 문구 | 이미 낸 돈으로 다시 만들 수 있고 더 내지 않는다는 설명. "돈은 그대로 있다"처럼 돌려받은 것으로 읽히는 말은 쓰지 않음 | **51** |  | 3 | `type.sentence.card` 17 | 280 / 350 | failed, retry-failed |
| `toss-making.number.label` | 화면 문구 | 리포트 번호 이름표. 바로 아래에 열두 자리 번호 | **22** |  | 1 | `type.label.md` 13 | 248 / 318 | failed, retry-failed |
| `toss-making.contact.note` | 화면 문구 | 계속 만들지 못하면 이 번호를 메일로 보내 달라는 말. 확인한 뒤 만들어 주거나 환불 방법을 안내함. 바로 아래 메일 주소 | **80** |  | 4 | `type.body.ui` 14 | 248 / 318 | failed, retry-failed |
| `toss-making.retry.cta` | 화면 문구 | 다시 만들기 버튼 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | failed, retry-failed |
| `toss-making.retry-failed.note` | 화면 문구 | 다시 만들기를 눌렀는데 또 만들지 못함. 잠시 뒤 다시 누르거나 위의 메일로 물어보게 함 | **60** |  | 3 | `type.body.ui` 14 | 240 / 310 | retry-failed |
| `toss-making.offline.note` | 화면 문구 | 연결되면 이어서 확인한다는 안내 | **60** |  | 3 | `type.body.ui` 14 | 240 / 310 | offline |

## toss-story: 첫머리

상태: `scene` 장면, `last` 마지막 장면

| 자리 | 누가 | 하는 말 | 상한(자) | 채움 | 줄 | 스타일 | 폭 320 / 390 | 나오는 상태 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `toss-story.position.label` | 화면 문구 | 화면 낭독기용. 모두 몇 장면이고 지금 몇 번째인지. 눈에는 위의 막대로 보임. 화면 낭독기만 읽음 | **23** | n 2, k 2 | 1 | `type.caption.md` 12 | 280 / 350 | 늘 |
| `toss-story.motion.cta` | 화면 문구 | 움직임을 끄고 켜는 글자 버튼 둘. 끄면 그림이 멈추고 장면은 그대로 넘겨 봄 (2개) | **10** |  | 1 | `type.label.lg` 14 | 120 / 190 | 늘 |
| `toss-story.skip.cta` | 화면 문구 | 첫머리를 건너뛰고 본문으로 가는 글자 버튼. 장면마다 오른쪽 위에 있음 | **13** |  | 1 | `type.label.lg` 14 | 160 / 230 | 늘 |
| `toss-story.previous.cta` | 화면 문구 | 앞 장면으로 | **5** |  | 1 | `type.subtitle` 16 | 72 / 72 | 늘 |
| `toss-story.next.cta` | 화면 문구 | 다음 장면으로 | **10** |  | 1 | `type.subtitle` 16 | 140 / 160 | 늘 |
| `toss-story.rarity.note` | 화면 문구 | "약 몇 명 중 1명"이 실제로 센 수가 아니라 태어날 수 있는 날로 어림한 값이라는 한마디. 비율 장면의 큰 수 아래와, 비율 스티커가 처음 나오는 이름표 장면의 스티커 아래에만(AQ13-R7) | **50** |  | 2 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-story.end.title` | 화면 문구 | 마지막 장면의 제목. 아래에 힘이 붙는 때와 조심할 때의 달이 큰 글씨로 놓임(glance.item.label과 달 이름. 달은 저마다 하나에서 셋). 이 달들을 기억하라는 말이나 이제 글로 읽을 차례라는 말 | **24** |  | 2 | `toss.big` 28 | 280 / 350 | last |
| `toss-story.end.body` | 화면 문구 | 마지막 장면의 설명. 까닭과 나머지가 본문에 있다는 것. 한눈에 값이 없는 앞 리포트에서도 맞는 말 | **38** |  | 2 | `toss.input` 17 | 280 / 350 | last |
| `toss-story.finish.cta` | 화면 문구 | 마지막 장면의 진한 버튼. 본문을 엶 | **7** |  | 1 | `type.subtitle` 16 | 104 / 140 | last |
| `toss-story.restart.cta` | 화면 문구 | 마지막 장면의 흰 버튼. 첫 장면부터 다시 봄 | **10** |  | 1 | `type.subtitle` 16 | 136 / 160 | last |

## toss-report: 리포트

상태: `ready` 완성, `loading` 받는 중, `load-failed` 받지 못함, `refunded` 환불돼 열리지 않음, `gone` 지웠거나 보관 기한이 지남, `time-unknown` 시간 기둥 없이 만듦, `part-empty` 특별한 날이나 만나는 자리가 비어 빠짐

| 자리 | 누가 | 하는 말 | 상한(자) | 채움 | 줄 | 스타일 | 폭 320 / 390 | 나오는 상태 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `toss-report.cover.title` | 화면 문구 | 첫 장에서 양 아래의 작은 제목. 이 사람의 2027년. 바로 아래에 올해의 제목(year.theme.title)이 크게 놓임 | **28** | name 10 | 2 | `toss.name` 17 | 280 / 350 | 늘 |
| `toss-report.cover.period.note` | 화면 문구 | 2027년 2월 4일부터 2028년 2월 4일까지의 풀이라는 설명 | **50** |  | 2 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-report.level.label` | 화면 문구 | 하루의 등급 이름 넷(수 없이). 날짜 달력, 7월 27일, 파일에서 색과 모양 옆에 붙음. 첫 화면의 견본 달력과 같은 말 (4개) | **11** |  | 1 | `type.label.lg` 14 | 132 / 160 | 늘 |
| `toss-report.strip.item.label` | 화면 문구 | 항목 띠의 이름. 놓이는 차례대로 한눈에, 특별한 날, 한 해, 주제, 열두 달, 날짜로 찾는 곳 (5~6개). 가로로 밀리는 띠라 한 칸 폭 | **8** |  | 1 | `type.label.lg` 14 | 96 / 96 | 늘 |
| `toss-report.headline.main.body` | 리포트 문장 | 1 한 줄. 올해를 말하는 첫 문장 | **96** |  | 6 | `toss.lead` 19 | 280 / 350 | 늘 |
| `toss-report.cover.story.cta` | 화면 문구 | 첫 장에서 첫머리를 다시 여는 버튼 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | 늘 |
| `toss-report.glance.section.head` | 화면 문구 | 한 해를 한눈에 제목. 표지 바로 아래, 가장 먼저 읽는 자리 | **24** |  | 2 | `toss.big` 28 | 280 / 350 | 늘 |
| `toss-report.glance.item.label` | 화면 문구 | 한눈에의 일곱 이름. 좋은 때는 늘 "가장 힘이 붙는 때"(good). goodMany "힘이 붙는 때"는 좋은 달도 가장 좋은 날도 없을 때만. 조심은 달이 하나이거나 글로 적지 않은 조심할 달이 더 있으면 "가장 조심할 때", 아니면 "조심할 때"(AQ12-R6, R7). 남은 달에 좋은 달이 없으면 남은 날 가운데 가장 좋은 날과, 그 아래 작은 줄의 지나간 힘이 붙었던 때. 올해 하나만 기억할 것. 첫머리의 마지막 장면과 파일에도 같은 글 (7개) | **32** |  | 2 | `type.caption.lg` 13 | 176 / 246 | 늘 |
| `toss-report.glance.similar.body` | 리포트 문장 | 비슷하게 좋은 달이 있을 때만 있는 머리말. 이름 "힘이 붙는 때" 바로 아래, 첫 달보다 앞. 셋보다 더 있으면 그 사실도(AQ11-S3) | **42** |  | 3 | `type.body.ui` 14 | 176 / 246 | 늘 |
| `toss-report.glance.good.body` | 리포트 문장 | 왜 좋은 때인지 먼저, 이어서 할 일 하나. 큰 글씨의 달 이름과 기간 바로 아래. 비슷하게 좋은 달이 있으면 달마다 이 자리가 하나씩(많아야 셋, 날짜 순서) 같은 크기로 놓이므로 달마다 다른 말. 남은 달에 좋은 달이 없으면 큰 글씨는 남은 날 가운데 가장 좋은 날이고, 이 글은 지나온 가장 좋은 달에 얻은 것을 남은 달에 쓰는 법(AQ11-R1) (1~3개) | **48** |  | 4 | `toss.name` 17 | 176 / 246 | 늘 |
| `toss-report.glance.caution.body` | 리포트 문장 | 왜 조심할 때인지 먼저, 이어서 덜 할 것 하나. 큰 글씨의 달 이름(하나에서 셋. 이어지면 "8월 ~ 10월") 바로 아래. 달이 둘 이상이면 어느 달 이야기인지 말하는 머리말 한두 문장이 앞에 붙고, 한 달이면 머리말 없이 48자 안(AQ11-R2). 조심할 달이 없으면 달 이름 없이 이 글만 있고, 없다는 것을 말함 | **96** |  | 8 | `toss.name` 17 | 176 / 246 | 늘 |
| `toss-report.glance.remember.body` | 리포트 문장 | 올해 하나만 기억할 것. 이 문장만 외워도 되는 한 줄 | **48** |  | 4 | `toss.name` 17 | 176 / 246 | 늘 |
| `toss-report.nature.section.head` | 화면 문구 | 2 타고난 사주 제목 | **15** |  | 3 | `toss.big` 28 | 128 / 198 | 늘 |
| `toss-report.natal.year.note` | 리포트 문장 | 3 타고난 사주의 글자판 바로 아래. 사주의 해가 바뀌는 날이 달라 평소 아는 띠와 다를 수 있다는 것. server가 줄 때만(natal.yearNote, AQ13-S2). 파일에도 | **125** |  | 5 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-report.nature.pillar.label` | 화면 문구 | 2 사주 네 기둥 이름표(태어난 해, 달, 날, 시간) (4개) | **6** |  | 1 | `type.caption.md` 12 | 64 / 81 | 늘 |
| `toss-report.nature.time-unknown.label` | 화면 문구 | 2 시간을 모를 때 시간 기둥 자리에 보이는 말 | **10** |  | 2 | `type.caption.md` 12 | 56 / 73 | time-unknown |
| `toss-report.nature.main.body` | 리포트 문장 | 2 일간과 태어난 때로 말하는 사람 | **85** |  | 5 | `type.sentence.card` 17 | 280 / 350 | 늘 |
| `toss-report.nature.help.body` | 리포트 문장 | 2 강약과 도움이 되는 기운 | **119** |  | 7 | `type.sentence.card` 17 | 280 / 350 | 늘 |
| `toss-report.decade.section.head` | 화면 문구 | 3 지금 지나는 10년 제목 | **15** |  | 3 | `toss.big` 28 | 128 / 198 | 늘 |
| `toss-report.decade.range.note` | 화면 문구 | 3 지금 대운의 기간과 이름 | **31** | range 13, pillar 2 | 2 | `type.label.lg` 14 | 280 / 350 | 늘 |
| `toss-report.decade.place.note` | 화면 문구 | 3 올해가 10년 가운데 몇째 해인지. 수는 한글로(첫째부터 열째) | **47** | n 3 | 2 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-report.decade.main.body` | 리포트 문장 | 3 지금 대운과 올해가 겹치는 정도 | **136** |  | 8 | `type.sentence.card` 17 | 280 / 350 | 늘 |
| `toss-report.decade.tip.body` | 리포트 문장 | 3 이 10년에 해 둘 일 | **85** |  | 5 | `type.sentence.card` 17 | 280 / 350 | 늘 |
| `toss-report.year.section.head` | 화면 문구 | 4 올해의 제목 위 작은 말. 바로 아래에 제목과 큰 두 글자(丁, 未)가 옴 | **24** |  | 3 | `toss.name` 17 | 128 / 198 | 늘 |
| `toss-report.year.theme.title` | 리포트 문장 | 4 정미년 제목(일간 열 가지) | **20** |  | 4 | `toss.big` 28 | 128 / 198 | 늘 |
| `toss-report.year.letter.label` | 화면 문구 | 4 단락 위 작은 말. 올해 하늘의 글자, 올해 땅의 글자 (2개) | **25** |  | 1 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-report.year.stem.body` | 리포트 문장 | 4 천간 풀이 | **136** |  | 8 | `type.sentence.card` 17 | 280 / 350 | 늘 |
| `toss-report.year.branch.body` | 리포트 문장 | 4 지지 풀이 | **119** |  | 7 | `type.sentence.card` 17 | 280 / 350 | 늘 |
| `toss-report.year.role.body` | 리포트 문장 | 4 반가운 기운인지 버거운 기운인지 | **102** |  | 6 | `type.sentence.card` 17 | 280 / 350 | 늘 |
| `toss-report.year.meet.label` | 화면 문구 | 4 만나는 두 글자의 그림 옆 이름. 올해와 태어난 해, 달, 날, 시간 (4개) | **12** |  | 3 | `toss.name` 17 | 64 / 134 | 늘 |
| `toss-report.year.meet.kind.label` | 화면 문구 | 두 글자 사이의 선 위에 놓이는 말 둘. 이어진 선은 잘 어울림, 끊긴 선은 어긋남. 충, 형, 파, 해가 모두 뒤의 것이라 싸움이나 나쁨으로 말하지 않음 (2개) | **6** |  | 1 | `type.label.md` 13 | 72 / 72 | 늘 |
| `toss-report.year.meet.body` | 리포트 문장 | 4 올해와 만나는 자리. 없으면 잔잔한 해 | **153** |  | 9 | `type.sentence.card` 17 | 280 / 350 | 늘 |
| `toss-report.topic.section.head` | 화면 문구 | 5 네 주제 제목 | **32** |  | 2 | `type.title` 20 | 280 / 350 | 늘 |
| `toss-report.topic.basis.note` | 화면 문구 | 5 주제의 맨 앞. 주제마다 눈여겨볼 달을 따로 골라 한 해 전체의 달과 다를 수 있다는 것. 둘이 실제로 다른 사람에게만(AQ13-R3). 파일에도 | **85** |  | 5 | `type.sentence.card` 17 | 280 / 350 | 늘 |
| `toss-report.topic.item.title` | 화면 문구 | 5 주제 이름(일, 돈, 관계, 몸과 마음) (4개) | **15** |  | 3 | `toss.big` 28 | 128 / 198 | 늘 |
| `toss-report.topic.item.body` | 리포트 문장 | 5 주제 풀이 (4개) | **187** |  | 11 | `type.sentence.card` 17 | 280 / 350 | 늘 |
| `toss-report.topic.month.label` | 화면 문구 | 5 눈여겨볼 달 이름표 여섯. 잘 풀리는 달, 챙길 것이 많은 달, 서두르지 않으면 좋은 달("조심할 달"은 한 해의 흐름에만 씀). 몸과 마음에서는 몸이 가벼운 달, 머리가 바쁜 달, 몸을 아끼면 좋은 달. 달 칸 열둘 바로 아래, 그달의 글 위에 놓임. 날짜는 다음 줄 (6개) | **25** |  | 1 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-report.topic.month.body` | 리포트 문장 | 5 눈여겨볼 달에 할 일 (3~4개) | **102** |  | 6 | `type.sentence.card` 17 | 280 / 350 | 늘 |
| `toss-report.month.section.head` | 화면 문구 | 6 열두 달 제목 | **15** |  | 3 | `toss.big` 28 | 128 / 198 | 늘 |
| `toss-report.month.pick.note` | 화면 문구 | 6 달을 누르면 그달 이야기가 나온다는 것. 칸의 뜻은 바로 아래 month.flow.label이 말함 | **44** |  | 4 | `type.caption.lg` 13 | 128 / 198 | 늘 |
| `toss-report.month.start.label` | 화면 문구 | 달 단추의 달 이름 아래. 그달이 며칠부터인지(4일부터). 사주의 달은 1일에 시작하지 않음 | **4** | d 1 | 1 | `type.caption.lg` 13 | 56 / 76 | 늘 |
| `toss-report.month.ahead.body` | 리포트 문장 | 늦게 산 사람에게 남은 달을 묶어 말하는 머리글. 열두 달의 제목 바로 아래, 달 고르기나 펼친 달보다 앞. 이른 때 산 사람에게는 없음 | **136** |  | 8 | `type.sentence.card` 17 | 280 / 350 | 늘 |
| `toss-report.month.item.title` | 화면 문구 | 6 달 이름. 간지만. 큰 글씨의 날짜 아래에 작게 놓임 (12개) | **16** | pillar 2 | 1 | `type.caption.lg` 13 | 200 / 270 | 늘 |
| `toss-report.month.flow.label` | 화면 문구 | 6 달의 표시 이름 넷: 가장 힘이 붙는 달(한눈에가 적은 달), 힘이 붙는 달, 무난한 달, 조심할 달. 고른 달의 날짜 위 작은 말, 열두 달의 범례, 달 고르기의 화면 낭독. 한눈에에서는 글로 적지 않은 달 앞에 붙음("힘이 붙는 달 2월, 3월") (4개) | **25** |  | 1 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-report.month.key.label` | 화면 문구 | 범례 두 벌의 말 셋씩. 달을 고르는 칸 아래는 달의 흐름(`best`, `good`, `caution`), 그달의 날짜 달력 아래는 날의 등급(`dayBest`, `dayGood`, `dayCaution`). 표시와 색은 한 벌이고 말만 옆에 있는 것의 이름을 따름(AQ14-R3) (6개). 낱말 하나의 너비. 폭 320에서 셋이 한 줄이고, 안 들면 줄을 바꿈 | **8** |  | 1 | `type.caption.lg` 13 | 98 / 120 | 늘 |
| `toss-report.month.past.label` | 화면 문구 | 이미 지난 달을 모은 묶음의 이름이자, 지난 달을 펼쳤을 때 날짜 위의 말. 남은 달 뒤에 놓임 | **25** |  | 1 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-report.month.past.closing.body` | 리포트 문장 | 지나온 달의 끝에 묶는 두세 문장. 지나온 가장 좋은 달과 조심할 달로 한 해의 앞을 정리함. 지나온 달의 단추 바로 아래에 늘 보임. 지나온 달이 셋보다 적으면 없음(AQ11-R1) | **136** |  | 8 | `type.sentence.card` 17 | 280 / 350 | 늘 |
| `toss-report.month.item.body` | 리포트 문장 | 6 달 풀이 (12개) | **255** |  | 15 | `type.sentence.card` 17 | 280 / 350 | 늘 |
| `toss-report.month.meet.body` | 리포트 문장 | 6 이달의 글자가 사주의 글자와 만나는 이야기. 달 풀이 아래에 작은 글로 따로 놓여 홀로 읽힘. 만남이 없으면 뺌 (0~12개) | **125** |  | 5 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-report.month.days.title` | 화면 문구 | 6 고른 달의 달력 아래, 그달에 드는 특별한 날 목록의 제목. 드는 날이 없으면 목록과 함께 없음 | **19** |  | 1 | `toss.name` 17 | 280 / 350 | 늘 |
| `toss-report.month.prev.cta` | 화면 문구 | 6 앞 달 보기 | **8** |  | 1 | `type.label.lg` 14 | 106 / 141 | 늘 |
| `toss-report.month.next.cta` | 화면 문구 | 6 다음 달 보기 | **8** |  | 1 | `type.label.lg` 14 | 106 / 141 | 늘 |
| `toss-report.calendar.section.head` | 화면 문구 | 7 등급마다 날짜를 찾아보는 곳의 제목. 바로 아래의 단추 셋이 등급이므로 날짜로 찾는 곳임을 말함. 특별한 날과 다른 것임이 이름에서 드러나야 함 | **15** |  | 3 | `toss.big` 28 | 128 / 198 | 늘 |
| `toss-report.calendar.main.body` | 리포트 문장 | 7 잘 풀리는 날과 조심할 날의 수로 말하는 한 단락 | **99** | n 3 | 6 | `type.sentence.card` 17 | 280 / 350 | 늘 |
| `toss-report.calendar.legend.label` | 화면 문구 | 7 네 등급 이름과 날 수. 화면에서는 무난을 뺀 셋이 단추이고 누르면 그 등급의 날짜가 달마다 나옴. 파일에서는 넷 모두 달력의 범례 (4개). 이름 한 줄, 수 한 줄 | **11** | n 3 | 2 | `type.label.lg` 14 | 84 / 108 | 늘 |
| `toss-report.calendar.caution.note` | 화면 문구 | 조심할 날이 무슨 뜻인지 한 줄. 나쁜 일이 생기는 날이 아니라 무엇을 줄이면 좋은 날인지. 몇 주 이어지는 조심할 때와 다르게 하루씩 따로라는 것이 드러나면 좋음(처음 보는 에이전트 둘이 둘의 관계를 물음). 조심을 고른 때의 날짜 아래, 파일에서는 날 수 넷 아래 | **75** |  | 3 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-report.special.section.head` | 화면 문구 | 특별한 날 제목. 한눈에 바로 다음, 모아 보는 곳의 제목 | **24** |  | 2 | `toss.big` 28 | 280 / 350 | 늘 |
| `toss-report.special.all.note` | 화면 문구 | 특별한 날을 모아 보는 곳의 제목 바로 아래. 왜 2월 4일부터 1년인지 짧게. 풀이 기간이 시작한 뒤에 만든 리포트는 만든 날부터 2028년 2월 4일까지 남은 날이라는 것 (2개) | **42** | date 13 | 5 | `type.caption.lg` 13 | 128 / 198 | 늘 |
| `toss-report.special.all.way.label` | 화면 문구 | 모아 보는 곳에서 찾는 길 둘의 이름: 할 일로 찾기, 달로 찾기. 맨 위의 누를 글자와 각 묶음의 제목이 같은 말을 씀. 파일에는 제목만 있음 (2개) | **7** |  | 1 | `toss.name` 17 | 110 / 145 | 늘 |
| `toss-report.special.all.weekday.note` | 화면 문구 | 할 일로 찾기의 제목 바로 아래. 날이 여럿인 이름과 표에서는 토요일이나 일요일이 든 날에만 요일을 적었다는 것. 날이 여럿인 이름이 없으면 없음 | **46** |  | 2 | `type.body.ui` 14 | 280 / 350 | 늘 |
| `toss-report.special.all.part.label` | 화면 문구 | 달로 찾기의 표에서 이어지는 때와 조심할 때가 그달의 어디인지 넷: 며칠부터(`from`), 며칠까지(`to`), 한 달 내내(`through`), 며칠만 빼고 한 달 내내(`except`, 날짜는 하나에서 셋) (4개) | **21** | d 2, dates 11 | 2 | `type.body.ui` 14 | 210 / 270 | 늘 |
| `toss-report.special.all.overlap.rule.note` | 화면 문구 | 겹치는 짝마다 날짜 아래 한 줄, 그날 무엇을 할지 여섯: 날이 모두 같거나 여행 안에 드는 하루라 함께 해도 됨(`together`), 가장 좋은 날의 일만(`best`), 여행만(`trip`), 그 밖의 하루뿐인 일만(`single`), 하나만 하고 다른 일은 겹치지 않는 날에(`split`), 하루뿐인 일이 둘 넘어 하나만 고름(`one`). 먼저 하라고 하면 그다음에 다른 일도 하라는 말로 읽힘 (6개) | **51** |  | 3 | `type.body.ui` 14 | 212 / 282 | 늘 |
| `toss-report.special.all.group.label` | 화면 문구 | 모아 보는 곳의 묶음 제목 셋: 드물게 오는 날(여섯 번까지), 길게 이어지는 때(한 번에 이레를 넘거나 한 해 내내), 자주 오는 날(일곱 번부터). 드는 이름이 없는 묶음은 없음 (3개) | **12** |  | 1 | `toss.big` 28 | 280 / 350 | 늘 |
| `toss-report.special.all.except.label` | 화면 문구 | 길게 이어지는 때가 하루씩만 세 번까지 끊겼을 때, 한 기간으로 적은 날짜 아래에 빠진 날을 알림. 채움은 날짜 하나에서 셋. 모아 보는 곳, 첫머리, 풀이의 머리, 파일 | **24** | dates 30 | 3 | `type.body.ui` 14 | 224 / 294 | 늘 |
| `toss-report.special.all.often.note` | 화면 문구 | 자주 오는 날의 제목 바로 아래. 모두 챙기지 않아도 된다는 것과, 표에는 토요일과 일요일에만 요일을 적었다는 것 | **92** |  | 4 | `type.body.ui` 14 | 280 / 350 | 늘 |
| `toss-report.special.all.axis.label` | 화면 문구 | 자주 오는 날의 표에서 첫 칸의 머리(달) | **3** |  | 1 | `type.caption.lg` 13 | 40 / 40 | 늘 |
| `toss-report.special.all.month.cta` | 화면 문구 | 자주 오는 날의 표 아래 버튼. 열두 달로 옮겨 가 한 달의 날짜를 모두 봄. 파일에는 없음 | **20** |  | 1 | `type.label.lg` 14 | 248 / 318 | 늘 |
| `toss-report.special.all.overlap.title` | 화면 문구 | 하루에 이름이 둘 넘게 드는 날의 제목. 겹치는 날이 없으면 묶음째 없음. 길게 이어지는 때는 세지 않음 | **19** |  | 1 | `toss.name` 17 | 280 / 350 | 늘 |
| `toss-report.special.all.overlap.note` | 화면 문구 | 겹치는 날에 할 일 한 문장. 하루에 하나만 고른다는 것. 아래에 겹치는 이름과 날짜가 이어짐 | **46** |  | 2 | `type.body.ui` 14 | 280 / 350 | 늘 |
| `toss-report.special.all.overlap.long.note` | 화면 문구 | 겹치는 날의 할 일 바로 뒤에 이어지는 한 문장. 길게 이어지는 때의 일은 다른 날 해도 된다는 것. 길게 이어지는 때가 하나라도 있을 때만 | **46** |  | 2 | `type.body.ui` 14 | 280 / 350 | 늘 |
| `toss-report.special.all.overlap.same.label` | 화면 문구 | 겹치는 짝의 날이 처음부터 끝까지 모두 같을 때, 날짜를 늘어놓는 대신 적는 한 마디. 날짜는 위의 표 한 칸에 있음. 파일에도 있음 | **17** |  | 1 | `type.body.ui` 14 | 212 / 282 | 늘 |
| `toss-report.special.all.view.label` | 화면 문구 | 파일의 달마다 본 목록 맨 앞의 제목(`month`). 화면에는 없음 | **12** |  | 1 | `toss.big` 28 | 280 / 350 | 늘 |
| `toss-report.special.all.count.label` | 화면 문구 | 첫머리의 장면에서만. 때가 넷 이상일 때 가까운 날짜 셋 뒤에 그 뒤로 몇 번 더 있는지. 모아 보는 곳은 날짜를 모두 적음(AQ12-R10) | **16** | n 2 | 1 | `type.body.ui` 14 | 224 / 294 | 늘 |
| `toss-report.special.all.more.cta` | 화면 문구 | 이름마다 오른쪽에 있는 밑줄 친 글자 링크. 그날의 풀이로 감. 파일에는 없음 | **8** |  | 1 | `type.caption.lg` 13 | 88 / 104 | 늘 |
| `toss-report.special.all.none.label` | 화면 문구 | 특별한 날이나 그 등급의 날이 하나도 없는 달. 판의 빈 칸과 달 단추에 적는 짧은 말 둘 (2개) | **3** |  | 1 | `type.caption.lg` 13 | 40 / 56 | 늘 |
| `toss-report.special.readings.head` | 화면 문구 | 특별한 날 하나하나의 날짜와 풀이가 시작되는 곳의 제목. 날짜로 찾는 곳 다음 | **12** |  | 1 | `toss.big` 28 | 280 / 350 | 늘 |
| `toss-report.special.item.todo.body` | 리포트 문장 | 첫머리와 모아 보는 곳에서 이름 아래의 할 일 한 문장. 가장 좋은 날, 여행, 이름표, 약속의 날마다 하나. 이름을 되풀이하지 않음. 풀이에서는 다시 적지 않고, 뒤에 이을 글(item.body)이 없을 때만 그대로 둠(AQ14-R1) (1~7개) | **68** |  | 4 | `toss.first` 19 | 280 / 350 | 늘 |
| `toss-report.special.when.next.label` | 화면 문구 | 까닭 아래, 날짜 판 위의 한 줄(가장 좋은 날은 큰 날짜 아래). 때가 여럿이면 가장 가까운 날과 남은 날, 하나뿐이면 시작까지 남은 날, 오늘이면 오늘임. 파일에는 없음. 이미 시작한 기간에는 없음 (3개) | **30** | date 13, n 3 | 2 | `type.label.lg` 14 | 280 / 350 | 늘 |
| `toss-report.special.when.span.label` | 화면 문구 | 달을 넘는 기간의 띠에 적는 낱말 셋: 시작하는 날 뒤, 이어지는 달, 끝나는 날 뒤 (3개) | **4** | d 2 | 1 | `type.label.lg` 14 | 72 / 88 | 늘 |
| `toss-report.special.when.less.note` | 화면 문구 | 조심할 때에 지킬 것(하루에 한 가지만)과, 그 안에 드는 특별한 날의 일은 해도 된다는 것. 모아 보는 곳의 맨 끝에 한 번만(AQ13-R4). 바로 위에 이름과 기간이 있으므로 되풀이하지 않음. 풀이에는 기간만 있고 이 문장은 없음 | **88** |  | 4 | `type.body.ui` 14 | 264 / 334 | 늘 |
| `toss-report.special.when.less.where.note` | 화면 문구 | 조심할 때의 할 일 바로 뒤에 이어지는 한 문장. 무엇을 조심할지가 리포트 맨 앞에 있다는 것. 모아 보는 곳에만 있고, 한눈에의 값이 없는 앞선 리포트에는 없음 | **44** |  | 2 | `type.body.ui` 14 | 264 / 334 | 늘 |
| `toss-report.special.when.less.until.label` | 화면 문구 | 파일의 달마다 본 목록에서 조심할 때의 끝. 기간이 다음 달로 이어지면 언제까지인지 한 줄 | **11** | date 13 | 1 | `type.caption.lg` 13 | 264 / 334 | 늘 |
| `toss-report.special.best.title` | 화면 문구 | 8 올해 가장 좋은 날 이름 | **24** |  | 3 | `toss.name` 17 | 128 / 198 | 늘 |
| `toss-report.special.best.next.title` | 화면 문구 | 가장 좋은 날이 2028년이거나, 풀이 기간이 시작한 뒤에 만들어 남은 날에서만 고른 리포트의 제목(AQ11-WB3). 해를 말하지 않음. 2028년이면 날짜에 해가 붙음. 첫머리에도 같은 글 | **24** |  | 3 | `toss.name` 17 | 128 / 198 | 늘 |
| `toss-report.special.travel.title` | 화면 문구 | 8 여행 가기 좋은 기간 이름 | **24** |  | 3 | `toss.name` 17 | 128 / 198 | 늘 |
| `toss-report.special.tag.title` | 리포트 문장 | 8 이름표의 이름(열여덟 가지). 첫머리, 본문, 모아 보는 곳, 파일, 공유 그림에 같은 글 (0~4개) | **20** |  | 4 | `toss.big` 28 | 128 / 198 | 늘 |
| `toss-report.special.tag.count.label` | 화면 문구 | 8 이름 아래의 작은 글. 때가 여럿일 때의 묶음말(모두 몇 번, 며칠씩 몇 번. "22일"은 날짜로 읽혀 번으로 셈)과 한 해 내내. 때가 하나면 그 날짜와 길이를 적음. 만든 날부터 남은 날만 센 값이라 한 해에 며칠이라고 하지 않음 (5개) | **18** | n 3, k 2 | 1 | `type.label.lg` 14 | 280 / 350 | 늘 |
| `toss-report.special.tag.rare.label` | 화면 문구 | 8 이 이름이 약 몇 명 중 한 명에게 있는지. 날의 횟수가 아니라 사람의 수로 읽혀야 함(AQ12-R12, R14). 5명 중 1명보다 흔하면 줄을 뺌(AQ10) | **20** | n 3 | 1 | `type.label.lg` 14 | 280 / 350 | 늘 |
| `toss-report.special.tag.body` | 리포트 문장 | 8 이름표의 풀이. 첫 문장은 요점. 원문이 해나 운을 말한 것이면 그날을 직접 말한 것처럼 적지 않음(D121) (0~4개) | **153** |  | 9 | `type.sentence.card` 17 | 280 / 350 | 늘 |
| `toss-report.special.promise.title` | 화면 문구 | 8 중요한 이야기를 나누기 좋은 날 이름. 그날 일정을 잡으라는 말이 아니라 그날 만나 이야기하라는 뜻(AQ12-R12) | **24** |  | 2 | `toss.big` 28 | 280 / 350 | 늘 |
| `toss-report.special.jeongmi.title` | 화면 문구 | 7 날짜로 찾는 곳의 마지막. 정미년 정미월 정미일이 겹친 7월 27일의 이름. 좋은 날이나 조심할 날로 말하지 않음. 7월 27일이 180년 만이라고 읽히지 않게(AQ8-R11) | **38** |  | 2 | `toss.name` 17 | 280 / 350 | 늘 |
| `toss-report.special.item.body` | 리포트 문장 | 특별한 날 풀이의 제목과 날짜 바로 아래에서 시작하는 글: 왜 그날인지와 한 걸음 더. 할 일 문장 없이 홀로 읽힘. 가장 좋은 날은 그날을 쓰는 법도 있음(AQ14-R2). 7월 27일의 글은 날짜로 찾는 곳의 끝에 놓임 (1~5개) | **136** |  | 8 | `type.sentence.card` 17 | 280 / 350 | 늘 |
| `toss-report.special.item.note` | 리포트 문장 | 그날에만 붙는 한마디. 조심할 때 안에 든 특별한 날(두 말이 어긋나지 않게)과 1월 1일로 잡힌 약속의 날. 풀이 아래 작은 글이고 홀로 읽힘. 해당하지 않으면 자리도 없음 (0~5개) | **100** |  | 4 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-report.same.section.head` | 화면 문구 | 9 같은 2027년을 만나는 사람 제목 | **24** |  | 3 | `toss.name` 17 | 128 / 198 | 늘 |
| `toss-report.same.count.title` | 화면 문구 | 9 약 몇 명 중 한 명. 1명도 안 될 때의 말까지 둘. 수는 server가 주는 값 (2개) | **15** | n 5 | 4 | `toss.big` 28 | 128 / 198 | 늘 |
| `toss-report.same.basis.note` | 리포트 문장 | 9 태어날 수 있는 날짜와 시간으로 계산한 값이고 이용자 수가 아니라는 설명. 수는 되풀이하지 않음(AQ8-R10) | **125** |  | 5 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-report.closing.section.head` | 화면 문구 | 맺음의 제목. 인사하는 양이 옆에 있음 | **15** |  | 3 | `toss.big` 28 | 128 / 198 | 늘 |
| `toss-report.closing.main.body` | 리포트 문장 | 맺음 | **136** |  | 8 | `type.sentence.card` 17 | 280 / 350 | 늘 |
| `toss-report.closing.fun.note` | 화면 문구 | 맺음 아래의 재미와 참고 고지. 파일의 마지막 쪽에도 같은 글 | **100** |  | 4 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-report.closing.ai.note` | 화면 문구 | 생성형 AI 고지. 양과 스티커 그림은 생성형 AI로 그렸고, 풀이 글도 AI로 써서 다듬은 것을 사주 계산에 맞춰 골랐다는 것. 파일의 마지막 쪽에도 같은 글. 스위치로 뺄 수 있음 | **100** |  | 4 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-report.save.open.cta` | 화면 문구 | 내려받기와 공유 버튼. 첫 장과 맺음 두 곳에 같은 글 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | 늘 |
| `toss-report.number.label` | 화면 문구 | 리포트 번호 이름표 | **21** |  | 1 | `type.label.md` 13 | 240 / 310 | 늘 |
| `toss-report.number.note` | 화면 문구 | 문의와 환불 때 쓰는 번호라는 설명 | **42** |  | 2 | `type.caption.lg` 13 | 240 / 310 | 늘 |
| `toss-report.number.contact.note` | 화면 문구 | 문의 메일 앞에 두는 말. 이 번호를 함께 알려 달라고 함 | **42** |  | 2 | `type.caption.lg` 13 | 240 / 310 | 늘 |
| `toss-report.number.copy.cta` | 화면 문구 | 번호 복사 글자 버튼 | **6** |  | 1 | `type.label.lg` 14 | 72 / 72 | 늘 |
| `toss-report.number.copied.toast` | 화면 문구 | 번호를 복사했다는 toast | **19** |  | 1 | `type.label.lg` 14 | 232 / 302 | 늘 |
| `toss-report.keep.note` | 화면 문구 | 2029년 2월 4일까지 보관한다는 안내 | **50** |  | 2 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-report.delete.cta` | 화면 문구 | 리포트 지우기 글자 버튼 | **23** |  | 1 | `type.label.lg` 14 | 280 / 350 | 늘 |
| `toss-report.load-failed.body` | 화면 문구 | 받지 못했을 때. 산 리포트는 그대로라고 말함 | **69** |  | 3 | `type.body.ui` 14 | 280 / 350 | load-failed |
| `toss-report.retry.cta` | 화면 문구 | 다시 불러오기 버튼 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | load-failed |
| `toss-report.refunded.body` | 화면 문구 | 환불돼 열 수 없다는 설명 | **51** |  | 3 | `type.sentence.card` 17 | 280 / 350 | refunded |
| `toss-report.gone.body` | 화면 문구 | 지웠거나 보관 기한이 지나 볼 수 없다는 설명 | **51** |  | 3 | `type.sentence.card` 17 | 280 / 350 | gone |
| `toss-report.list.cta` | 화면 문구 | 내 리포트로 가는 버튼 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | refunded, gone |

## toss-save: 내려받기와 공유

상태: `default` 고르기, `saving` 만드는 중, `failed` 저장하지 못함

| 자리 | 누가 | 하는 말 | 상한(자) | 채움 | 줄 | 스타일 | 폭 320 / 390 | 나오는 상태 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `toss-save.title.head` | 화면 문구 | 시트 제목 | **13** |  | 1 | `type.title` 20 | 232 / 302 | 늘 |
| `toss-save.close.label` | 화면 문구 | 시트 닫기 글자 버튼 | **3** |  | 1 | `type.label.lg` 14 | 44 / 44 | 늘 |
| `toss-save.file.title` | 화면 문구 | 리포트 전체를 파일로 받기 제목 | **17** |  | 1 | `type.subtitle` 16 | 240 / 310 | 늘 |
| `toss-save.file.body` | 화면 문구 | PDF 한 개라는 것, 이름과 사주 여덟 글자가 들어 있고 태어난 날짜는 적히지 않는다는 것. 여덟 글자로 태어난 날을 헤아릴 수 있으니 보낼 사람을 고르라는 것, 기한이 지나도 볼 수 있다는 설명 | **138** |  | 6 | `type.body.ui` 14 | 280 / 350 | 늘 |
| `toss-save.file.cta` | 화면 문구 | 파일로 내려받기 버튼 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | 늘 |
| `toss-save.image.title` | 화면 문구 | 공유 그림 제목 | **34** |  | 2 | `type.subtitle` 16 | 240 / 310 | 늘 |
| `toss-save.image.body` | 화면 문구 | 바로 아래에 저장될 그림이 그대로 크게 보임. 그림에 이름과 태어난 날이 없다는 설명. 무엇이 담겼는지는 그림이 보여 주므로 되풀이하지 않아도 됨 | **69** |  | 3 | `type.body.ui` 14 | 280 / 350 | 늘 |
| `toss-save.image.cta` | 화면 문구 | 그림을 기기에 저장하는 버튼 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | 늘 |
| `toss-save.share.cta` | 화면 문구 | 글과 링크를 공유하는 버튼 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | 늘 |
| `toss-save.share.body` | 화면 문구 | 글과 링크 공유하기 바로 위의 설명. 짧은 글과 토스 링크가 가고 그림은 따라가지 않는다는 것, 링크를 열면 이 앱의 첫 화면이 나오고 내 리포트는 보이지 않는다는 것 | **92** |  | 4 | `type.body.ui` 14 | 280 / 350 | 늘 |
| `toss-save.saving.note` | 화면 문구 | 만드는 동안 버튼 자리에 보이는 말 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | saving |
| `toss-save.saved.toast` | 화면 문구 | 저장했다는 toast | **38** |  | 2 | `type.label.lg` 14 | 232 / 302 | 늘 |
| `toss-save.failed.note` | 화면 문구 | 저장하지 못한 이유와 할 일. 기기의 저장 공간과 허락을 말함 | **60** |  | 3 | `type.body.ui` 14 | 240 / 310 | failed |
| `toss-save.share.message` | 화면 문구 | 공유하는 글. 이름과 생년월일을 넣지 않음. 링크는 뒤에 붙음. 화면이 아니라 보내는 글 | **87** | n 5 | 4 | `type.body.ui` 14 | 280 / 350 | 늘 |
| `toss-save.image.headline` | 리포트 문장 | 공유 그림의 가장 큰 글. 정미년 제목(일간 열 가지). 그림은 폭 360 기준으로 그리고 세 배로 저장 | **20** |  | 2 | `toss.hero` 30 | 280 / 280 | 늘 |
| `toss-save.image.count` | 화면 문구 | 공유 그림의 희소성. 그림만 받은 사람도 무엇이 몇 명 중 한 명인지 알게 한 문장으로. 1명도 안 될 때의 말까지 둘. 줄은 원고가 나눔(\n): 둘째 줄에 수와 "1명"이 함께 놓임. 그림 폭 360 기준 (2개). 그림 폭 360 기준 | **35** | n 5 | 2 | `type.subtitle` 16 | 280 / 280 | 늘 |
| `toss-save.image.count.note` | 화면 문구 | 공유 그림에서 위의 수가 어림한 값이라는 한마디. toss-story.rarity.note와 같은 뜻이고 더 짧음. 그림 폭 360 기준 | **25** |  | 1 | `type.caption.lg` 13 | 280 / 280 | 늘 |
| `toss-save.image.source` | 화면 문구 | 그림 맨 아래 출처. 그림만 받은 사람이 어디서 보는지 알 수 있게 토스에서 보는 2027 신년 리포트임을 글로만 말함. 토스 로고와 주소는 쓰지 않음 | **25** |  | 1 | `type.caption.lg` 13 | 280 / 280 | 늘 |
| `toss-save.image.ai.note` | 화면 문구 | 공유 그림 맨 아래의 짧은 생성형 AI 고지. 그림만 받은 사람에게 이 양 그림이 생성형 AI로 그린 것임을 알림. 스위치로 뺄 수 있음. 그림 폭 360 기준 | **25** |  | 1 | `type.caption.lg` 13 | 280 / 280 | 늘 |
| `toss-save.file.footer` | 화면 문구 | 내려받는 파일의 쪽마다 아래에 적는 말. 리포트 이름과 쪽 번호. 이름은 공유 그림의 출처(image.source)와 글자까지 같음. 파일 폭 360 기준 | **22** | page 5 | 1 | `type.caption.md` 12 | 280 / 280 | 늘 |

## toss-list: 내 리포트

상태: `default` 산 리포트가 있음, `empty` 없음, `load-failed` 받지 못함

| 자리 | 누가 | 하는 말 | 상한(자) | 채움 | 줄 | 스타일 | 폭 320 / 390 | 나오는 상태 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `toss-list.title.head` | 화면 문구 | 화면 제목 | **13** |  | 1 | `type.display` 24 | 280 / 350 | 늘 |
| `toss-list.row.title` | 화면 문구 | 줄 제목. 이 사람의 2027년 | **16** | name 10 | 2 | `type.subtitle` 16 | 176 / 246 | 늘 |
| `toss-list.row.theme` | 리포트 문장 | 그해의 제목. 이름 바로 아래. year.theme.title과 같은 글. 완성된 줄에만 있음 | **24** |  | 2 | `toss.name` 17 | 176 / 246 | 늘 |
| `toss-list.row.date.note` | 화면 문구 | 산 날 | **19** | date 13 | 2 | `type.caption.lg` 13 | 176 / 246 | 늘 |
| `toss-list.row.open.label` | 화면 문구 | 완성된 줄 끝의 읽기 표시. 첫 화면의 줄에도 씀 | **3** |  | 1 | `type.label.lg` 14 | 44 / 44 | 늘 |
| `toss-list.row.making.label` | 화면 문구 | 만드는 중 꼬리표 | **8** |  | 1 | `type.label.md` 13 | 88 / 88 | 늘 |
| `toss-list.row.failed.label` | 화면 문구 | 만들지 못해 다시 만들 수 있음 꼬리표 | **8** |  | 1 | `type.label.md` 13 | 88 / 88 | 늘 |
| `toss-list.row.refunded.label` | 화면 문구 | 환불됨 꼬리표 | **8** |  | 1 | `type.label.md` 13 | 88 / 88 | 늘 |
| `toss-list.row.refunded.note` | 화면 문구 | 환불돼 열리지 않는다는 설명 | **42** |  | 2 | `type.caption.lg` 13 | 240 / 310 | 늘 |
| `toss-list.row.delete.cta` | 화면 문구 | 지우기 글자 버튼 | **3** |  | 1 | `type.label.lg` 14 | 44 / 44 | 늘 |
| `toss-list.keep.note` | 화면 문구 | 2029년 2월 4일까지 보관한다는 안내 | **75** |  | 3 | `type.caption.lg` 13 | 280 / 350 | 늘 |
| `toss-list.new.cta` | 화면 문구 | 새로 보기 버튼 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | 늘 |
| `toss-list.empty.body` | 화면 문구 | 지금 볼 수 있는 리포트가 없다는 말. 처음 온 사람과 산 것을 모두 지운 사람에게 다 맞아야 하므로 "산 적이 없다"고 하지 않음 | **51** |  | 3 | `type.sentence.card` 17 | 280 / 350 | empty |
| `toss-list.empty.history.note` | 화면 문구 | 지운 리포트는 다시 볼 수 없고, 구매 기록은 어디에서 보는지. 아이폰은 Apple, 안드로이드는 토스 앱의 구매내역. 기기에 맞는 하나만 보임 (2개) | **92** |  | 4 | `type.body.ui` 14 | 280 / 350 | empty |
| `toss-list.load-failed.body` | 화면 문구 | 받지 못했을 때. 산 리포트는 그대로라고 말함 | **69** |  | 3 | `type.body.ui` 14 | 280 / 350 | load-failed |
| `toss-list.retry.cta` | 화면 문구 | 다시 불러오기 버튼 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | load-failed |

## toss-delete: 지우기 확인

상태: `default` 확인, `deleting` 지우는 중, `failed` 지우지 못함

| 자리 | 누가 | 하는 말 | 상한(자) | 채움 | 줄 | 스타일 | 폭 320 / 390 | 나오는 상태 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `toss-delete.title.head` | 화면 문구 | 이 사람의 리포트를 지울지 묻는 제목 | **29** | name 10 | 3 | `type.title` 20 | 232 / 302 | 늘 |
| `toss-delete.title.body` | 화면 문구 | 되돌릴 수 없고 넣은 사주 정보도 지워지며, 다시 보려면 새로 사야 한다는 설명 | **76** |  | 4 | `type.body.ui` 14 | 232 / 302 | 늘 |
| `toss-delete.refund.note` | 화면 문구 | 지우는 것은 환불 신청이 아니라는 말. 내용에 문제가 있으면 지우기 전에 환불을 신청하게 함. 환불이 아예 막힌다고 읽히지 않게 함 | **76** |  | 4 | `type.body.ui` 14 | 232 / 302 | 늘 |
| `toss-delete.close.cta` | 화면 문구 | 지우지 않고 닫기 | **6** |  | 1 | `type.subtitle` 16 | 84 / 119 | 늘 |
| `toss-delete.confirm.cta` | 화면 문구 | 지우기 | **6** |  | 1 | `type.subtitle` 16 | 84 / 119 | 늘 |
| `toss-delete.failed.note` | 화면 문구 | 지우지 못했고 다시 할 수 있다는 안내 | **57** |  | 3 | `type.body.ui` 14 | 232 / 302 | failed |
| `toss-delete.deleted.toast` | 화면 문구 | 지웠다는 toast | **19** |  | 1 | `type.label.lg` 14 | 232 / 302 | 늘 |

## toss-reopen: 다시 열기

상태: `broken` 화면을 그리지 못함

| 자리 | 누가 | 하는 말 | 상한(자) | 채움 | 줄 | 스타일 | 폭 320 / 390 | 나오는 상태 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `toss-reopen.failed.body` | 화면 문구 | 잠시 문제가 있었다는 것, 다시 열면 된다는 것, 구매한 리포트가 있으면 그대로 남아 있다는 것 | **68** |  | 4 | `type.sentence.card` 17 | 280 / 350 | 늘 |
| `toss-reopen.open.cta` | 화면 문구 | 있던 화면을 새로 그리는 버튼 | **18** |  | 1 | `type.subtitle` 16 | 248 / 318 | 늘 |
