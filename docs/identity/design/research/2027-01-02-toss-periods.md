# 기간, 달력, 월을 그리는 법: 리서치 (AQ12, #2118)

신년 리포트 토스판의 기간 그림을 다시 잡으려고 2027-01-02에 조사한 것입니다. 결정은 [`decisions.md`](../decisions.md) V173, V174이고 명세는 [`web/toss/README.md`](../web/toss/README.md)입니다.

**읽는 법**

* **[봄]**은 화면이나 홍보 그림을 직접 열어 본 것, **[글]**은 글로만 읽은 것입니다. [글]은 모양을 단정하지 않습니다.
* 본 그림은 대부분 회사가 낸 홍보 그림이거나 예전 화면입니다. 지금의 앱과 다를 수 있습니다.
* 다른 회사의 그림은 저장소에 넣지 않습니다. 링크와 우리 말로만 적습니다.

## 1. 큰 서비스

| 서비스 | 본 것 | 우리에게 쓸모 있는 점 |
| --- | --- | --- |
| [토스 소비 캘린더](https://toss.im/service/asset-management) [봄] | 7열 달력. 달 이름, 합계, 비교 문장, 달력의 차례 | 문장에서 값 하나만 색. 범례 없음 |
| [토스 내 소비(2020)](https://toss.im/tossfeed/article/toss-user-interview-timeline) [봄] | 7열 달력, 날짜 아래 작은 숫자 | 내역이 없는 날은 숫자가 옅음. 단추는 갈 달의 이름 |
| [TDS Bar Chart](https://tossmini-docs.toss.im/tds-react-native/components/Chart/bar-chart/) [글] | 하나만 색, 나머지 회색인 방식 | 열둘까지는 이름을 모두 달 수 있음 |
| [토스 시니어 조사](https://toss.tech/article/senior-usability-research) [글] | 글자나 화살표만으로는 누를 것인지 모름 | 누르는 칸에는 테두리를 둠 |
| [톡캘린더 도전 기록](https://www.kakaocorp.com/page/service/service/TalkCalendar) [봄] | 결론 문장, 근거, 달 고르기, 달력. 색은 하나, 못 한 날은 빈 원 | 나쁜 쪽을 크게 칠하지 않음 |
| 톡캘린더 월 위젯(같은 쪽) [봄] | 기간은 날짜 아래의 띠 하나, 하루는 같은 띠의 짧은 꼴 | 하루와 기간이 같은 부품 |
| [카카오페이 금융일정](https://ceoscoredaily.com/page/view/2022091410031697148) [봄] | 일이 있는 날만 날짜 제목으로 이어짐 | 드문 날은 날짜 글자가 먼저 |
| [현대카드 연간 명세서](https://ditoday.com/?p=116636) [봄] | 한 해 중 하루를 가장 크게 적음 | 하루뿐이면 축을 그리지 않음 |
| [뱅크샐러드 2025 머니리포트](https://www.banksalad.com/articles/%EC%9E%90%EC%82%B0%EA%B4%80%EB%A6%AC-%EC%97%B0%EB%A7%90%EA%B2%B0%EC%82%B0-%EB%A8%B8%EB%8B%88%EB%A6%AC%ED%8F%AC%ED%8A%B8) [봄] | 장마다 바탕색만 바뀌고 카드 안의 차례는 같음 | 결론, 그림, 자세히를 되풀이. 강조색 하나 |
| [당근 비즈프로필](https://byline.network/2026/05/29_928384/) [봄] | 고른 칸만 테두리와 옅은 바탕 | 고른 것의 표시는 뜻의 색과 따로 |

찾지 못한 것: 토스의 개인 연말 결산과 증권 캘린더, 카카오뱅크 기록통장의 달력. 네이버는 8절에 따로 적었습니다. 한 해 366일을 한 장에 그린 큰 서비스도 찾지 못했습니다.

## 2. 금융과 자영업 관리

| 서비스 | 본 것 | 우리에게 쓸모 있는 점 |
| --- | --- | --- |
| [토스플레이스 매출달력](https://tossplace.com/story/40353) [봄] | 가장 높은 날만 빨강, 가장 낮은 날만 파랑, 나머지는 검정 | 평범한 날은 비움. 빨강과 파랑의 뜻이 우리와 같음 |
| [토스페이먼츠 정산 달력](https://www.tosspayments.com/blog/articles/33913) [봄] | 예정은 같은 자리에 회색 | 옅은 색은 "예정"으로 읽힘 |
| [캐시노트 장부](https://mwm.ai/ja/apps/kaesinoteu/1459090715) [봄] | 드문 날은 달력 대신 날짜 목록 | 종류별로 보기의 바탕 |
| [오늘얼마 캘린더](https://docs.channel.io/todayhelpcenter/ko/articles/%EC%9B%94%EB%B3%84-%EB%A7%A4%EC%B6%9C%EB%B9%84%EC%9A%A9-%EC%B6%94%EC%9D%B4%EB%A5%BC-%ED%99%95%EC%9D%B8%ED%95%98%EA%B3%A0-%EC%8B%B6%EC%96%B4%EC%9A%94-5e199055) [봄] | 하루 칸에 글 세 줄 | 반대 예. 칸마다 여럿을 넣으면 빽빽함 |
| [Monzo Trends](https://community.monzo.com/t/introducing-graphs-on-trends/125166), [Apple Card](https://support.apple.com/102329) [봄] | 막대의 이름이 시작일과 끝일 | 기간은 양 끝 날짜를 적음 |
| [DivvyDiary](https://mwm.ai/ko/apps/divvydiary/1603618464) [봄] | 예상은 빗금, 받은 것은 채움 | 줄무늬를 등급에 쓰지 않음 |
| [Stock Events](https://mwm.ai/ko/apps/stock-events/1488720155) [봄] | 큰 그림과 목록의 작은 그림이 같은 모양 | 열두 달 칸을 장마다 되풀이 |
| [Monarch](https://www.monarch.com/blog/track-recurring-bills-and-subscriptions) [봄] | 색과 기호를 함께 | 색만으로 나누지 않음 |
| [Shopify](https://shopify.engineering/react-library-consistent-data-visualization) [봄, 예전 화면] | 그림마다 모양을 정하다 제각각이 된 것을 하나로 모음 | 부품이 크기와 색을 받지 않게 함 |

[Rocket Money](https://help.rocketmoney.com/en/articles/3117398-where-can-i-view-my-subscriptions-and-bills)는 위에 달력, 아래에 날짜 목록을 둔다고 합니다 [글].

## 3. 기록, 분석, 날씨와 천문

| 서비스 | 본 것 | 우리에게 쓸모 있는 점 |
| --- | --- | --- |
| [Daylio](https://apps.apple.com/us/app/daylio-journal-mood-tracker/id1194023242), [Pixels](https://apps.apple.com/us/app/id1668460700) [봄] | 가로 달, 세로 1~31일의 한 해 한 장 | 휴대폰에서는 이 방향이 칸이 큼 |
| [Clue](https://apps.apple.com/us/app/id657189652), [Flo](https://apps.apple.com/us/app/id1038369065) [봄] | 이어지는 기간은 띠, 그 안의 하루는 진한 점. 예측은 옅은 색이나 점선 | 기간은 끊지 않은 하나로 보임 |
| [Apple 건강](https://support.apple.com/en-us/120356) [봄] | 확정은 채움, 예측은 빗금 | 빗금과 점선은 등급에 쓰지 않음 |
| [GitHub 기여 그래프](https://docs.github.com/en/account-and-profile/concepts/contributions-visible-on-your-profile) [봄] | 0인 날도 칸이 있음 | 휴대폰에서는 칸이 6px 남짓이라 못 씀 |
| [Statuspage](https://support.atlassian.com/statuspage/docs/display-historical-uptime-of-components) [봄] | 항목마다 같은 폭, 같은 축. 일이 없으면 글 한 줄 | 한 해 내내는 글만 |
| [EarthSky 달 달력](https://earthsky.org/space/how-to-use-the-earthsky-lunar-calendar) [봄] | 드문 날의 칸에만 글자 | 드문 것만 다르게 |
| [캘리포니아 제철표](https://cdn.agclassroom.org/ca/resources/gardens/seasonalchart.pdf) [봄] | 세로 품목, 가로 열두 달 | 주제마다 같은 열두 칸 |
| [Weather Spark](https://weatherspark.com/y/142033/Average-Weather-in-Seoul-South-Korea-Year-Round) [글] | 요약 다음에 같은 축을 되풀이 | 한눈에서 읽는 법을 알림 |

지침과 연구는 모두 [글]입니다.

* [Apple HIG, Charting data](https://developer.apple.com/design/human-interface-guidelines/charting-data.md): 목적이 비슷한 그림을 다른 모양으로 그리면 서로 관계없어 보입니다.
* [Apple HIG, Charts](https://developer.apple.com/design/human-interface-guidelines/charts.md): 색만으로 나누지 않고, 눌러야만 중요한 내용이 나오게 하지 않습니다.
* [Smashing 2022](https://www.smashingmagazine.com/2022/07/accessibility-first-approach-chart-visual-design): 무늬와 아이콘을 둘째 표시로 썼더니 다른 뜻으로 오해했습니다.
* [Primer](https://primer.style/product/ui-patterns/data-visualization): 표시는 바탕과 3:1. 옅은 색은 진한 줄과 함께 씁니다.

## 4. 간행물, 연말 결산, 운세

| 사례 | 본 것 | 우리에게 쓸모 있는 점 |
| --- | --- | --- |
| [Strava Year in Sport 2026](https://9to5mac.com/2026/12/11/strava-revamps-its-annual-fitness-recap-with-new-insights-collectible-cards-more/) [봄] | 열두 달을 한 줄에 셋씩. 틀은 같고 속만 바뀜 | 날짜 표의 배치 |
| [Spotify Wrapped 2026](https://9to5mac.com/2026/12/02/spotify-wrapped-2026/) [봄] | 값이 없는 달도 점으로 남김. 막은 머리에만 | 빈 달도 칸을 둠. 막은 머리와 고른 것에만 |
| [Feltron 2014](https://feltron.com/FAR14.html) [봄] | 주제마다 같은 크기, 같은 달 눈금. 기간은 굵은 선 | 인쇄물이라 누르지 않고 다 읽힘 |
| [The Pudding](https://pudding.cool/2025/04/birthday-effect) [봄] | 케이크 그림이 눈금 | 소품이 이름표의 열쇠 |
| [Phoebe Wahl 2027 Moons](https://buyolympia.com/Item/phoebe-wahl-ca122-2027-lunar-calendar) [봄] | 그림책 장면이 표를 감싸고 표 안은 두 색 | 양은 머리에, 데이터는 흰 바탕에 |
| [YouTube Recap 2026](https://blog.google/products-and-platforms/products/youtube/youtube-recap-2026/) [봄] | 달력이라는 물건이 도표가 됨 | 카드마다 물건이 달라 통일에는 맞지 않음 |
| [점신](https://apps.apple.com/kr/app/id960571015) [봄] | 지금은 점 하나와 이름표 | 장식과 그래프가 따로 놂(반대 예) |
| [포스텔러](https://apps.apple.com/KR/app/id1262949138) [봄, 운세 캘린더는 글] | 대운을 연도 눈금으로 늘어놓음 | 10년에 연도를 적음 |

택일 앱 둘(App Store 홍보 그림)도 보았습니다 [봄]. 하나는 목적을 고르면 같은 달력이 다시 칠해지고, 하나는 모든 칸에 같은 색 기호가 있어 눈에 띄는 날이 없었습니다. NYT와 Bloomberg는 열지 못했고, Reuters Graphics와 한국 언론에서는 맞는 작품을 찾지 못했습니다.

## 5. 네 꼭지에 공통인 것

1. 결론 문장, 그림, 기간, 풀이의 차례입니다.
2. 강조색은 하나이고 나머지는 회색입니다.
3. 범례를 따로 두지 않고 이름표가 겸합니다. 둘 때는 처음에 한 번입니다.
4. 드문 날은 날짜를 글로, 이어지는 기간은 양 끝 날짜로 적습니다.
5. 하루의 등급은 7열 달력, 달의 비교는 열두 칸입니다.
6. 지금은 칸 하나만 진합니다.
7. 단위는 넓은 데서 좁은 데로 한 번만 내려갑니다.

## 6. 우리 것과 견주어

| 앞의 그림 | 문제 | 바꾼 것 |
| --- | --- | --- |
| 한 해의 선(366개의 세로선, 세 줄) | 날짜를 셀 수 없고 줄이 나뉜 곳에 뜻이 없음. 바로 아래 글은 달을 말하는데 그림은 날을 말함 | 달 칸 열둘. 아래에 적은 달만 칠함 |
| 10년의 막대와 세모 | 막대의 높이와 세모, 진하기가 같은 말을 세 번 함 | 해 칸 열. 올해만 먹색 |
| 주제의 달 막대 | 빈 그래프로 보임. 줄무늬는 다른 데서 "예정"으로 쓰임 | 같은 달 칸 |
| 열두 달 고르기 막대 | 주제와 같은 열두 달인데 모양이 다름 | 같은 달 칸이 단추가 됨 |
| 날짜 달력 | 달이 바뀌는 날(28, 1, 2)이 드러나지 않음 | 1일에 달 이름을 붙임 |
| 366칸(달마다 한 줄)과 거르는 단추 열 | 같은 자료를 첫 그림과 다른 모양으로 또 그림. 요일을 모름 | 등급마다 날짜와 요일을 적은 판 |
| 특별한 날의 검은 막대 | 하루, 기간, 한 해 내내가 한 모양. 날짜는 결국 글로 읽음 | 날짜 표와 띠, 글 |

## 7. 가져온 것과 버린 것

| 생각 | 어떻게 |
| --- | --- |
| 결론, 그림, 기간, 풀이의 차례 | 가져옴. 주제 장은 한 해의 글이 먼저이고 그 뒤에 달 칸, 이름, 기간, 풀이 |
| 회색 열두 칸에 말할 달만 색 | 가져옴 |
| 드문 날은 날짜 목록 | 가져옴. 종류별로 보기 |
| 기간은 양 끝 날짜를 적은 하나 | 가져옴. 조심할 때를 날마다 표시하던 것을 기간 하나로 바꿈(AQ12-R5) |
| 고른 것은 뜻의 색과 따로 | 가져옴. 굵은 먹색 테두리와 홀로그램 막 |
| 소품이 이름표의 열쇠 | 가져옴. 다만 이름 없이 소품만 두지 않음. 소품만 둔 판은 처음 보는 에이전트 둘이 수고 4로 답함 |
| 가로 달, 세로 31일의 한 해 한 장 | 버림. 칸은 커지지만 요일이 없어 약속을 잡는 데 쓸 수 없음. 날짜와 요일을 적은 판이 같은 높이에서 더 많이 알림 |
| 이름마다 열두 달 자 | 버림. 그려서 읽혀 보니 여섯 사람 모두 뜻을 짐작하거나 건너뜀 |
| 주제 넷을 한 표로 모으기 | 버림. 주제마다 눈여겨볼 달이 많아야 둘이라 표가 거의 비고, 열두 달의 흐름과 달라 바로 옆에 두면 어긋나 보임 |
| 조심을 기준선 아래의 막대로 | 버림. 칸의 아래쪽 줄로 바꿈. 날짜 달력과 한 약속이 됨 |
| 가장 좋은 날 칸에 양의 얼굴 | 버림. 특별한 날의 머리에 이미 양이 있음 |
| 막을 데이터 칸에 깔기 | 버림. 예외는 가장 좋은 날과 여행의 날짜 표, 고른 단추 |

**리서치와 갈린 곳:** 네 꼭지가 모두 "2월이 두 가지 뜻"이라고 짚었습니다. 달의 흐름은 절기 달(2월 4일~3월 5일)이고 특별한 날은 양력 달입니다. 하나로 합칠 수는 없어서, 고르는 칸에는 "4일부터"를, 이름과 나란한 곳에는 양 끝 날짜를 적었습니다.

## 8. 네이버와, 이름마다 날짜가 여럿인 목록 (AQ13, #2169)

네이버에서 그림으로 본 것은 둘뿐입니다(네이버 캘린더, 2024년 홍보 그림인 네이버페이 공모주). 월별 내역, 스마트스토어와 스마트플레이스의 통계, 예약, MY플레이스, 연말 결산의 개인 화면은 찾지 못했습니다. **[구조]**는 그림이 아니라 공개 쪽의 글과 표를 읽은 것입니다.

| 사례 | 본 것 | 우리에게 |
| --- | --- | --- |
| [네이버 캘린더](https://apps.apple.com/kr/app/id592346243) 작은 달력과 오늘 목록 [봄] | 달력 칸에는 글이 없고, 이름은 바로 아래 목록이 맡음 | 가져옴. 그달의 달력에 소품, 아래에 날짜와 이름 |
| 네이버 캘린더 습관 화면(같은 쪽) [봄] | 달력 하나에 이름 하나. 이름, 기간, 결론 한 문장, 달력의 차례 | 이미 같음. 풀이의 판 |
| [네이버페이 공모주](https://navercorp.com/media/pressReleasesDetail?seq=32071) [봄] | 이름 아래 왼쪽은 뜻, 오른쪽은 날짜로 줄을 맞춤 | 표의 첫 칸을 달로 맞춤. 제목 옆 개수는 버림("6번"이 여섯 번째로 읽힌 적이 있음) |
| [2027년 세무 달력](https://guide.taxmedicenter.com/tax-calendar-2027/) [구조, 요약 카드는 봄] | 날짜, 이름, 할 일 한 줄. 앞에는 요약, 뒤에는 달별 전체. 없는 달은 글로 | 가져옴. 이름마다 할 일 한 줄, 앞에는 이름별, 뒤(열두 달)에는 달별, 빈 칸은 "없음" |
| [KB의 생각 연차 표](https://kbthink.com/life/leisure/2027-holidays.html) [구조] | 달은 한 번만, 요일은 날마다. 노력의 크기로 표를 나눔 | 달은 한 번만과 나누기를 가져옴(드문 날, 긴 때, 자주 오는 날). 자주 오는 날의 요일은 주말만 |
| [손 없는 날 표](https://braindetox.kr/posts/son_eomneun_nal_2027_moving_dates.html) [구조] | 한 해 68일을 달마다 한 줄. 할 일은 표 밖에서 한 번 | 가져옴. 자주 오는 날은 할 일을 위에 한 번, 표에는 날짜만 |
| [코다이라 쓰레기 분리 앱](https://apps.apple.com/kr/app/id1434362104) [봄] | 날짜 아래 그림, 바로 아래에서 같은 그림을 글로 풂 | 가져옴. 소품의 뜻을 바로 아래 목록이 말함 |
| [공모주 알리미](https://apps.apple.com/kr/app/id6504308230) [봄] | 7열 칸에 이름을 넣어 끝이 잘림 | 반대 예. 칸에는 이름을 넣지 않음 |

"날이 많으면 다음 날짜만 크게 두고 나머지는 펼쳐 보기"(습관 앱과 손 없는 날 쪽의 방식)는 버렸습니다. 날짜를 접지 않기로 한 것(AQ12-R10)과 부딪히고, AQ12에서 접힌 날을 잘못 읽은 적이 있습니다.

## 9. 새 화면을 본보기와 다시 견주어 (AQ13)

| 앞의 화면 | 문제 | 바꾼 것 |
| --- | --- | --- |
| 이름마다 날짜만 있는 목록 | 그날 무엇을 하는지 다른 장까지 가야 앎 | 이름마다 할 일 한 줄 |
| 한 번뿐인 날과 쉰다섯 번 오는 날이 같은 꼴 | 드문 날이 묻힘 | 드문 날은 딱지, 자주 오는 날은 표 |
| 종류별, 월별 보기 단추 | 눌러야 절반이 보임 | 단추를 없애고, 달별은 열두 달의 달력이 맡음 |
| 회색 열두 칸 | 다른 달력과 표에서도 볼 모습. 이 리포트의 막, 스티커와 따로 놂 | 막 한 줄에 말할 달만 스티커로 |
| 달과 날의 범례가 다른 말 | 같은 칸인데 뜻을 다시 배움 | 한 벌, 같은 말 셋 |

이미 나은 것은 그대로 두었습니다: 결론이 그림보다 먼저인 차례, 막을 머리에만 둔 글 바탕, 고른 것의 테두리, 절기 달에 붙이는 양 끝 날짜입니다. 6절의 "막을 데이터 칸에 깔기"를 버린 것은 이번에 바꾸었습니다. 숫자 열둘뿐인 띠에서는 막 위에서도 숫자가 읽혔습니다.

## 10. AQ13의 화면을 다시 견주어 (AQ14, #2205)

**네이버를 한 번 더 찾은 결과.** 한 해나 여러 달을 한 화면에 모아 그린 네이버의 화면은 이번에도 찾지 못했습니다. 찾은 길: 네이버 예약의 날짜 고르기, 네이버페이 혜택 캘린더, 네이버 증권 일정, 스마트스토어 통계, 공연과 축제 일정, 네이버 운세, 블로그 월별 결산을 도움말, 보도자료, 앱 소개 그림에서 찾았습니다. 도움말 쪽은 검색에 나오지 않거나 화면 그림이 없었고, 로그인하거나 눌러야 나오는 화면은 확인하지 못했습니다.

| 사례 | 본 것 | 우리에게 |
| --- | --- | --- |
| [스마트플레이스 주문 설명서](https://booking.pstatic.net/shared/documents/manual/table.pdf) 18번째 장 [봄] | 탭이 "기본 일정"과 "특정일 일정". 기준이 제목만으로 읽힘 | 기준은 숫자가 아니라 말로 읽혀야 함. 여섯 번과 일곱 번을 가르던 묶음을 버린 근거 |
| [네이버 오픈캘린더 보도자료](https://navercorp.com/media/pressReleasesDetail?seq=27788)(2009년) [글] | 같은 행사를 날짜별과 행사별로 봄 | 가져옴. 할 일로 찾기와 달로 찾기 |
| [밀턴킨스 수거 달력](https://www.milton-keynes.gov.uk/sites/default/files/2026-03/Waste%20collection%20calendar%202026%20to%202027.pdf) [봄] | 달마다 한 줄에 날짜 숫자를 바로 적어 한 해가 세로 한 장 | 가져옴. 줄이 달이고 칸에 숫자 |
| [어린이 표준예방접종일정표](https://nip.kdca.go.kr/irhp/images/egovframework/rte/infm/Immunization_Schedule_for_Children_2026.jpg)(질병관리청) [봄] | 한 번뿐인 것, 여러 번, 기간을 한 표에서 글자와 길이로 가름 | 셋을 한 표에 담는 것은 가져옴. 띠는 버림. 폭 390에서는 달 전체로 읽힘 |
| [튀빙겐](https://www.tuebingen.de/Dateien/saisonkalender.pdf), [함부르크](https://www.vzhh.de/sites/default/files/medien/136/dokumente/Verbraucherzentrale_Saisonkalender_2022_WEB.pdf) 제철표 [봄] | 이름이 줄, 달이 칸. 긴 표는 달 이름을 위아래에 되풀이 | 날짜를 모르므로 버림. 머리를 되풀이하는 것은 따라오는 머리 줄과 파일의 쪽마다로 가져옴 |
| [토스페이먼츠 세무 달력 글](https://www.tosspayments.com/blog/articles/semo-72) [글] | "매달", "연 1회만"으로 묶음 | 그려 보고 버림(횟수로 나눈 안). 날짜가 많은 이름은 표까지 내려가야 해 이름 하나를 찾는 수고가 3 |

| AQ13의 화면 | 문제 | 바꾼 것 |
| --- | --- | --- |
| 드물게 / 자주로 나눔 | 기준이 안 보이고 이름 하나만 표에 남음 | 나누지 않음 |
| 표에 자주 오는 날만 | 한 달을 모으려면 위 묶음을 다시 훑음 | 표 하나에 모든 날짜 |
| "무엇을 조심할지는 맨 앞에" | 그 자리에 답이 없음 | 기간마다 무엇을 |
| 테두리와 그림자가 있는 날짜 딱지 | 단추로 보임 | 형광펜 글자 |

**이미 나아서 그대로 둔 것:** 이름마다 할 일 한 줄, 겹치는 짝의 이름, 날이 모두 같은 이름을 한 칸에 모으기, 주말에만 붙이는 요일, 막을 머리에만 까는 글 바탕입니다.
