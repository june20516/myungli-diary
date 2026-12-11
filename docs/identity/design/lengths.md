# 슬롯별 글자 수 상한

writing 슬롯 명세의 `max_length`에 넣을 값입니다(Issue #54, #131). 굵은 세 열이 확정값입니다.

* 근거: [근거 잠금·글자 수 spec](specs/2026-10-11-depth-lock-lengths-design.md) §5, [구현 대응·글자 수 spec](specs/2026-10-15-spec-followups-design.md) §5, 결정 V27·V33
* 만드는 도구: `tools/lengths.py`. 이 표는 도구 출력을 그대로 붙인 것이고, 테스트가 둘이 같은지 확인합니다(글꼴이 있을 때).
* 글자 수는 호칭과 매개변수 값이 들어간 **최종 문장 기준**, 띄어쓰기와 문장부호를 포함합니다.

## 상한

| 슬롯 | 놓이는 칸 | 칸 폭 | 줄 | ko 초안 | ko 계산 | **ko** | **ja** | **en** |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `daily.fortune.head`<br>`daily.fortune.tag` | today sentence-block card (상자 없이 본문 폭, 시안 design-v2-today) | 320px | 2 | 32 | 42 | **32** | **32** | **57** |
| `daily.guide` | guide-question-card question (안쪽 space.20) | 280px | 2 | 40 | 36 | **36** | **30** | **70** |
| `daily.color`<br>`daily.direction`<br>`daily.number`<br>`daily.focus_time` | lucky-card 설명 시트 본문 (explain-sheet, sheet 안쪽 24, sentence-block body) | 312px | 2 | 36 | 46 | **36** | **36** | **64** |
| `daily.color_relation`<br>`daily.direction_relation`<br>`daily.number_relation` | lucky-card 설명 시트 본문, 오행 관계 문장 (explain-sheet, sheet 안쪽 24, sentence-block body, 네 줄) | 312px | 4 | - | 92 | **92** | **76** | **156** |
| `daily.focus_reason` | lucky-card 설명 시트 안 한 줄 | 312px | 1 | 10 | 22 | **10** | **10** | **18** |
| `daily.tag_label` | hanja-tag 이름 (카드 안 한 줄, 카드 안쪽 16, 앞 4 + 한자 원 22 + 간격 4, 뒤 12. diary-summary, diary-row 카드가 가장 좁음) | 246px | 1 | 10 | 22 | **10** | **10** | **18** |
| `calendar.day_level` | day-character badge (좌우 12px, day-sheet 안이 가장 좁음) | 288px | 1 | 10 | 26 | **10** | **10** | **18** |
| `calendar.score_item` | term-token label (좌우 4px) | 312px | 1 | 10 | 30 | **10** | **10** | **18** |
| `calendar.solar_term` | day-cell lunar 줄 (칸 폭 44px, 굵게) | 44px | 1 | 10 | 4 | **4** | **3** | **6** |
| `glossary.value_name` | lucky-card chip 값 (칩이 한 줄에 혼자일 때, 좌우 12px, 아이콘 16 + 간격 4) | 276px | 1 | 10 | 25 | **10** | **10** | **18** |
| `welcome.cta.start`<br>`welcome.cta.signin`<br>`preview.cta.save`<br>`preview.cta.restart`<br>`consent.cta.agree`<br>`notify-ask.cta.allow`<br>`notify-ask.cta.skip`<br>`force-update.cta.store`<br>`account-delete.cta.delete`<br>`today.guide.cta`<br>`diary-list.pick-date.cta`<br>`ui.event-edit.save`<br>`ui.event-edit.delete`<br>`account-merge.cta.merge`<br>`login-methods.merge.cta`<br>`contact.send.cta` | primary-button (좌우 space.20) | 280px | 1 | - | 23 | **23** | **19** | **42** |
| `evidence-sheet.lock.cta`<br>`day-sheet.event.add`<br>`day-sheet.diary.write-cta`<br>`share-preview.cta.share`<br>`settings.notify.denied.cta` | primary-button 시트 안 (sheet 안쪽 24, 좌우 space.20) | 272px | 1 | - | 23 | **23** | **18** | **40** |
| `diary-view.delete.confirm`<br>`event-edit.delete.confirm`<br>`account-delete.delete.confirm`<br>`settings.logout.confirm`<br>`preview.share.login-notice`<br>`profile-edit.recalc.confirm`<br>`login-methods.unlink.confirm`<br>`account-merge.merge.confirm`<br>`today.update-recommend.head` | dialog title (확인 창 슬롯의 제목 키, 바깥 24·안쪽 24, destructive 앞 mark.caution 20 + 간격 8) | 236px | 2 | - | 34 | **34** | **26** | **60** |
| `ui.action.button`<br>`diary-view.delete.confirm`<br>`event-edit.delete.confirm`<br>`account-delete.delete.confirm`<br>`settings.logout.confirm`<br>`preview.share.login-notice`<br>`profile-edit.recalc.confirm`<br>`login-methods.unlink.confirm`<br>`account-merge.merge.confirm`<br>`today.update-recommend.cta.update`<br>`today.update-recommend.cta.later` | dialog 버튼 두 개 중 하나 (확인 창 슬롯은 버튼 키, 같은 폭 둘 사이 8, 버튼 좌우 12, 가로 둘 기준) | 104px | 1 | - | 8 | **8** | **6** | **13** |
| `ui.login.provider` | social-login-button 글자 (가운데 정렬, 양쪽 16 + 로고 20 + 간격 8) | 232px | 1 | - | 19 | **19** | **15** | **34** |
| `ui.error.client`<br>`ui.error.code`<br>`ui.login.error`<br>`ui.app.trace`<br>`evidence-sheet.unlock.failed`<br>`diary-edit.saved.tags`<br>`ui.event-edit.save-failed`<br>`ui.diary-view.deleted`<br>`contact.sent.toast`<br>`ui.contact.error` | toast (좌우 16, 앞 아이콘 16 + 간격 16) | 256px | 2 | - | 48 | **48** | **34** | **78** |
| `ui.nav.tab` | tab-bar 탭 라벨 (화면 폭 4등분) | 90px | 1 | - | 9 | **9** | **7** | **15** |
| `ui.birth.option`<br>`ui.saju-chart.tab` | segmented 두 칸 중 한 칸 (check-row inline 글자 포함. birth-info-row 성별과 시간 모름 알약, 달력 종류 꼬리표는 칸 단위 줄바꿈이라 더 넓음) | 155px | 1 | - | 13 | **13** | **10** | **21** |
| `share-preview.ratio.label` | segmented 세 칸 중 한 칸 (share-preview 시트 안) | 100.7px | 1 | - | 8 | **8** | **6** | **13** |
| `consent.required.label` | check-row card 동의 항목 (좌우 16, 상자 24 + 간격 12, 보기 40) | 212px | 2 | - | 34 | **34** | **28** | **64** |
| `onboard-call.input.hint`<br>`event-edit.title.hint`<br>`event-edit.memo.hint` | text-field 안내 (좌우 16, 지우기 20 + 간격 8) | 260px | 1 | - | 17 | **17** | **14** | **31** |
| `birthplace.search.hint` | city-search 검색칸 안내 (text-field에서 돋보기 20 + 간격 8) | 232px | 1 | - | 15 | **15** | **12** | **27** |
| `diary-edit.body.placeholder` | diary-editor 입력칸 안내 (좌우 16) | 288px | 2 | - | 42 | **42** | **36** | **82** |
| `ui.app.notice`<br>`saju-chart.time-unknown.notice`<br>`diary-edit.offline.notice`<br>`ui.event-edit.offline` | notice-banner (좌우 12, 아이콘 16 + 간격 8) | 272px | 2 | - | 52 | **52** | **38** | **90** |
| `settings.notify.denied.body`<br>`settings.notify.register-failed` | notice-banner 시트 안 (sheet 안쪽 24, 바탕 fill.soft, 좌우 12, 아이콘 16 + 간격 8, 세 줄) | 264px | 3 | - | 78 | **78** | **57** | **132** |
| `ui.picker.item` | date-picker·time-picker 휠 칸 (본문 폭 3등분) | 106.7px | 1 | - | 7 | **7** | **5** | **12** |
| `evidence-sheet.section.basis`<br>`evidence-sheet.section.source`<br>`evidence-sheet.section.personal`<br>`saju-chart.yongsin.title` | lock.veil 제목 (evidence-sheet 안, 잠기면 앞에 자물쇠 16 + 간격 4) | 292px | 1 | - | 26 | **26** | **21** | **48** |
| `birthplace.standard.link`<br>`day-sheet.diary.open` | depth-link navigate 이름 (day-sheet 안이 가장 좁음, 화살표 16 + 간격 2) | 294px | 1 | - | 24 | **24** | **20** | **44** |
| `saju-chart.yongsin.open` | sentence-block locked 열기 (흐린 줄과 같은 줄 오른쪽 절반, 화살표 16 + 간격 2) | 142px | 1 | - | 12 | **12** | **9** | **19** |
| `ui.app.name`<br>`contact.bar.title` | app-bar 제목 (좌우 16, 뒤로 44, 동작 44 × 2) | 196px | 1 | - | 14 | **14** | **11** | **24** |
| `ui.diary-edit.save` | app-bar textAction 저장 글자 (최대 폭 88 = 동작 44 × 2, 좌우 space.8) | 72px | 1 | - | 6 | **6** | **4** | **8** |
| `diary-edit.draft.status` | draft-indicator 상태 글자 (app-bar 가운데 정렬: 좌우 16, 양쪽 저장 최대 88을 비운 152에서 아이콘 16 + 간격 4, 글자 수 앞 8과 글자 수 자리 64) | 60px | 1 | - | 5 | **5** | **4** | **8** |
| `onboard-time.hour.confirm` | time-picker 시진 확인 줄 | 320px | 1 | - | 29 | **29** | **23** | **54** |
| `character.reason` | day-character 이유 줄 (IA v4 기준 day-sheet 폭으로 잰 확정값, IA v5에서 day-sheet 자리는 빠졌지만 값 유지, 마지막 줄 끝 근거 아이콘: U+00A0 + 20을 뺌) | 312px | 2 | - | 59 | **59** | **44** | **102** |
| `ui.guide.card` | guide-question-card 머리글 (안쪽 space.20) | 280px | 1 | - | 27 | **27** | **22** | **50** |
| `settings.ad-free.label` | settings-row 이름 (좌우 16, 앞 아이콘 20 + 간격 12, 화살표 16, 남은 기간을 담은 키 포함) | 240px | 1 | - | 20 | **20** | **16** | **37** |
| `ui.evidence.title` | evidence-sheet 제목 (sheet 안쪽 24) | 312px | 1 | - | 18 | **18** | **14** | **32** |
| `today.featured.empty` | today 사주 기운 카드 안 한 줄 (카드 안쪽 16, type.body.ui, 한 줄) | 288px | 1 | - | 24 | **24** | **19** | **45** |
| `today.event.title` | section-header 제목 (day-sheet action이 가장 좁음: sheet 안쪽 24, 오른쪽 + 터치 44, label.lg 600) | 268px | 1 | - | 22 | **22** | **18** | **40** |
| `explain-sheet.tag.diary-link`<br>`tag-sheet.diary.cta` | 대표 태그 시트 꺾쇠 링크 (sheet 안쪽 24, 꺾쇠 16 + 간격 2, 태그 이름 포함) | 294px | 1 | - | 24 | **24** | **20** | **44** |
| `chart.ilgan_head` | my-saju 일간 소개 첫 문장 sentence-block card (today 총운과 같은 칸) | 320px | 2 | - | 42 | **42** | **34** | **82** |
| `login-methods.intro.body` | login-methods 첫머리 (본문 폭) | 320px | 3 | - | 90 | **90** | **63** | **150** |
| `login-methods.last.notice` | login-methods 마지막 수단 안내 (본문 폭) | 320px | 2 | - | 64 | **64** | **46** | **108** |
| `ui.login-methods.row` | social-login-button connected 이름·연결됨 (좌우 16, 로고 20 + 간격 8, check 16 + 간격 4, 둘이 나눔) | 120px | 1 | - | 10 | **10** | **7** | **16** |
| `ui.settings.login-methods` | settings-row 이름 (좌우 16, 앞 아이콘 20 + 간격 12, 화살표 16) | 240px | 1 | - | 20 | **20** | **16** | **37** |
| `account-merge.title.head` | account-merge 제목 (본문 폭) | 320px | 2 | - | 36 | **36** | **30** | **66** |
| `account-merge.title.body` | account-merge 설명 (본문 폭) | 320px | 4 | - | 120 | **120** | **84** | **200** |
| `account-merge.choice.label` | account-choice 묶음 이름 (본문 폭) | 320px | 1 | - | 31 | **31** | **25** | **58** |
| `account-merge.overlap.notice` | account-merge 겹치는 날 안내 (아이콘 16 + 간격 8) | 296px | 2 | - | 58 | **58** | **42** | **100** |
| `ui.account-merge.choice` | account-choice 현재·가져올 계정 알약 (카드 안 256의 절반, 좌우 8 + 테두리 1) | 110px | 1 | - | 11 | **11** | **9** | **19** |
| `ui.account-merge.saju` | account-choice 사주 요약 (카드 안 폭, 고름 표시 22 + 간격 10) | 256px | 1 | - | 23 | **28** | **22** | **43** |
| `account-merge.auth.body` | account-merge 인증 단계 안내 (본문 폭) | 320px | 3 | - | 90 | **90** | **63** | **150** |
| `ui.account-merge.summary` | account-merge 가져올 기록·구매 상자 줄 이름 (상자 안쪽 16, 값 자리 56) | 232px | 1 | - | 19 | **19** | **15** | **35** |
| `purchase-history.missing.notice` | purchase-history 문의 안내 (본문 폭, 좌우 4) | 312px | 2 | - | 62 | **62** | **46** | **106** |
| `ui.purchase.status` | purchase-row 상태 낱말 (바탕 없는 글자, 최대 100) | 100px | 1 | - | 9 | **9** | **6** | **14** |
| `ui.purchase.meta` | purchase-row 구매일 줄, 사용 기간 줄 (키마다 한 줄, 카드 안쪽 16) | 288px | 1 | - | 26 | **27** | **21** | **48** |
| `ad-free.buy.cta`<br>`ad-free.history.cta` | offer-card 안 primary-button (카드 안쪽 20, 버튼 좌우 20) | 240px | 1 | - | 20 | **20** | **16** | **35** |
| `ad-free.offer.period` | offer-card 확인 첫 줄 기간 (카드 안쪽 20, check 16 + 간격 8, type.body.ui) | 256px | 1 | - | 21 | **21** | **17** | **39** |
| `ui.ad-free.renewal` | offer-card 확인 둘째 줄 자동 결제 없음 (카드 안쪽 20, check 16 + 간격 8, type.body.ui, 두 줄) | 256px | 2 | - | 48 | **48** | **34** | **78** |
| `ui.ad-free.benefit` | offer-card owned 혜택 한 줄 (카드 안쪽 20, type.caption.lg, 두 줄) | 280px | 2 | - | 56 | **56** | **40** | **94** |
| `profile-edit.recalc.notice` | settings-row groupNote (묶음 카드 위, 좌우 16) | 288px | 2 | - | 62 | **62** | **46** | **104** |
| `ui.settings.row`<br>`ui.profile-edit.birthplace` | settings-row 이름과 값 (좌우 16, 앞 아이콘 20 + 간격 12, 화살표 16, 사이 space.8, 둘이 나눔) | 116px | 1 | - | 9 | **9** | **7** | **16** |
| `ui.legal.row` | settings-row 이름 (좌우 16, 화살표 16) | 272px | 1 | - | 23 | **23** | **18** | **42** |
| `ui.saju.header` | 사주 표 열 머리와 band-table 띠 머리 term-token label (상한은 옛 manse-table 행 머리 52, 좌우 4, 두 줄 그대로. V89 뒤 자리가 더 넓음) | 44px | 2 | - | 8 | **8** | **4** | **10** |
| `ui.saju.tag` | daeun-table 꼬리표 tag.status (기둥 52 × 2 + 간격 4, 좌우 8) | 92px | 1 | - | 8 | **8** | **6** | **13** |
| `ui.evidence.personal-empty` | evidence-sheet 빈 해석 안내 (sheet 안쪽 24, 두 줄) | 312px | 2 | - | 58 | **58** | **42** | **98** |
| `ui.birth-info.row` | birth-info-row 시진 hanja-tag 이름 (본문 폭, 앞 4 + 한자 원 22 + 간격 4, 뒤 12, 시간 앞 8 + 시간 자리 56) | 214px | 1 | - | 19 | **19** | **15** | **34** |
| `contact.intro.body` | contact 첫머리 (본문 폭, 세 줄) | 320px | 3 | - | 90 | **90** | **63** | **150** |
| `contact.message.field`<br>`contact.email.field` | text-field label 칸 이름 (본문 폭, 한 줄) | 320px | 1 | - | 29 | **29** | **23** | **53** |
| `contact.attached.notice` | contact 함께 보내는 정보 고지 (본문 폭, 세 줄) | 320px | 3 | - | 96 | **96** | **69** | **162** |
| `contact.address.note` | contact 주소 안내 문장 (본문 폭, 두 줄. 다음 줄 주소 {email}은 E14 고정값이라 뺌) | 320px | 2 | - | 64 | **64** | **46** | **108** |
| `day-sheet.event.all-day` | event-row list 시각 칸 종일 꼬리표 tag.status (칸 58 − 간격 8, 좌우 8) | 34px | 1 | - | 3 | **3** | **1** | **3** |
| `day-sheet.verdict.expand`<br>`day-sheet.verdict.collapse` | fortune-verdict 안내 줄 (카드 안쪽 16, 꺾쇠 16 + 간격 4, 가운데) | 260px | 1 | - | 23 | **23** | **19** | **43** |
| `evidence-sheet.unlock.until` | evidence-sheet 열림 꼬리표 (제목 아래 혼자 한 줄, 좌우 8, 시계 16 + 간격 4) | 276px | 1 | - | 27 | **27** | **22** | **49** |
| `today.lucky-color.pair.intro` | colorPairSheet 맨 위 한 줄 (sheet 안쪽 24, type.caption.lg) | 312px | 1 | - | 31 | **31** | **23** | **53** |
| `today.lucky-time.day.title`<br>`today.lucky-time.night.title` | explain-sheet 제목 (sheet 안쪽 24, type.subtitle) | 312px | 1 | - | 23 | **23** | **18** | **40** |
| `today.lucky-time.night.dawn`<br>`today.lucky-time.night.tonight` | lucky-card 밤 칩 때 낱말 (칩이 한 줄에 혼자일 때, 좌우 12, 달 16 + 간격 4, 낱말 뒤 간격 4, 시각 값 자리 88) | 184px | 1 | - | 16 | **16** | **13** | **29** |
| `today.lucky-time.band.day`<br>`today.lucky-time.band.night` | timeBand 머리 낱말 (좁은 밤 다섯 칸 폭, 해와 달 16 + 간격 4) | 108.8px | 1 | - | 10 | **10** | **8** | **17** |
| `today.lucky-time.band.now` | timeBand 지금 꼬리표 (밤 다섯 칸 폭 안, 좌우 space.4, time 포함) | 120.8px | 1 | - | 13 | **13** | **9** | **22** |
| `today.lucky-time.band.yesterday`<br>`today.lucky-time.band.tomorrow` | timeBand 끝 눈금 날 낱말 (밤 다섯 칸 쪽 끝에서 경계 시각 반폭과 간격 8까지, 낱말 뒤 간격 4와 시각 32) | 68.8px | 1 | - | 7 | **7** | **5** | **11** |
| `ui.shinsal.weighing` | explain-sheet weighingNote 상자 (fill.soft, 안쪽 12, check 16 + 간격 8, type.caption.lg) | 264px | 2 | - | 52 | **52** | **38** | **88** |
| `ad-free.unavailable.body` | offer-card 상품 없음 안내 (카드 안쪽 20, type.body.ui, 두 줄) | 280px | 2 | - | 50 | **50** | **38** | **86** |
| `ui.explain.term-empty` | term-token 풀이 시트 빈 안내 (sheet 안쪽 24, type.body.ui, 두 줄) | 312px | 2 | - | 58 | **58** | **42** | **98** |
| `today.date.virtue` | date-header 덕일 hanja-tag compact (음력, 일진 줄이 칸 단위로 넘겨 혼자 한 줄일 때, type.caption.md) | 290px | 1 | - | 28 | **28** | **23** | **52** |
| `ui.saju.stage-marker` | stage-strip 자리 표시 원 안 기둥 한 글자 (원 18, caption.sm 700) | 18px | 1 | - | - | **1** | **1** | **1** |
| `chart.yongsin_method` | saju-chart 본문 sentence-block body | 본문 | 제한 없음 | 60 | - | **60** | **60** | **108** |
| `calc-basis.longitude.body` | calc-basis 본문 sentence-block body | 본문 | 제한 없음 | 120 | - | **120** | **120** | **216** |

키별 상한 (행 값과 다른 키, writing `key_max_length`):

| 언어 | 슬롯 | 키 | 상한 | 이유 |
| --- | --- | --- | --- | --- |
| ja | `ui.login.provider` | `loginKakaoLabel` | **34** | en 상한을 씀: ja 원고가 영문(카카오 가이드에 일본어 문구 없음, #143). 실측 106px로 칸 232px에 들어감 |
| en | `ui.saju.header` | `manseRowHiddenStems` | **12** | 실측: 낱말마다 행 머리 44px 한 줄(Hidden 37.8px, stems 32.1px)이라 두 줄 안, 결정 V53 |
| ja | `contact.email.field` | `contactEmailFieldHint` | **16** | 실측: ja 원고도 라틴 주소 예시 name@example.com. 실측 158.6px로 칸 260px 한 줄 안, 결정 V55 |
| ja | `ui.app.trace` | `traceIdLabel` | **41** | 실측: 이름과 32자리 번호. 이름 88.1px, 번호 231.9px(가장 넓은 hex 4)가 각각 272px 한 줄이라 두 줄 안, 결정 V138 |
| ko | `ui.purchase.status` | `purchaseStatusActive` | **5** | 따로 잼: purchase-row 사용 중 채운 알약 (최대 100, 좌우 8, 아이콘 16 + 간격 4, 600) |
| ja | `ui.purchase.status` | `purchaseStatusActive` | **3** | 따로 잼: purchase-row 사용 중 채운 알약 (최대 100, 좌우 8, 아이콘 16 + 간격 4, 600) |
| en | `ui.purchase.status` | `purchaseStatusActive` | **8** | 따로 잼: purchase-row 사용 중 채운 알약 (최대 100, 좌우 8, 아이콘 16 + 간격 4, 600) |
| ko | `ui.login.provider` | `loginLineLabel` | **16** | 따로 잼: LINE 버튼 글자 (공식 자산 구분선 비율 198px, 결정 V46) |
| ja | `ui.login.provider` | `loginLineLabel` | **13** | 따로 잼: LINE 버튼 글자 (공식 자산 구분선 비율 198px, 결정 V46) |
| en | `ui.login.provider` | `loginLineLabel` | **28** | 따로 잼: LINE 버튼 글자 (공식 자산 구분선 비율 198px, 결정 V46) |
| ko | `ui.saju.tag` | `sajuTagMe` | **7** | 따로 잼: saju-pillars tag.me (기둥 75.5, 좌우 6, 10px 굵게) |
| ja | `ui.saju.tag` | `sajuTagMe` | **5** | 따로 잼: saju-pillars tag.me (기둥 75.5, 좌우 6, 10px 굵게) |
| en | `ui.saju.tag` | `sajuTagMe` | **10** | 따로 잼: saju-pillars tag.me (기둥 75.5, 좌우 6, 10px 굵게) |
| ko | `contact.message.field` | `contactMessageFieldHint` | **34** | 따로 잼: text-field multiline 칸 안 안내 (좌우 16, 지우기 20 + 간격 8, 두 줄) |
| ja | `contact.message.field` | `contactMessageFieldHint` | **28** | 따로 잼: text-field multiline 칸 안 안내 (좌우 16, 지우기 20 + 간격 8, 두 줄) |
| en | `contact.message.field` | `contactMessageFieldHint` | **62** | 따로 잼: text-field multiline 칸 안 안내 (좌우 16, 지우기 20 + 간격 8, 두 줄) |
| ko | `contact.email.field` | `contactEmailFieldHint` | **17** | 따로 잼: text-field 칸 안 안내 (좌우 16, 지우기 20 + 간격 8) |
| en | `contact.email.field` | `contactEmailFieldHint` | **31** | 따로 잼: text-field 칸 안 안내 (좌우 16, 지우기 20 + 간격 8) |
| ko | `settings.notify.register-failed` | `settingsNotifyRegisterFailedCta` | **23** | 따로 잼: primary-button 시트 안 다시 시도 (sheet 안쪽 24, 좌우 space.20) |
| ja | `settings.notify.register-failed` | `settingsNotifyRegisterFailedCta` | **18** | 따로 잼: primary-button 시트 안 다시 시도 (sheet 안쪽 24, 좌우 space.20) |
| en | `settings.notify.register-failed` | `settingsNotifyRegisterFailedCta` | **40** | 따로 잼: primary-button 시트 안 다시 시도 (sheet 안쪽 24, 좌우 space.20) |
| ko | `ui.contact.error` | `contactEmailInvalid` | **60** | 따로 잼: text-field errorLine (본문 폭, 앞 mark.caution 16 + 간격 4, 두 줄) |
| ja | `ui.contact.error` | `contactEmailInvalid` | **44** | 따로 잼: text-field errorLine (본문 폭, 앞 mark.caution 16 + 간격 4, 두 줄) |
| en | `ui.contact.error` | `contactEmailInvalid` | **100** | 따로 잼: text-field errorLine (본문 폭, 앞 mark.caution 16 + 간격 4, 두 줄) |

상한을 두지 않는 슬롯 (레이아웃이 길이를 막지 않음):

| 슬롯 | 상한 없음 이유 |
| --- | --- |
| `ui.depth.evidence_link` | 스크린리더 전용(화면에 보이지 않음) |
| `ui.keyboard.dismiss` | 스크린리더 전용(화면에 보이지 않음) |
| `ui.nav.a11y` | 스크린리더 전용(화면에 보이지 않음) |
| `ui.a11y.label` | 스크린리더 전용(화면에 보이지 않음) |
| `ui.picker.label` | 스크린리더 전용(화면에 보이지 않음) |
| `evidence-sheet.a11y.locked` | 스크린리더 전용(화면에 보이지 않음) |
| `evidence-sheet.a11y.checking` | 스크린리더 전용(화면에 보이지 않음) |
| `evidence-sheet.a11y.unlocked` | 스크린리더 전용(화면에 보이지 않음) |
| `today.reaction.label` | 스크린리더 전용(화면에 보이지 않음) |
| `chart.ilgan_body` | 스크롤 본문 |
| `chart.yongsin_summary` | 스크롤 본문 |
| `term.meaning` | 스크롤 본문(풀이 시트·태그 모아보기) |
| `ui.app.bootstrap` | 스크롤 본문(error-state 문장) |
| `system.apple_return` | app 밖 화면(server 웹 페이지) |
| `ui.guide.a11y` | 스크린리더 전용(화면에 보이지 않음) |
| `login.discard.notice` | 확인 창 본문(창이 늘어남) |
| `ui.depth.explain` | 스크린리더 전용(화면에 보이지 않음) |
| `login-methods.error.body` | 확인 창 본문(창이 늘어남) |
| `ui.account-merge.error` | 확인 창 본문(창이 늘어남) |
| `login-methods.in-use.body` | 확인 창 본문(창이 늘어남) |
| `account-merge.not-other.body` | 확인 창 본문(창이 늘어남) |
| `ui.purchase.product` | purchase-row 상품 이름(말줄임 없이 줄바꿈, 스토어 이름 대체) |
| `ui.day-cell.lunar` | day-cell 윤달 표지(형식 고정, 글자 수 대신 칸 폭 44px로 확인) |
| `ui.saju.a11y` | 스크린리더 전용(화면에 보이지 않음) |
| `ui.lucky-card.a11y` | 스크린리더 전용(화면에 보이지 않음) |
| `ui.share.a11y` | 스크린리더 전용(화면에 보이지 않음) |
| `ui.system.tracking` | iOS 시스템 창(ATT 본문, 앱이 그리지 않음) |
| `today.update-recommend.body` | 확인 창 본문(창이 늘어남) |
| `settings.version.label` | 설정 맨 아래 버전 표기(형식 고정, 글자 수 대신 본문 폭 320px로 확인) |
| `settings.version.label-staging` | 설정 맨 아래 staging 버전 표기(형식 고정, 글자 수 대신 본문 폭 320px로 확인) |

* **ko 계산**: 레이아웃에 들어가는 글자 수입니다. 확정값은 writing 초안과 이 값 중 작은 값입니다(ja 초안 = ko, en 초안 = ko × 1.8). 초안이 `-`인 칸(#131에서 더한 칸)은 계산값이 곧 확정값입니다.
* **IA 자리와 슬롯 이름:** 표는 writing 슬롯 id로 적습니다. D77로 IA에 더한 자리(`today.evidence.link`는 IA v5에서 지워졌고, writing 슬롯 `ui.depth.evidence_link`는 스크린리더 이름이라 상한이 없음) 중 writing이 기존 `ui.*` 슬롯에 `ia`로 담은 것은 그 슬롯 행을 봅니다(W33): `evidence-sheet.sheet.title` = `ui.evidence.title`, `login.error.body` = `ui.login.error`, `event-edit.save.cta`·`delete.cta` = `ui.event-edit.save`·`delete`, `event-edit.offline.notice` = `ui.event-edit.offline`, `event-edit.save.failed` = `ui.event-edit.save-failed`, `diary-edit.save.cta` = `ui.diary-edit.save`, `diary-view.deleted.toast` = `ui.diary-view.deleted`. 옛 content 슬롯 `settings.calculation_basis`는 `calc-basis.longitude.body`로 옮겨 갔습니다(W21). 기본 깊이 설정(segmented 세 칸, settings-row 값)은 D79로 빠져 `ui.depth.surface`·`evidence`·`default_label` 행을 지웠고, `ui.depth.explain`은 풀이 시트의 접근성 라벨로만 남아 상한이 없습니다(#318).
* **여러 자리에 쓰는 슬롯은 가장 좁은 자리의 값**을 받습니다. 예를 들어 `ui.action.button`은 `primary-button`과 `dialog` 버튼에 쓰이므로 dialog 버튼 폭(124px)으로 잽니다.
* **확인 창 슬롯**(`diary-view.delete.confirm` 등 8개)은 한 슬롯에 제목·본문·버튼 키가 함께 있어 두 칸에 나옵니다. 제목 키는 "dialog title" 행, 버튼 키는 "dialog 버튼" 행의 값이고, 본문 키는 창이 늘어나므로 상한이 없습니다. writing은 슬롯을 나누지 않고 제목 키 상한을 `key_max_length`로 담았습니다(W26, #191).
* `character.reason`은 마지막 줄 끝에 `depth-link` `inline-end` 근거 아이콘(앞 U+00A0 + 20)이 붙으므로, 마지막 줄에서 그 폭에 해당하는 글자 수를 한 번 뺍니다(4.0.0, V63). 3.4.0까지는 링크 원고("근거 보기" + 화살표 16) 폭을 뺐습니다.
* 칸 앞에 아이콘이 붙는 상태가 있으면 그 폭을 뺐습니다: 잠긴 구역 제목(자물쇠 14 + 간격 4), destructive 확인 창 제목(`mark.caution` 11.3 + 띄어쓰기 3.5 → 15), toast(아이콘 16 + 간격 16).
* **2.7.0(#389·#260):** 로그인 수단·계정 합치기 11행을 더하고 윤달 표지는 상한 없음 표에 넣었습니다. 기존 확정값은 그대로입니다. `login-methods.error.body`·`ui.account-merge.error`는 `dialog` `notice`의 본문이라 상한이 없습니다. `ui.account-merge.choice`는 가장 좁은 "현재 계정" 알약(110px)으로, 사주 요약은 따로 나눈 `ui.account-merge.saju`(256px)로 잽니다. `ui.day-cell.lunar`(윤달 표지 "윤{month}.1")는 숫자가 섞인 고정 형식이라 한글로 채운 글자 수가 폭을 대신하지 못해 상한 없음으로 두고 칸 폭 44px로 확인합니다(ko "윤12.1" 26.4px). `ui.login.provider`는 로고를 왼쪽에 고정하고 글자를 가운데 두므로 양쪽에 로고 자리를 비운 232px로 다시 쟀습니다(지금 원고는 모두 들어감).
* **3.0.0(#480·#483·#494·#475):** 로그인 수단 합치기 입구·구매 내역 버튼을 `primary-button` 행에 더하고 `ad-free.restore.cta`를 뺐습니다. 계정 합치기 인증 안내·가져올 기록·구매 상자 줄 이름·구매 내역 문의 안내·구매 줄 상태 낱말(`ui.purchase.status`)·구매일과 사용 기간 줄(`ui.purchase.meta`) 5행을 더했습니다. 상태 낱말과 구매일 줄은 상한이 달라 슬롯을 나눴습니다(writing 상한은 슬롯 단위). 두 확인 창 본문(`login-methods.in-use.body`·`account-merge.not-other.body`)과 상품 이름(`ui.purchase.product`, 줄바꿈하고 스토어 이름으로 대체될 수 있음)은 상한 없음입니다. LINE 라벨 키 `loginLineLabel`은 공식 자산 구분선 비율을 따른 198px로 따로 재 "키별 상한" 표에 냅니다(결정 V46). `account-merge.cta.cancel`은 IA에서 빠져(PR #511, 결정 V44) `primary-button` 행에서 뺐습니다.
* **3.1.0(#564·#548):** 구매 줄은 구매일 줄과 사용 기간 줄로 나뉘어(W44, 결정 V47) `ui.purchase.meta`는 키마다 한 줄 288px로 잽니다(값 그대로). `offer-card` 안 버튼 `ad-free.buy.cta`·`ad-free.history.cta`는 카드 안쪽 20 안이라 240px 행으로 따로 잽니다. `ad-free.history.cta`는 화면 폭 버튼 행(23·19·42)에서 옮겨 20·16·35가 됐습니다(원고 "구매 내역" 5자, en 16자로 들어감). 기간 고지 `ad-free.offer.period`는 카드 안 280px 한 줄입니다. 같은 때 상한 없음 표에 네 번 겹쳐 있던 `ui.day-cell.lunar` 행을 하나로 정리했습니다.
* **3.2.0(#354·#587):** 다시 계산 안내 `profile-edit.recalc.notice`는 `settings-row` `groupNote`(묶음 카드 위, `type.caption.md`, 두 줄, 288px)로 잽니다(결정 V50, 지금 원고 ko 32자로 들어감). `account-choice` 사주 줄은 윤달 낱말이 더해져도 256px 한 줄 안이라 `ui.account-merge.saju`는 그대로입니다(en 시각 모름 248.8px, V48). 대운·세운 십성 라벨은 `glossary.value_name`이 다른 자리와 같은 슬롯이라 상한 행을 두지 않고 두 줄 줄바꿈으로 받습니다(V49).
* **3.3.0(#710, writing W51):** IA 밖 새 `ui.*` 슬롯 7개를 쟀습니다. 기존 확정값은 그대로입니다.
  * `ui.settings.row`(설정 줄 이름과 알림 꺼짐 값)와 `ui.profile-edit.birthplace`(출생지 값)는 이름과 값이 한 줄을 나누므로, 화살표와 앞 아이콘(20 + 간격 12)을 뺀 줄(240)에서 사이 `space.8`을 두고 반씩(116px) 잽니다(4.0.0). `ui.legal.row`(문서 이름, 값 없음)는 `settings.ad-free.label`과 같은 272px입니다.
  * `ui.saju-chart.tab`은 `ui.birth.option`과 같은 segmented 두 칸입니다.
  * `ui.saju.header`는 가장 좁은 만세력 행 머리(52px, term-token `label` 좌우 4)에서 두 줄로 잽니다. 행 머리는 대운 라벨처럼 낱말 단위 두 줄을 허용합니다(결정 V53). en `manseRowHiddenStems` "Hidden stems"는 이름 자리 추정(10)을 넘지만 낱말마다 44px 한 줄에 들어가 실측 상한 12를 "키별 상한" 표에 냅니다. (2026-11-07 개정: V89로 만세력 행 머리 열이 없어지고 띠 이름은 `band-table` 띠 머리줄 칩, 열 머리는 네 열 같은 폭(74px)입니다. 다만 `band-table` 일주 열 머리는 나 꼬리표와 한 줄이라 글자 실효 폭이 약 32px(74 − 간격 4 − ja "わたし" 꼬리표 36)로 옛 행 머리(44px 두 줄)보다 좁은 한 줄입니다. 지금 원고 일주, Day, 日柱는 700 굵기 실측 약 21px로 들어가고, 넘치면 꼬리표를 열 머리 아래 줄로 내립니다(V89). 그 밖의 자리는 더 넓어 확정 상한은 그대로 둡니다.)
  * `ui.saju.tag`는 대운 꼬리표 `tag.status`로 잽니다. 꼬리표는 줄에 하나라 이웃 기둥 위로 넘쳐 기둥 둘과 간격(108px)까지 쓰고(결정 V53), 좌우 8을 뺀 92px입니다. 2026-11-07부터 꼬리표는 `luck-pillar` 강조 바탕 밖 아래 줄이고(V90) 폭은 그대로입니다. '나' 꼬리표 `sajuTagMe`(`tag.me`, 10px 굵게, 원국표 기둥 폭)는 "키별 상한" 표에 따로 냅니다.
  * `ui.evidence.personal-empty`는 표 칸에서 연 근거 시트의 빈 해석 안내(결정 V54, sheet 본문 폭 두 줄)입니다.
  * 스크린리더 전용 `ui.saju.a11y`, `ui.lucky-card.a11y`, `ui.share.a11y`와 iOS 시스템 창 `ui.system.tracking`은 상한 없음 표에 넣었습니다.
  * 원고와 견준 결과(writing R26): en `sajuChartTabLuck` "Calendar and luck cycles"(24자)가 상한 22를 넘습니다(실측 155.1px로 칸 156px에 여유가 없음). segmented는 글자를 줄이지 않으므로 writing에 줄이기를 요청했습니다. 나머지 원고는 모두 들어갑니다.
* **3.4.0(#763, D102 문의 화면 `contact`, 결정 V55):** IA 슬롯 8개와 IA 밖 `ui.contact.error`를 쟀습니다. 기존 확정값은 그대로입니다.
  * 제목 `contact.bar.title`은 `ui.app.name` 행, 보내기 버튼 `contact.send.cta`는 `primary-button` 행, 보낸 결과 `contact.sent.toast`와 보내기 실패 `ui.contact.error`는 toast 행에 더했습니다.
  * 첫머리 `contact.intro.body`(본문 폭 세 줄, `type.body.ui`), 함께 보내는 정보 고지 `contact.attached.notice`(세 줄), 주소 안내 `contact.address.note`(두 줄, `type.caption.lg`)를 새 행으로 잽니다. 주소 안내의 다음 줄 주소 `{email}`은 E14 고정값이라 문장만 잽니다.
  * 칸 이름 `contact.message.field`·`contact.email.field`의 행 값은 `text-field` `label`(본문 폭 한 줄) 기준입니다. 칸 안 안내 키 `contactMessageFieldHint`(multiline 두 줄)와 `contactEmailFieldHint`(한 줄), 메일 칸 오류 `contactEmailInvalid`(`errorLine`, 앞 `mark.caution` 15)는 "키별 상한" 표에 냅니다. ja `contactEmailFieldHint`는 라틴 주소 예시라 전각 추정(14) 대신 실측 상한 16입니다(158.6px, 칸 260px).
  * 원고와 견준 결과(writing R29): 모든 원고가 상한 안입니다.
* **4.0.0(DS1 #801, 결정 V58):** 설정 화면 메뉴 줄에 앞 아이콘(20 + 간격 12)이 생겨 `settings-row` 이름 자리를 다시 잽니다. `settings.ad-free.label`·`ui.settings.login-methods`는 240px(ko 23 → 20, ja 18 → 16, en 42 → 37), 이름과 값이 나누는 `ui.settings.row`·`ui.profile-edit.birthplace`는 아이콘을 뺀 나머지를 반씩 116px(ko 11 → 9, ja 8 → 7, en 19 → 16)입니다. `ui.profile-edit.birthplace`는 앞 아이콘이 없는 줄이지만 같은 행이라 더 좁은 설정 줄 값을 따릅니다. `ui.legal.row`(약관 목록, 앞 아이콘 없음)는 272px 그대로입니다.
  * 원고와 견준 결과(writing R29): 모든 원고가 새 상한 안입니다. 가장 빠듯한 것은 en `profileEditBirthplaceKorea`(15/16)입니다.
* **4.0.0 근거 진입점(DS1 #801, 결정 V63):** "근거 보기" 글자 링크가 primary 아이콘(`book-open-text` 20)이 되어 `ui.depth.evidence_link`는 스크린리더 이름(상한 없음)으로 옮겼습니다. `character.reason` 마지막 줄에서는 링크 원고 폭 대신 U+00A0 + 아이콘 20만 빼므로 상한이 늘었습니다(ko 57 → 61, ja 39 → 44, en 90 → 104). 지금 원고는 모두 들어갑니다.
* **4.0.0 시트, 확인 창, 아이콘 폭(DS1 최종 리뷰, 결정 V56·V57·V64·V65):** 명세 폭이 바뀐 자리를 다시 잽니다. 측정 상수(`SHEET_PADDING` 등)는 테스트가 컴포넌트 JSON 값과 대조합니다.
  * 시트 안쪽 20 → 24(폭 312): `ui.evidence.title`(ja 15 → 14, en 33 → 32), `ui.evidence.personal-empty`(ko 60 → 58, en 100 → 98), `lock.veil` 제목 행(자물쇠 14 → 16도 함께, ko 27 → 26, ja 22 → 21, en 50 → 48), `day-sheet.diary.open` 행(화살표 16, ko 25 → 24, en 45 → 44), `character.reason`(day-sheet 안이 가장 좁음, ko 61 → 59, en 104 → 102), 시트 안 버튼 넷은 새 행(272px, ja 19 → 18, en 42 → 40), `share-preview.ratio.label`, `calendar.day_level`(배지 좌우 12)과 행운 칩 설명(설명 시트 본문 `type.sentence.body` 15, 확정값 그대로).
  * 확인 창 바깥 28 → 24, 경고 표시 15 → 20 + 간격 8: 제목 행 ja 28 → 26. 같은 폭 두 버튼(좌우 안쪽 12, 가로 둘 기준 104px): 버튼 행 ko 10 → 8, ja 7 → 6, en 16 → 13.
  * 그 밖: `saju-chart.yongsin.open`(화살표 16, en 20 → 19), segmented 트랙 4(`ui.birth.option` 행 en 22 → 21), `ui.login-methods.row`(check 16), `contactEmailInvalid`(경고 표시 16 + 4, en 102 → 100).
  * 원고와 견준 결과(writing R29): ja `accountDeleteDeleteConfirm`(28자)이 새 제목 상한 26을 넘습니다. 나머지 원고는 모두 들어갑니다.
* **5.0.0(DS1 2단계 #801, 결정 V82, V88, V91, V94):** 화면 결정 시안의 새 자리와 바뀐 자리를 잽니다. 기존 확정값은 그대로입니다.
  * `ui.diary-edit.save`는 아래 고정 버튼이 아니라 일기 쓰기 상단 바 오른쪽 글자 버튼(`app-bar` `textAction`)이 되어 `primary-button` 행에서 옮겼습니다. 버튼 최대 폭은 동작 아이콘 둘 자리(44 × 2 = 88)이고 좌우 `space.8`을 뺀 72px입니다(ko 23 → 6, ja 18 → 4, en 40 → 8). 지금 원고 "저장"(2자), "保存", "Save"는 들어갑니다.
  * `diary-edit.draft.status`(가운데 초안 상태)는 상단 바 가운데 정렬이라(시안 `design-ds1-screen-f-c`의 `1fr auto 1fr`, `draft-indicator` `container.align`) 뒤로 쪽도 저장 버튼 최대 폭만큼 비운 가운데 152px에서 아이콘 16 + 간격 4, 글자 수 앞 `space.8`, 글자 수 자리 64를 뺀 60px 한 줄입니다(ko 5, ja 4, en 8). 글자 수 자리 64는 가장 넓은 en "9,999 chars"(12px 실측 63.8px)이고, 글자 수 틀 `diary-edit.length.count`는 이 폭 안이어야 합니다. 넘치면 상태 글자 끝을 말줄임하고 글자 수는 지킵니다(`draft-indicator` 규칙). 지금 원고 가운데 `diaryEditDraftStatusLocal`(ko "기기에 임시 저장됨" 10자 86.4px, ja 13자, en 26자)은 넘어 writing에 줄이기를 요청합니다. "저장 중", "저장됨"과 ja, en 같은 키는 들어갑니다.
  * `ui.birth-info.row`(사주 표 출생 정보 줄 시진 태그 이름, writing 슬롯 `birthInfoHour` "{branch}시")는 칸 단위 줄바꿈(V88)이라 시진 칸 하나가 본문 폭 320을 다 쓰는 경우로 잽니다. `hanja-tag` 둘레 42, 시간 앞 `space.8`, 시간 자리 56(가장 넓은 ja "午後11:30")을 뺀 214px입니다. 세 칸이 한 줄에 함께 들어가는지는 화면에서 봅니다(ko "미시" 22px).
  * 성별과 시간 모름 알약은 출생 정보 입력과 같은 낱말이라 `ui.birth.option`(`genderMale`·`genderFemale`·`timeUnknownLabel`)을 함께 씁니다. 알약(좌우 8 + 테두리 1)은 칸 단위 줄바꿈이라 segmented 칸(155px)보다 넓어 그 행 값 그대로입니다. 달력 종류 꼬리표(`calendarSolar`·`calendarLunar`)도 같습니다.
  * `ui.saju.stage-marker`(12운성 막대 자리 표시 원 18 안 기둥 한 글자 넷)는 이름 자리 계산이 맞지 않는 한 글자 칸이라 칸 폭으로 확인해 세 언어 모두 1입니다(ko 시 9.3px, ja 時 전각 11px, en 대문자 W 10.8px).
  * `band-table` 빈 칸의 "없음"은 스크린리더만 읽어 상한이 없습니다. 기존 스크린리더 슬롯 `ui.saju.a11y`의 새 키(제안 `bandTableEmptyCell`)로 요청합니다.
  * `today.featured.empty`(대표 태그가 없는 날 사주 기운 카드 안 한 줄, D112, 결정 V95)는 카드 안쪽 16을 뺀 288px, `type.body.ui` 한 줄입니다(ko 24, ja 19, en 45). 지금 원고 ko "오늘은 두드러진 사주 기운이 없어요."(20자), ja 18자, en "No standout chart energies today."(33자)는 모두 들어갑니다.
  * `today.event.title`(일정 섹션 제목, #859, 결정 V97)은 오늘 화면 `plain`과 그날 시트 `action`(오른쪽 + 터치 44)이 같은 키라, 좁은 그날 시트 쪽 268px(시트 안쪽 24를 뺀 312에서 44)으로 잽니다. `type.label.lg` 600 한 줄(ko 22, ja 18, en 40). 지금 원고 ko "일정", ja "予定", en "Events"는 들어갑니다.
  * `explain-sheet.tag.diary-link`와 `tag-sheet.diary.cta`(대표 태그 시트의 모아보기 꺾쇠 링크, V73)는 같은 말이라 한 줄로 잽니다. 시트 안 312에서 꺾쇠 16과 간격 2를 뺀 294px, `type.label.lg` 한 줄(ko 24, ja 20, en 44)이고 태그 이름까지 센 글자 수입니다. 지금 원고에 가장 긴 태그 이름을 넣어도 들어갑니다(ko "{tag} 태그가 붙은 내 일기 보기" 15자 + "재성이 많은 날" 8자 = 23, ja 12자 + 6자 = 18, en 20자 + "Month branch clash" 18자 = 38). 태그 이름 상한(`daily.tag_label` ko 10, ja 10, en 18) 끝까지 쓴 이름은 보장하지 않습니다: 틀이 지금 길이면 이름이 ko 9자, ja 8자를 넘을 때 넘칩니다. writing 검사는 `{tag}`를 지금 원고의 가장 긴 이름으로 바꿔 대조하므로, 새 태그 이름이 길어지면 이 슬롯에서 걸립니다. 그때는 틀을 줄이거나 두 줄 칸으로 다시 잽니다.
  * 검수 회차2 그날 시트와 D118 새 슬롯(2026-11-10, #946, #950): `day-sheet.event.all-day`(종일 꼬리표)는 시각 칸 58에서 간격 8과 `tag.status` 좌우 8을 뺀 34px라 ko 3, ja 1, en 3입니다. ja "終日", en "All day"처럼 칸을 넘는 말은 시각이 넘칠 때와 같이 꼬리표를 제목 위 한 줄로 올립니다(`event-row` `allDay.overflow`, V107). `day-sheet.verdict.expand`, `collapse`(길흉 내역 안내 줄)는 카드 안쪽 16과 꺾쇠를 뺀 260px 한 줄입니다(원고는 개수 없이 "내역 보기", writing R36-4, #986 ③으로 `count`를 셀 일이 없어짐). `evidence-sheet.unlock.until`(열림 꼬리표)은 제목 아래로 내렸을 때 혼자 쓰는 276px 한 줄이고 `date`까지 셉니다(V112).
  * D123 행운 색 둘인 날과 집중 시간 낮, 밤 새 슬롯(2026-11-12, #1020): 원고가 아직 없어 계산값이 확정값입니다.
    * `today.lucky-color.pair.intro`(색 둘인 날 시트 맨 위)는 시트 안 312px `type.caption.lg` 한 줄(ko 31)이고, `today.lucky-time.day.title`, `night.title`은 `explain-sheet` 제목 312px `type.subtitle` 한 줄입니다.
    * 밤 칩 때 낱말 `night.dawn`, `night.tonight`은 칩이 한 줄에 혼자일 때 달 아이콘과 간격, 낱말 뒤 `space.4`, 시각 값 자리 88(가장 넓은 en "23:00 to 01:00" 실측 83.4px)을 뺀 184px입니다(ko 16).
    * 띠 글자는 좁은 밤 다섯 칸(약 128.8px) 기준입니다. 머리 `band.day`, `band.night`은 해, 달 16과 간격 4를 빼고(ko 10), 지금 꼬리표 `band.now`는 좌우 `space.4`를 빼며 `time`까지 셉니다(ko 13). 날 낱말 `band.yesterday`, `band.tomorrow`는 끝 눈금에서 경계 시각 반폭 16, 간격 8, 낱말 뒤 4, 시각 32를 뺀 68.8px입니다(ko 7, ja 5, en 11).
  * D124 ⑤ 날짜 머리 덕일(2026-11-12, #1029 ①, #1034, 결정 V119): `today.date.virtue`는 `hanja-tag` `compact` 알약 하나에 덕 이름 하나입니다. 음력, 일진 줄은 칸 단위로 넘기므로 알약이 혼자 한 줄일 때 본문 320px에서 알약 테두리 몫 30(앞 4, 한자 원 16, 간격 2, 뒤 8)을 뺀 290px, `type.caption.md` 한 줄로 잽니다(ko 28, ja 23, en 52). 원고가 아직 없어(writing #1030) 계산값이 확정값입니다. 둘 다인 날은 알약 둘이고 알약마다 같은 상한입니다.
  * D124 ⑦ 흉한 신살 마무리 한 줄(2026-11-12, #1026, 결정 V120): IA 밖 `ui.shinsal.weighing`(키 `shinsalWeighingNote`)은 풀이 시트 뜻 아래 뉴트럴 상자 안 글자입니다. 시트 안 312px에서 상자 안쪽 12씩, 체크 아이콘 16과 간격 8을 뺀 264px, `type.caption.lg` 두 줄로 잽니다. writing 가안(#1030) 셋은 모두 들어갑니다(사용자가 고른 방향 ② 40자는 두 줄).
    * 본문 `today.lucky-color.second.body`, `today.lucky-time.day.body`, `night.body`는 writing content 키 `daily.color`, `daily.focus_time`과 같은 칸(시트 본문 두 줄)이라 그 행 값을 씁니다. 시트 끝 근거 진입점은 아이콘(`block`, 본문 아래 따로)이라 본문 폭을 줄이지 않습니다.
  * 빈 상태 둘(2026-11-12, #1058, 결정 V123): `ad-free.unavailable.body`(광고 제거 상품 없음 안내, #922)는 `offer-card` 안쪽 20을 뺀 280px, `type.body.ui` 두 줄입니다(ko 50, ja 38, en 86). IA 밖 `ui.explain.term-empty`(뜻도 근거 출처도 없는 용어의 풀이 시트 빈 안내, #957)는 근거 시트 빈 안내 `ui.evidence.personal-empty`와 같은 시트 안 312px 두 줄입니다(ko 58, ja 42, en 98). 둘 다 원고가 아직 없어 계산값이 확정값입니다.
  * 광고 제거권 사용 중 강조와 자동 결제 없음 강조(2026-11-17, #1266, 결정 V135): `ad-free.offer.period`는 가격 아래 확인 첫 줄이 되어 카드 안 280에서 `check` 16과 간격 8을 뺀 256px, `type.body.ui` 한 줄입니다(25 → 21, 원고는 기간만 남기면 들어감, writing #1267). IA 밖 `ui.ad-free.renewal`(자동 결제 없음 둘째 줄)은 같은 256px 두 줄(ko 48, ja 34, en 78), `ui.ad-free.benefit`(이용 중 혜택 한 줄)은 세로선이 카드 안쪽 여백 안이라 280px `type.caption.lg` 두 줄(ko 56, ja 40, en 94)입니다. `ui.purchase.status`는 사용 중만 아이콘이 든 채운 알약이 되어 상태 자리를 80에서 100으로 넓혔습니다. 대기, 만료, 환불(바탕 없는 글자)은 100px 전체로 잽니다(6 → 9). 사용 중 `purchaseStatusActive`는 좌우 8, 아이콘 16과 간격 4를 뺀 64px `type.label.md` 600으로 키별 상한을 따로 둡니다(ko 5, ja 3, en 8, 지금 원고 "사용 중", "利用中", "Active"는 그대로 들어감).
  * D130 오행 관계 문장(2026-11-13, #1154, writing W78, 라운드 R48): `daily.color_relation`, `daily.direction_relation`, `daily.number_relation`은 바탕 오행과 다른 오행을 고른 날 `daily.color` 등과 같은 본문 자리(`today.lucky-color.body` 등)를 바꿔 쓰는 문장이라 칸은 같고 줄 수만 네 줄로 잽니다. 子, 妻, 鬼 색 문장이 두 문장이기 때문입니다. 문장 칸은 자르지 않고 시트가 늘어나므로 컴포넌트 명세는 그대로입니다.
    * 지금 원고를 writing 검사기와 같은 가장 긴 값(숫자는 두 자리)으로 채워 칸에 줄바꿈하면 가장 긴 문장이 ko 3줄(62자), ja 3줄(51자), en 4줄(156자)입니다. 방위와 숫자 관계 문장은 ko, ja 2줄, en 숫자 3줄입니다.
    * ko 92, ja 76은 네 줄 계산값입니다. en은 추정식(줄당 32자, 네 줄 128자)이 실제 줄바꿈(줄당 45자 안팎)보다 훨씬 좁아 지금 원고를 넘기므로, 네 줄 안에 든 가장 긴 en 문장 글자 수 156을 실측 상한으로 씁니다(`lengths.py` `Target.measured`).
  * 숫자와 app 값이 든 줄(2026-11-26, #1362, writing W85, 결정 V138): writing 검사기가 날짜, 시각, 문의 번호를 실제 값으로 채워 재자 이름 자리 추정(띄어쓰기 없는 한글로 칸을 채운 글자 수)을 넘는 슬롯이 셋 나왔습니다. 고정폭 숫자와 라틴 hex는 한글보다 좁아 추정이 맞지 않으므로, 가장 긴 렌더를 실제 글꼴(Pretendard, 숫자는 `tnum`)로 재 실측 상한을 씁니다.
    * `ui.account-merge.saju`: 날짜는 기기 locale 짧은 서식(`yMd`), 시각은 기기 locale 시각입니다(`account-choice` `saju`). 12월 31일, 12시 59분, 윤달로 채운 가장 긴 렌더가 ko 28자 188.7px, ja 22자 160.6px(가장 넓은 것은 時刻不明 21자 174.4px), en 41자 254.4px로 모두 256px 한 줄입니다. ko 23 → 28, ja 18 → 22, en 43 그대로. 긴 서식(`yMMMMd`)은 en "September 30, 2026"이 275.8px로 넘치므로 쓰지 않습니다.
    * `ui.purchase.meta`: 사용 기간 줄 ko "2026. 12. 31.~2026. 12. 31."(27자) 161.8px로 288px 한 줄 안이라 ko 26 → 27입니다. ja 21자, en 24자는 그대로 들어갑니다.
    * `ui.app.trace` `traceIdLabel`: 오류 화면 문의 번호(`error-state` `traceId`)는 토스트 행이 아니라 `type.caption.md` 가운데 정렬이고, 이름 뒤에서만 줄을 바꾸는 두 줄입니다. 가장 좁은 자리(시트 안 312에서 상태 화면 좌우 20을 뺀 272px)에서도 32자리 번호는 가장 넓은 hex(4)로 채워 231.9px라 한 줄에 들어가고, ja 이름 "お問い合わせ番号"는 88.1px입니다. ja는 키별 실측 상한 41(지금 원고 글자 수), ko 38자와 en 42자는 행 상한(48, 78) 안입니다.
  * D154 권장 업데이트와 설정 버전 표기(2026-12-10, AQ3, #1634): 권장 업데이트 대화창은 `dialog` `confirm`이고 제목과 버튼이 따로 슬롯이라, 제목 `today.update-recommend.head`는 "dialog title" 행, 버튼 `cta.update`, `cta.later`는 "dialog 버튼" 행, 본문 `today.update-recommend.body`는 상한 없음입니다. writing W96 값과 같습니다. 설정 맨 아래 버전 표기 `settings.version.label`, `label-staging`은 숫자가 섞인 고정 형식이라 `ui.day-cell.lunar`처럼 상한 없음으로 두고 칸 폭으로 확인합니다. 본문 320px 가운데 `type.caption.md` 한 줄(app AQ3-A2)에서 가장 긴 렌더(버전 99.99.99, 빌드 99999)가 ko "버전 99.99.99 (99999) staging" 160.8px, en 180.6px, ja "バージョン 99.99.99（99999）staging" 204.1px로 모두 한 줄입니다.
  * D157 ⑥ 설정 이 기기 알림 안내(2026-12-10, AQ4, #1668, 결정 V150): 안내는 알림 시트 안 `notice-banner`이고 시트(`bg.sheet`) 위라 바탕이 `fill.soft`입니다. `settings.notify.denied.body`와 `settings.notify.register-failed`는 시트 안 312에서 배너 안쪽 12씩, 아이콘 16과 간격 8을 뺀 264px, `type.caption.lg` 세 줄입니다(ko 78, ja 57, en 132). 시트는 높이가 남고 denied 안내는 원인과 할 일 두 문장이라 세 줄로 잽니다. 설정 열기 `settings.notify.denied.cta`와 다시 시도 `settingsNotifyRegisterFailedCta`는 시트 저장 버튼 자리 글자가 바뀌는 것이라 "primary-button 시트 안" 272px입니다(ko 23, ja 18, en 40, 다시 시도는 키별 상한). writing #1667 원고는 모두 들어갑니다(denied 본문 ko 49, ja 50, en 115자, 등록 실패 ko 29, ja 31, en 68자).
  * `daily.tag_label`은 `lucky-card` `tag` 칩이 지워져(V78) 이름이 놓이는 가장 좁은 자리인 카드 안 `hanja-tag` 이름 칸(246px)으로 다시 잽니다. 확정값(10, 10, 18)은 그대로입니다.
* **키별 상한(#446):** 한 행의 상한과 다른 값을 받는 키는 "키별 상한" 표에 적고, writing은 `key_max_length`로 담습니다. `ui.login.provider`의 ja `loginKakaoLabel`은 카카오 가이드에 일본어 문구가 없어 영문 "Login with Kakao"(16자, #143)를 쓰므로, 전각 기준 ja 상한(15) 대신 en 상한으로 잽니다(실측 106px, 칸 232px). 행의 ja 상한은 그대로라 일본어 라벨은 계속 15자 안입니다.
* **원고와 견준 결과(2026-10-22, writing 라운드 R11 원고, #388·W36):** 확인 창 제목 키에 질문과 설명이 한 문장으로 들어 있어 `loginMethodsUnlinkConfirm`(ko 40·ja 42·en 70자)이 제목 상한(34·28·60)을 넘고, `accountMergeMergeConfirm` ja(29자)가 28을 넘습니다. `accountChoiceCurrent` ja(11자)는 알약 상한 9를 넘습니다. 상한은 레이아웃 값이라 그대로 두고 writing에 줄이기를 요청했습니다.
* 초안보다 줄어든 곳: `daily.guide`(질문 카드 안쪽 여백), `calendar.solar_term`(날짜 칸 44px).
* `calendar.solar_term` en 6자: 영어 절기 이름("Start of Spring")은 날짜 칸에 들어가지 않습니다. writing이 6자 이하 줄임 표기를 정했습니다(`S.Cold`, `Sp.Eq` 등). 같은 칸 스타일(Pretendard Bold 10.5px)로 재면 가장 넓은 `Summer`가 40.1px라 44px 칸에 들어갑니다.

## 상한 없음

"상한을 두지 않는 슬롯" 표의 슬롯은 레이아웃이 길이를 막지 않으므로 design이 상한을 정하지 않습니다(스크린리더 전용, 스크롤 본문, 확인 창 본문, app 밖 화면). 슬롯 명세에는 상한 값 `unbounded`로 적혀 있습니다(W26, #191). 편집상의 길이 규칙이 필요하면 writing이 정합니다.

#131이 묻지 않은 문장형 ui 슬롯(질문 제목 `*.question.head`, 설명 `*.why.body`, 잠금 안내 `evidence-sheet.lock.*` 등)은 아직 계산하지 않았습니다. 이름형 중에서는 다음 둘을 계산하지 않았습니다(`diary-edit.draft.status`는 5.0.0에서 잼). 필요하면 writing이 다시 요청합니다.

* `ad-free.offer.price`, `ad-free.status.remaining`: 가격·날짜 매개변수의 길이가 통화·로캘마다 달라 이름 자리 계산이 맞지 않습니다.

## 값의 성격

* **이름 자리(칩·배지·segmented·날짜 칸·설정 이름·버튼·입력칸 안내·제목 등)**: 띄어쓰기 없는 한글로 칸을 채운 가장 넓은 경우입니다. 한 줄 칸은 상한 안이면 늘 한 줄에 들어갑니다. 두 줄 이름 칸(확인 창 제목, 동의 항목)은 한 줄 값 × 2라서, 띄어쓰기가 있는 문구는 어절 단위로 감기며 세 줄이 될 수 있습니다. 두 칸 모두 높이가 늘어나므로 잘리지는 않습니다.
* **문장 자리(2줄: 총운·가이드 질문·행운 설명)**: 실제 원고로 잰 **경험값**입니다. 어절 단위 줄바꿈은 문장마다 줄 끝 빈 자리가 달라서, 어절이 길게 몰린 문장은 상한 안이어도 한 줄을 더 쓸 수 있습니다. 문장 칸은 글을 자르지 않고 줄이 늘어나므로 깨지지는 않습니다. 줄 수를 꼭 지켜야 하는 문장은 화면에서 확인합니다.
* **en**: 평균 글자 폭과 평균 단어 길이로 잰 추정값입니다. 영어 원고가 생기면 ko처럼 원고로 다시 잽니다.
* 공유 이미지(`share-image`, 1080px 캔버스)는 명세에 안쪽 여백이 없어 계산하지 않았습니다. `feed`는 문장 2줄이므로, 캔버스가 화면 비율대로 커진다면 총운 32자가 그대로 들어갑니다.

## 계산 방법

* 기준 화면 폭 360px − 화면 좌우 여백 `space.20` × 2 = 본문 폭 320px. 칸 폭은 컴포넌트 명세의 안쪽 여백을 뺀 값입니다. 오늘 화면 문장은 상자 없이 본문 폭에 놓입니다(채택 시안 `design-v2-today`).
* 줄 수: 큰 문장(card) 2줄, 행운 설명 상자·toast·안내 띠·일기 안내·이유 줄·확인 창 제목·동의 항목 2줄, 이름·칩·배지·segmented·날짜 칸·버튼 1줄, 스크롤 본문은 제한 없음.
* ko 문장 자리: writing 라운드 R1~R8 원고 문장(중복을 뺀 49개)을 어절 단위(keep-all)로 칸에 채우고, 꽉 찬 줄 글자 수의 하위 10%를 한 줄로 봅니다. 표본이 작아 원고가 바뀌면 한두 글자 움직일 수 있어, R9 뒤 라운드는 측정에 넣지 않습니다(`lengths.py` `MEASURED_LAST_ROUND`, #252). 확정값은 라운드가 늘어도 움직이지 않습니다.
* ko 이름 자리: 띄어쓰기 없는 한글로 한 줄을 채운 글자 수입니다. 같은 줄의 값 자리(설정 줄 오른쪽 단계 이름)는 그 슬롯의 확정 글자 수만큼 뺍니다. 문장 끝에 붙는 링크(이유 줄)는 언어별 링크 원고 폭을 마지막 줄에서 한 번만 뺍니다.
* ja: 글자 단위 줄바꿈 + 금칙 처리, 줄마다 한 글자 여유, 자간 0. 문장 글꼴은 Zen Maru Gothic 폭, UI 글꼴은 전각 1em(실제 Pretendard 가나보다 넓게 잡은 보수값)입니다.
* en: 라틴 소문자 폭의 영어 글자 빈도 가중 평균, 줄마다 평균 단어(4.7자 + 띄어쓰기)의 절반을 줄바꿈 손실로 뺍니다.

## 용어 토큰 칩

토큰 하나에 좌우 3px씩 6px가 늘어납니다. writing 규칙상 토큰은 한 화면 2개까지(`limit.L6`), 한 문장에 모으므로(`limit.L7`) 한 문장에서 최대 12px입니다. card 글자 한 자(15.5px)보다 작지만, 줄 끝이 빠듯한 문장에서는 마지막 어절 하나를 다음 줄로 밀 수 있습니다. 그 영향은 위 "문장 자리는 경험값"이 이미 안고 있는 줄 끝 변동과 같은 크기라서 **토큰이 든 문장의 상한을 따로 두지 않습니다.** 토큰이 든 문장이 줄 수를 자주 넘기면 그때 토큰 문장 상한을 한 글자 낮춥니다.

## 다시 계산하기

측정 글꼴(고운돋움, Zen Maru Gothic, Pretendard 1.3.9 네 굵기, 모두 SIL OFL 1.1)은 저장소에 넣지 않습니다. 받는 주소(commit·버전 고정)와 sha256은 [`tools/fonts.py`](tools/fonts.py)가 기준이고, 저장소 루트에서 받은 뒤 다시 잽니다.

```
python3 docs/identity/design/tools/fonts.py --font-dir .suberpowers/fonts
uv run --with fonttools==4.54.1 python docs/identity/design/tools/lengths.py --font-dir .suberpowers/fonts
```

글꼴이 없으면 로컬에서는 표 비교 테스트가 skip됩니다. CI는 글꼴을 받아 쓰고(`DESIGN_FONTS_REQUIRED=1`), 글꼴이 없거나 checksum이 다르면 skip하지 않고 실패합니다(#362).
