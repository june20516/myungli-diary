// 생성 코드: npm run gen:messages. 손으로 고치지 않습니다.

/** 화면 문구. 매개변수가 있으면 함수입니다. */
export interface Messages {
  /** account-delete.bar.title: app-bar 제목(화면 이름 "계정 삭제") */
  readonly accountDeleteBarTitle: string;
  /** account-delete.cta.delete: 계정 삭제 버튼 */
  readonly accountDeleteCtaDelete: string;
  /** account-delete.data.body: 지워지는 데이터 안내(바로 지워지고 되돌릴 수 없음, 법이나 부정 이용 방지를 위해 필요한 정보만 정해진 기간 따로 보관한다는 한 줄, D88 ③④) */
  readonly accountDeleteDataBody: string;
  /** account-delete.delete.confirm: 최종 확인 */
  readonly accountDeleteDeleteConfirm: string;
  /** account-delete.delete.confirm: 최종 확인 */
  readonly accountDeleteDeleteConfirmDelete: string;
  /** account-delete.delete.confirm: 최종 확인 */
  readonly accountDeleteDeleteConfirmCancel: string;
  /** account-delete.title.head: 계정 삭제 제목 */
  readonly accountDeleteTitleHead: string;
  /** account-merge.auth.body: 합칠 계정에 연결된 인증 수단으로 로그인하라는 안내 */
  readonly accountMergeAuthBody: string;
  /** account-merge.bar.title: app-bar 제목(화면 이름 "계정 합치기") */
  readonly accountMergeBarTitle: string;
  /** account-merge.choice.label: 프로필(사주 정보·호칭·설정)을 어느 계정 것으로 둘지 고르라는 안내. 남는 계정은 언제나 지금 계정 */
  readonly accountMergeChoiceLabel: string;
  /** account-merge.cta.merge: 합치기 버튼 */
  readonly accountMergeCtaMerge: string;
  /** account-merge.merge.confirm: 최종 확인(되돌릴 수 없음) */
  readonly accountMergeMergeConfirm: string;
  /** account-merge.merge.confirm: 최종 확인(되돌릴 수 없음) */
  readonly accountMergeMergeConfirmMerge: string;
  /** account-merge.merge.confirm: 최종 확인(되돌릴 수 없음) */
  readonly accountMergeMergeConfirmCancel: string;
  /** account-merge.not-other.body: 인증한 수단이 이 계정 것이면 합칠 계정의 인증 수단으로 다시 로그인하라는 안내, 어느 계정에도 연결돼 있지 않으면 합칠 계정이 없다는 안내(D85 ④) */
  readonly accountMergeNotOtherBodySelf: string;
  /** account-merge.not-other.body: 인증한 수단이 이 계정 것이면 합칠 계정의 인증 수단으로 다시 로그인하라는 안내, 어느 계정에도 연결돼 있지 않으면 합칠 계정이 없다는 안내(D85 ④) */
  readonly accountMergeNotOtherBodyNone: string;
  /** account-merge.overlap.notice: 같은 날 일기가 겹쳐도 지우지 않고 모두 옮긴다는 안내(겹치는 날이 있을 때) */
  readonly accountMergeOverlapNotice: string;
  /** account-merge.title.body: 합치면 무엇이 옮겨지고 무엇이 지워지는지 설명(합칠 계정의 기록과 구매는 이 계정으로, 프로필은 고른 쪽, 합칠 계정과 그 인증 수단은 지워짐, 용어는 D85 ①). 옮길 기록이 0건이어도 보임. 가져올 기록은 일기 편수·일정 개수(0이어도)와 광고 제거 남은 기간(남았을 때만)으로 보임 */
  readonly accountMergeTitleBody: string;
  /** account-merge.title.head: 다른 계정의 기록을 이 계정으로 가져와 합친다는 제목 */
  readonly accountMergeTitleHead: string;
  /** ad-free.bar.title: app-bar 제목(화면 이름 "광고 제거") */
  readonly adFreeBarTitle: string;
  /** ad-free.buy.cta: 광고 제거권 구매를 시작하는 주 버튼(출구 system-purchase, #548) */
  readonly adFreeBuyCta: string;
  /** ad-free.history.cta: 구매 내역으로 가는 버튼(D88 ②) */
  readonly adFreeHistoryCta: string;
  /** ad-free.legal.notice: 이용약관·개인정보처리방침 링크 안내 */
  readonly adFreeLegalNotice: string;
  /** ad-free.offer.head: 광고 제거권이 주는 것 한 줄(배너 제거, 근거·해석 열림, D60) */
  readonly adFreeOfferHead: string;
  /** ad-free.offer.period: 기간(1개월)과 자동 갱신 아님 고지. 가격 아래 작은 글씨이고 구매 버튼보다 위(D53, design offer-card) */
  readonly adFreeOfferPeriod: string;
  /** ad-free.offer.price: 가격(고정폭 숫자, D53). 기간과 자동 갱신 아님 고지는 offer.period */
  readonly adFreeOfferPrice: (values: { price: string }) => string;
  /** ad-free.status.remaining: 광고 제거 남은 기간 또는 만료일 */
  readonly adFreeStatusRemaining: (values: { date: string }) => string;
  /** ad-free.unavailable.body: 상품 목록이 비어 있을 때(empty 상태) 제안 카드 자리의 안내: 지금은 광고 제거권을 살 수 없다는 사실. 오류처럼 들리지 않게(모양 design, 문구 writing) */
  readonly adFreeUnavailableBody: string;
  /** birthplace.bar.title: app-bar 제목(화면 이름 "출생지") */
  readonly birthplaceBarTitle: string;
  /** birthplace.empty.body: 결과가 없을 때 안내 */
  readonly birthplaceEmptyBody: string;
  /** birthplace.question.head: 출생지를 묻는 질문 */
  readonly birthplaceQuestionHead: string;
  /** birthplace.search.hint: 검색칸 예시 */
  readonly birthplaceSearchHint: string;
  /** birthplace.standard.link: 계산 기준 화면으로 가는 링크 이름 */
  readonly birthplaceStandardLink: string;
  /** birthplace.standard.note: 명리일기가 한국에서 표준으로 쓰는 기준으로 계산한다는 소개. 한국에서 보편적으로 쓰는 해석이고 여러 유파 가운데 하나로서 근거가 있다고 설명합니다. 다른 유파와 우열을 말하지 않습니다(D71) */
  readonly birthplaceStandardNote: string;
  /** birthplace.why.body: 출생지가 필요한 이유 */
  readonly birthplaceWhyBody: string;
  /** calc-basis.bar.title: app-bar 제목(화면 이름 "계산 기준") */
  readonly calcBasisBarTitle: string;
  /** calc-basis.convention.body: 한국에서 보편적으로 쓰는 해석 기준을 쓴다는 안내. 여러 유파 가운데 하나로서의 근거를 밝히고 우열은 말하지 않습니다(D28·D71) */
  readonly calcBasisConventionBody: string;
  /** calc-basis.daeun.body: 대운수는 개월을 버려 센다는 안내(core C5, D86 ⑦). 다른 앱과의 차이는 말하지 않음 */
  readonly calcBasisDaeunBody: string;
  /** calc-basis.longitude.body: 출생 시간대의 기준 경도로 출생 시각을 보정한다는 안내. 기준 경도와 보정 분은 출생 시간대·도시에서 받습니다(한국 127.5° −30분, 일본 135° 보정 없음. D42·D71), 진태양시 미적용 */
  readonly calcBasisLongitudeBodySubtract: (values: {
    longitude: string;
    minutes: number;
  }) => string;
  /** calc-basis.longitude.body: 출생 시간대의 기준 경도로 출생 시각을 보정한다는 안내. 기준 경도와 보정 분은 출생 시간대·도시에서 받습니다(한국 127.5° −30분, 일본 135° 보정 없음. D42·D71), 진태양시 미적용 */
  readonly calcBasisLongitudeBodyAdd: (values: { longitude: string; minutes: number }) => string;
  /** calc-basis.longitude.body: 출생 시간대의 기준 경도로 출생 시각을 보정한다는 안내. 기준 경도와 보정 분은 출생 시간대·도시에서 받습니다(한국 127.5° −30분, 일본 135° 보정 없음. D42·D71), 진태양시 미적용 */
  readonly calcBasisLongitudeBodyNone: (values: { longitude: string }) => string;
  /** calc-basis.longitude.body: 출생 시간대의 기준 경도로 출생 시각을 보정한다는 안내. 기준 경도와 보정 분은 출생 시간대·도시에서 받습니다(한국 127.5° −30분, 일본 135° 보정 없음. D42·D71), 진태양시 미적용 */
  readonly calcBasisLongitudeBodyDstSubtract: (values: {
    longitude: string;
    minutes: number;
    dstMinutes: number;
  }) => string;
  /** calc-basis.longitude.body: 출생 시간대의 기준 경도로 출생 시각을 보정한다는 안내. 기준 경도와 보정 분은 출생 시간대·도시에서 받습니다(한국 127.5° −30분, 일본 135° 보정 없음. D42·D71), 진태양시 미적용 */
  readonly calcBasisLongitudeBodyDstAdd: (values: {
    longitude: string;
    minutes: number;
    dstMinutes: number;
  }) => string;
  /** calc-basis.longitude.body: 출생 시간대의 기준 경도로 출생 시각을 보정한다는 안내. 기준 경도와 보정 분은 출생 시간대·도시에서 받습니다(한국 127.5° −30분, 일본 135° 보정 없음. D42·D71), 진태양시 미적용 */
  readonly calcBasisLongitudeBodyDstNone: (values: {
    longitude: string;
    dstMinutes: number;
  }) => string;
  /** calc-basis.longitude.body: 출생 시간대의 기준 경도로 출생 시각을 보정한다는 안내. 기준 경도와 보정 분은 출생 시간대·도시에서 받습니다(한국 127.5° −30분, 일본 135° 보정 없음. D42·D71), 진태양시 미적용 */
  readonly calcBasisLongitudeBodyEast: (values: { degrees: string }) => string;
  /** calc-basis.longitude.body: 출생 시간대의 기준 경도로 출생 시각을 보정한다는 안내. 기준 경도와 보정 분은 출생 시간대·도시에서 받습니다(한국 127.5° −30분, 일본 135° 보정 없음. D42·D71), 진태양시 미적용 */
  readonly calcBasisLongitudeBodyWest: (values: { degrees: string }) => string;
  /** calc-basis.lunar.body: KASI 기준 한국 음력 안내 */
  readonly calcBasisLunarBody: string;
  /** calc-basis.schools.body: 다른 유파·나라 관례와 다른 점: 지장간을 모두 표시, 자시 통합(D6). 다르게 나올 수 있는 이유로 설명합니다(D71) */
  readonly calcBasisSchoolsBody: string;
  /** calendar.bar.title: app-bar 제목(화면 이름 "달력") */
  readonly calendarBarTitle: string;
  /** calendar.legend.body: 범례 견본 셋의 이름: 아주 잘 풀리는 날(합한 점 3 이상), 잘 풀리는 날(2), 조심할 날. 무난한 날은 무색이라 범례 견본이 없음(DS1 관문 Q2 ①). 그날 시트 길흉판정 막대의 세 이름도 이 키 */
  readonly calendarLegendBodyGood: string;
  /** calendar.legend.body: 범례 견본 셋의 이름: 아주 잘 풀리는 날(합한 점 3 이상), 잘 풀리는 날(2), 조심할 날. 무난한 날은 무색이라 범례 견본이 없음(DS1 관문 Q2 ①). 그날 시트 길흉판정 막대의 세 이름도 이 키 */
  readonly calendarLegendBodyCaution: string;
  /** calendar.legend.body: 범례 견본 셋의 이름: 아주 잘 풀리는 날(합한 점 3 이상), 잘 풀리는 날(2), 조심할 날. 무난한 날은 무색이라 범례 견본이 없음(DS1 관문 Q2 ①). 그날 시트 길흉판정 막대의 세 이름도 이 키 */
  readonly calendarLegendBodyVeryGood: string;
  /** calendar.legend.body: 범례 견본 셋의 이름: 아주 잘 풀리는 날(합한 점 3 이상), 잘 풀리는 날(2), 조심할 날. 무난한 날은 무색이라 범례 견본이 없음(DS1 관문 Q2 ①). 그날 시트 길흉판정 막대의 세 이름도 이 키 */
  readonly calendarLegendBodyNeutral: string;
  /** calendar.legend.rule-link: 범례 끝 입구 "길흉은 어떻게 정해지나요". 누르면 색 규칙 시트(DS1 관문 Q2 ②) */
  readonly calendarLegendRuleLink: string;
  /** color-rule-sheet.rule.body: 설명 문장(사용자 문구 바탕, writing 확정): 그 날에 들어오는 기운을 합산해서 정해요. 예를 들어 용신의 날이라도 부딪히는 기운이 있으면 무난한 날이 될 수 있어요 */
  readonly colorRuleSheetRuleBody: string;
  /** color-rule-sheet.sheet.title: 시트 제목(문구 writing) */
  readonly colorRuleSheetSheetTitle: string;
  /** consent.bar.title: app-bar 제목(화면 이름 "약관 동의") */
  readonly consentBarTitle: string;
  /** consent.cta.agree: 동의하고 계속 버튼 */
  readonly consentCtaAgree: string;
  /** consent.required.label: 필수 동의 항목 이름 */
  readonly consentRequiredLabelTerms: string;
  /** consent.required.label: 필수 동의 항목 이름 */
  readonly consentRequiredLabelPrivacy: string;
  /** consent.required.label: 필수 동의 항목 이름 */
  readonly consentRequiredLabelAge: string;
  /** consent.title.head: 동의 화면 제목 */
  readonly consentTitleHead: string;
  /** contact.address.note: 메일로 직접 보낼 수 있는 주소 안내(보내기를 못 쓸 때, E14) */
  readonly contactAddressNote: (values: { email: string }) => string;
  /** contact.attached.notice: 함께 보내는 정보 고지(계정 id, 앱 버전, 기기 정보, 사용자가 고칠 수 없고 문의 처리에만 씀) */
  readonly contactAttachedNotice: string;
  /** contact.bar.title: app-bar 제목(화면 이름 "문의하기") */
  readonly contactBarTitle: string;
  /** contact.email.field: 답장 받을 메일 주소 입력 칸 이름과 안내(필수) */
  readonly contactEmailFieldLabel: string;
  /** contact.email.field: 답장 받을 메일 주소 입력 칸 이름과 안내(필수) */
  readonly contactEmailFieldHint: string;
  /** contact.intro.body: 무엇을 쓰면 되는지와 답은 메일로 온다는 안내 */
  readonly contactIntroBody: string;
  /** contact.message.field: 문의 내용 입력 칸 이름과 안내 */
  readonly contactMessageFieldLabel: string;
  /** contact.message.field: 문의 내용 입력 칸 이름과 안내 */
  readonly contactMessageFieldHint: string;
  /** contact.send.cta: 보내기 버튼 */
  readonly contactSendCta: string;
  /** contact.sent.toast: 보낸 뒤 결과 */
  readonly contactSentToast: string;
  /** day-sheet.date.lunar: 머리의 음력 날짜 틀(매개변수 lunarDate, 예: 음력 10월 1일) */
  readonly daySheetDateLunar: (values: { month: number; day: number }) => string;
  /** day-sheet.date.lunar: 머리의 음력 날짜 틀(매개변수 lunarDate, 예: 음력 10월 1일) */
  readonly daySheetDateLunarLeap: (values: { month: number; day: number }) => string;
  /** day-sheet.date.solar: 머리의 날짜와 요일 틀(매개변수 date, 예: 11월 9일 월요일) */
  readonly daySheetDateSolar: (values: { date: string }) => string;
  /** day-sheet.diary.open: 그날 일기 섹션 제목. 쓴 일기가 없어도 보이고, 0편이면 제목 아래 쓰기 버튼만(DS1 관문 Q5 ①). 쓴 일기는 아래에 diary-row로 작성 순 */
  readonly daySheetDiaryOpen: string;
  /** day-sheet.diary.write-cta: 일기 쓰기 버튼 "<날짜> 일기 쓰기" 틀(매개변수 date, 예: 11월 9일 일기 쓰기). 지난 날과 오늘. 이미 쓴 날이면 한 편 더 쓰기, 10편을 채웠으면 누를 수 없고 더 쓸 수 없다는 문구(D83 ②) */
  readonly daySheetDiaryWriteCta: (values: { date: string }) => string;
  /** day-sheet.diary.write-cta: 일기 쓰기 버튼 "<날짜> 일기 쓰기" 틀(매개변수 date, 예: 11월 9일 일기 쓰기). 지난 날과 오늘. 이미 쓴 날이면 한 편 더 쓰기, 10편을 채웠으면 누를 수 없고 더 쓸 수 없다는 문구(D83 ②) */
  readonly daySheetDiaryWriteCtaWritten: (values: { date: string }) => string;
  /** day-sheet.diary.write-cta: 일기 쓰기 버튼 "<날짜> 일기 쓰기" 틀(매개변수 date, 예: 11월 9일 일기 쓰기). 지난 날과 오늘. 이미 쓴 날이면 한 편 더 쓰기, 10편을 채웠으면 누를 수 없고 더 쓸 수 없다는 문구(D83 ②) */
  readonly daySheetDiaryWriteCtaFull: string;
  /** day-sheet.event.add: 일정 추가 버튼 */
  readonly daySheetEventAdd: string;
  /** day-sheet.event.all-day: 일정 줄 시각 칸 안의 하루 종일 꼬리표. 칸 안에 들어가는 짧은 낱말(V107) */
  readonly daySheetEventAllDay: string;
  /** day-sheet.event.empty: 일정이 없을 때 안내 */
  readonly daySheetEventEmpty: string;
  /** day-sheet.verdict.collapse: 내역을 펼쳤을 때 같은 자리의 접기 안내(V108) */
  readonly daySheetVerdictCollapse: string;
  /** day-sheet.verdict.expand: 길흉판정 카드가 접혔을 때 맨 아래 안내 줄(매개변수 없음, 사용자 결정 "내역 보기", writing R36). 카드 전체를 누르면 내역이 펼쳐짐(V108) */
  readonly daySheetVerdictExpand: string;
  /** day-sheet.verdict.item: 내역 한 줄 틀: 한자 아이콘 태그, 짧은 뜻, 점과 더함 또는 뺌(예: 用 용신의 날, 점 둘, 더함). 숫자 대신 점, 한 줄 요약 문장 없음 */
  readonly daySheetVerdictItemPlus: (values: { count: number }) => string;
  /** day-sheet.verdict.item: 내역 한 줄 틀: 한자 아이콘 태그, 짧은 뜻, 점과 더함 또는 뺌(예: 用 용신의 날, 점 둘, 더함). 숫자 대신 점, 한 줄 요약 문장 없음 */
  readonly daySheetVerdictItemMinus: (values: { count: number }) => string;
  /** day-sheet.verdict.title: 섹션 제목 "길흉판정"(확정). 아래에 조심할 날, 무난한 날, 잘 풀리는 날 위의 위치 막대와 내역. 아래 막대의 세 이름(조심할 날, 무난한 날, 잘 풀리는 날)은 `calendar.legend.body`와 같은 키(DS1 관문 Q3) */
  readonly daySheetVerdictTitle: string;
  /** diary-edit.bar.title: app-bar 제목(화면 이름 "일기 쓰기") */
  readonly diaryEditBarTitle: string;
  /** diary-edit.body.placeholder: 본문 입력칸 안내 */
  readonly diaryEditBodyPlaceholder: string;
  /** diary-edit.date.day: 큰 날짜 블록의 일 숫자 틀(매개변수 date) */
  readonly diaryEditDateDay: (values: { date: string }) => string;
  /** diary-edit.date.iljin: 큰 날짜 블록의 일진 틀(매개변수 pillar), 일 숫자 아래 */
  readonly diaryEditDateIljin: (values: { pillar: string }) => string;
  /** diary-edit.date.month: 큰 날짜 블록의 월과 요일 틀(매개변수 date), 일 숫자 옆 */
  readonly diaryEditDateMonth: (values: { date: string }) => string;
  /** diary-edit.draft.status: 임시 저장 상태. 상단 바 가운데에 작게, 쓰는 중에만(키보드 위는 비움) */
  readonly diaryEditDraftStatusLocal: string;
  /** diary-edit.draft.status: 임시 저장 상태. 상단 바 가운데에 작게, 쓰는 중에만(키보드 위는 비움) */
  readonly diaryEditDraftStatusSaving: string;
  /** diary-edit.draft.status: 임시 저장 상태. 상단 바 가운데에 작게, 쓰는 중에만(키보드 위는 비움) */
  readonly diaryEditDraftStatusSaved: string;
  /** diary-edit.guide.attach: 질문을 뗀 뒤 그 자리에 남는 권유 글자 줄. 누르면 그날 기본 질문이 다시 붙음. 스크린리더 hint는 질문 추가(D116, V102) */
  readonly diaryEditGuideAttach: string;
  /** diary-edit.guide.attach: 질문을 뗀 뒤 그 자리에 남는 권유 글자 줄. 누르면 그날 기본 질문이 다시 붙음. 스크린리더 hint는 질문 추가(D116, V102) */
  readonly diaryEditGuideAttachHint: string;
  /** diary-edit.guide.remove: 질문 떼기 버튼(스크린리더 이름). 떼면 이 편에는 질문이 붙지 않음(D116) */
  readonly diaryEditGuideRemove: string;
  /** diary-edit.length.count: 글자 수 틀(매개변수 count). 임시 저장 상태와 함께 상단 바 가운데에 작게, 쓰는 중에만 */
  readonly diaryEditLengthCount: (values: { count: number }) => string;
  /** diary-edit.offline.notice: 연결되면 저장한다는 안내 */
  readonly diaryEditOfflineNotice: string;
  /** diary-edit.saved.tags: 저장 뒤 붙은 태그 알림 */
  readonly diaryEditSavedTags: string;
  /** diary-list.bar.title: app-bar 제목(화면 이름 "일기 목록") */
  readonly diaryListBarTitle: string;
  /** diary-list.empty.body: 쓴 일기가 없을 때 안내. 아래에 같은 일기 쓰기 버튼을 가운데 둠 */
  readonly diaryListEmptyBody: string;
  /** diary-list.pick-date.cta: 일기 쓰기 버튼(가안 "일기 쓰기", 문구 writing). 쓰기 입구는 이것 하나이고 목록이 있으면 아래 고정, 빈 상태에서는 안내 아래 가운데. 누르면 날짜 고르기 시트(기본값 오늘) */
  readonly diaryListPickDateCta: string;
  /** diary-view.bar.title: app-bar 제목. 일기 날짜를 넣는 틀입니다(매개변수 date) */
  readonly diaryViewBarTitle: (values: { date: string }) => string;
  /** diary-view.delete.confirm: 일기 삭제 확인 */
  readonly diaryViewDeleteConfirm: string;
  /** diary-view.delete.confirm: 일기 삭제 확인 */
  readonly diaryViewDeleteConfirmDelete: string;
  /** diary-view.delete.confirm: 일기 삭제 확인 */
  readonly diaryViewDeleteConfirmCancel: string;
  /** event-edit.bar.title: app-bar 제목(화면 이름 "일정 편집") */
  readonly eventEditBarTitle: string;
  /** event-edit.delete.confirm: 일정 삭제 확인 */
  readonly eventEditDeleteConfirm: string;
  /** event-edit.delete.confirm: 일정 삭제 확인 */
  readonly eventEditDeleteConfirmDelete: string;
  /** event-edit.delete.confirm: 일정 삭제 확인 */
  readonly eventEditDeleteConfirmCancel: string;
  /** event-edit.memo.hint: 메모 입력칸 예시 */
  readonly eventEditMemoHint: string;
  /** event-edit.title.hint: 제목 입력칸 예시 */
  readonly eventEditTitleHint: string;
  /** evidence-sheet.a11y.checking: 접근성 문구: 잠금 해제를 확인하는 동안의 버튼 상태 "확인 중" */
  readonly evidenceSheetA11yChecking: string;
  /** evidence-sheet.a11y.locked: 접근성 문구: 잠긴 구역을 읽을 때 "잠김" */
  readonly evidenceSheetA11yLocked: string;
  /** evidence-sheet.a11y.unlocked: 접근성 문구: 근거와 해석이 열렸을 때 한 번 알림 */
  readonly evidenceSheetA11yUnlocked: string;
  /** evidence-sheet.lock.cta: 광고 보고 열기 버튼 */
  readonly evidenceSheetLockCta: string;
  /** evidence-sheet.lock.head: 근거와 해석이 잠겨 있다는 안내 */
  readonly evidenceSheetLockHead: string;
  /** evidence-sheet.lock.pass: 광고 제거권으로도 열린다는 안내와 링크 */
  readonly evidenceSheetLockPass: string;
  /** evidence-sheet.lock.pass: 광고 제거권으로도 열린다는 안내와 링크 */
  readonly evidenceSheetLockPassLink: string;
  /** evidence-sheet.lock.reward: 보상 고지: 광고 한 편을 끝까지 보면 그때부터 2시간 동안 근거와 해석이 모두 열림(광고 전 매번, D132) */
  readonly evidenceSheetLockReward: string;
  /** evidence-sheet.lock.unavailable: 지금 볼 수 있는 광고가 없다는 안내(버튼 꺼짐) */
  readonly evidenceSheetLockUnavailable: string;
  /** evidence-sheet.section.basis: 구역 제목: 판정 근거. 잠겼을 때도 또렷하게 보임 */
  readonly evidenceSheetSectionBasis: string;
  /** evidence-sheet.section.personal: 구역 제목: 내 사주에서는. 잠겼을 때도 또렷하게 보임 */
  readonly evidenceSheetSectionPersonal: string;
  /** evidence-sheet.section.source: 구역 제목: 원전. 잠겼을 때도 또렷하게 보임 */
  readonly evidenceSheetSectionSource: string;
  /** evidence-sheet.unlock.failed: 광고를 끝까지 봤는데 server 확인(SSV)이 오지 않을 때의 toast */
  readonly evidenceSheetUnlockFailed: string;
  /** evidence-sheet.unlock.until: 열려 있는 동안 시트 제목 옆 꼬리표. 언제까지 열려 있는지 알림. 열린 이유별 두 문구: 광고 한 편이면 끝 시각(광고를 본 때부터 2시간, 매개변수 `time`, D132), 광고 제거권이면 기간 끝 날짜(매개변수 `date`)(D118 ①) */
  readonly evidenceSheetUnlockUntilTime: (values: { time: string }) => string;
  /** evidence-sheet.unlock.until: 열려 있는 동안 시트 제목 옆 꼬리표. 언제까지 열려 있는지 알림. 열린 이유별 두 문구: 광고 한 편이면 끝 시각(광고를 본 때부터 2시간, 매개변수 `time`, D132), 광고 제거권이면 기간 끝 날짜(매개변수 `date`)(D118 ①) */
  readonly evidenceSheetUnlockUntilDate: (values: { date: string }) => string;
  /** explain-sheet.tag.diary-link: 대표 태그 뜻 시트에만 두는 꺾쇠 링크: 그 태그가 붙은 내 일기 보기(매개변수 tag). 누르면 tag-diary, 일기가 없으면 tag-diary 빈 상태(V73, V81, 문구 writing) */
  readonly explainSheetTagDiaryLink: (values: { tag: string }) => string;
  /** force-update.cta.store: 스토어로 가는 버튼 */
  readonly forceUpdateCtaStore: string;
  /** force-update.notice.body: 업데이트해야 하는 이유 */
  readonly forceUpdateNoticeBody: string;
  /** force-update.notice.body: 업데이트해야 하는 이유 */
  readonly forceUpdateNoticeBodyConsent: string;
  /** force-update.notice.head: 업데이트가 필요하다는 제목 */
  readonly forceUpdateNoticeHead: string;
  /** legal.bar.title: app-bar 제목(화면 이름 "약관·정책") */
  readonly legalBarTitle: string;
  /** login-methods.bar.title: app-bar 제목(화면 이름 "로그인 수단") */
  readonly loginMethodsBarTitle: string;
  /** login-methods.error.body: 연결·떼기를 끝내지 못했을 때의 안내(인증 창을 닫음 포함) */
  readonly loginMethodsErrorBodyLink: string;
  /** login-methods.error.body: 연결·떼기를 끝내지 못했을 때의 안내(인증 창을 닫음 포함) */
  readonly loginMethodsErrorBodyUnlink: string;
  /** login-methods.in-use.body: 붙이려는 인증 수단이 다른 계정에 연결돼 있어 연결할 수 없다는 안내와, 그 계정에서 먼저 연결을 끊으라는 안내. 합치기 길은 같은 화면의 `merge.cta`가 맡음(D85 ③) */
  readonly loginMethodsInUseBody: string;
  /** login-methods.intro.body: 연결한 수단 어느 것으로 로그인해도 같은 계정이라는 설명 */
  readonly loginMethodsIntroBody: string;
  /** login-methods.last.notice: 마지막 남은 수단은 뗄 수 없다는 안내 */
  readonly loginMethodsLastNotice: string;
  /** login-methods.merge.cta: 계정 합치기로 가는 버튼 */
  readonly loginMethodsMergeCta: string;
  /** login-methods.unlink.confirm: 떼기 확인 */
  readonly loginMethodsUnlinkConfirm: (values: { provider: string }) => string;
  /** login-methods.unlink.confirm: 떼기 확인 */
  readonly loginMethodsUnlinkConfirmBody: string;
  /** login-methods.unlink.confirm: 떼기 확인 */
  readonly loginMethodsUnlinkConfirmUnlink: string;
  /** login-methods.unlink.confirm: 떼기 확인 */
  readonly loginMethodsUnlinkConfirmCancel: string;
  /** login.bar.title: app-bar 제목(화면 이름 "로그인") */
  readonly loginBarTitle: string;
  /** login.discard.notice: 사주가 저장된 계정이면 미리보기 입력을 쓰지 않는다는 안내 */
  readonly loginDiscardNotice: string;
  /** login.save.note: 첫 풀이(preview)를 거쳐 온 경우에만 보이는 덧붙임 문구: 지금 본 풀이를 계속 저장하려면 로그인한다는 안내. 거치지 않고 오면(이미 계정이 있어요 등) 보이지 않음(D111, 검수 F-029) */
  readonly loginSaveNote: string;
  /** login.title.body: 로그인 설명. 첫 화면 맞이 문구로 경로와 상관없이 같음(D111, 검수 F-029, writing W56) */
  readonly loginTitleBody: string;
  /** login.title.head: 로그인 제목. 첫 화면 맞이 문구(경로와 상관없이 같음, D111) */
  readonly loginTitleHead: string;
  /** my-saju.bar.title: app-bar 제목(화면 이름 "나의 사주") */
  readonly mySajuBarTitle: string;
  /** my-saju.chart.link: 사주 원국 섹션의 "사주 표" 이동(오른쪽 꺾쇠). 누르면 사주 표 */
  readonly mySajuChartLink: string;
  /** my-saju.chart.title: 섹션 제목 "사주 원국"(사용자가 정한 문구). 아래에 네 기둥(천간, 지지, 위아래 십성, 일간 표시)과 오행 분포 */
  readonly mySajuChartTitle: string;
  /** my-saju.flow.link: 올해와 지금 섹션의 "대운 전체" 이동(오른쪽 꺾쇠). 누르면 사주 표의 만세력과 대운 탭 */
  readonly mySajuFlowLink: string;
  /** my-saju.flow.title: 섹션 제목 "올해와 지금"(사용자가 정한 문구). 아래에 지금 대운과 올해 세운의 기둥과 십성 칩(누르면 용어 풀이). 흐름 설명 문장은 T1 뒤 */
  readonly mySajuFlowTitle: string;
  /** my-saju.ilgan.title: 섹션 제목 "사주 성향 풀이"(사용자가 정한 문구) */
  readonly mySajuIlganTitle: string;
  /** my-saju.record.few: 기록이 적을 때 명리일기 회고 자리의 안내 */
  readonly mySajuRecordFew: string;
  /** my-saju.record.title: 섹션 제목 "명리일기 회고"(사용자가 정한 문구). 아래에 기록 요약(server `getDiaryStats`, REST 1.9.0, S146: 쓴 편수, 날의 성격별로 일기가 있는 날짜 수, 대표 태그 기준 날짜 수가 많은 태그 최대 셋) */
  readonly mySajuRecordTitle: string;
  /** my-saju.yongsin.title: 섹션 제목 "나를 돕는 기운"(사용자가 정한 문구). 아래에 용신, 행운 색, 용신 문장 */
  readonly mySajuYongsinTitle: string;
  /** notify-ask.bar.title: app-bar 제목(화면 이름 "알림 허락") */
  readonly notifyAskBarTitle: string;
  /** notify-ask.cta.allow: 알림 허락 버튼 */
  readonly notifyAskCtaAllow: string;
  /** notify-ask.cta.skip: 건너뛰기 */
  readonly notifyAskCtaSkip: string;
  /** notify-ask.question.head: 알림을 받을지 묻는 질문 */
  readonly notifyAskQuestionHead: string;
  /** notify-ask.time.note: 시각 고르기 아래 안내: 고른 시각부터 10분 안에 도착(D109, 문구 writing) */
  readonly notifyAskTimeNote: string;
  /** notify-ask.why.body: 아침 알림이 주는 것 */
  readonly notifyAskWhyBody: string;
  /** onboard-birth.bar.title: app-bar 제목(화면 이름 "생일") */
  readonly onboardBirthBarTitle: string;
  /** onboard-birth.basis.note: 한국 출생 기준으로 계산한다는 안내 */
  readonly onboardBirthBasisNote: string;
  /** onboard-birth.calendar.hint: 음력·윤달 고르는 법 */
  readonly onboardBirthCalendarHint: string;
  /** onboard-birth.error.range: 지원 범위 밖 안내 */
  readonly onboardBirthErrorRange: string;
  /** onboard-birth.question.head: 생일을 묻는 질문 */
  readonly onboardBirthQuestionHead: string;
  /** onboard-call.bar.title: app-bar 제목(화면 이름 "호칭") */
  readonly onboardCallBarTitle: string;
  /** onboard-call.input.hint: 입력칸 예시 */
  readonly onboardCallInputHint: string;
  /** onboard-call.note.body: 실명이 아니어도 된다는 안내 */
  readonly onboardCallNoteBody: string;
  /** onboard-call.question.head: 호칭을 묻는 질문 */
  readonly onboardCallQuestionHead: string;
  /** onboard-gender.bar.title: app-bar 제목(화면 이름 "성별") */
  readonly onboardGenderBarTitle: string;
  /** onboard-gender.question.head: 성별을 묻는 질문 */
  readonly onboardGenderQuestionHead: string;
  /** onboard-gender.why.body: 대운 방향 계산에 쓴다는 이유 */
  readonly onboardGenderWhyBody: string;
  /** onboard-time.bar.title: app-bar 제목(화면 이름 "태어난 시간") */
  readonly onboardTimeBarTitle: string;
  /** onboard-time.hour.confirm: 엔진이 계산한 시진과 벽시계 범위 확인 줄(예: 인시 03:30~05:30). 기기 지역이 한국일 때만 (D58) app이 getBirthHour 구조값(branch·start·end)을 ui 틀에 넣음(D68) */
  readonly onboardTimeHourConfirm: (values: {
    branch: string;
    start: string;
    end: string;
  }) => string;
  /** onboard-time.question.head: 태어난 시간을 묻는 질문 */
  readonly onboardTimeQuestionHead: string;
  /** onboard-time.unknown.note: 3주로 계산한다는 안내 */
  readonly onboardTimeUnknownNote: string;
  /** preview.bar.title: app-bar 제목(화면 이름 "첫 풀이") */
  readonly previewBarTitle: string;
  /** preview.cta.restart: 다시 입력 링크. 미리보기를 처음 볼 때만(미리보기를 이미 쓴 화면에는 없음, D117) */
  readonly previewCtaRestart: string;
  /** preview.cta.save: 저장하고 계속하기 버튼 */
  readonly previewCtaSave: string;
  /** preview.restart.notice: 다시 입력할 때, 미리보기는 한 번이라 고친 정보로 이어 보려면 로그인을 권하는 안내. 막는다는 말보다 권하는 말(D86 ⑤) */
  readonly previewRestartNotice: string;
  /** preview.share.login-notice: 로그인하면 공유할 수 있다는 안내 창 */
  readonly previewShareLoginNotice: string;
  /** preview.share.login-notice: 로그인하면 공유할 수 있다는 안내 창 */
  readonly previewShareLoginNoticeConfirm: string;
  /** preview.share.login-notice: 로그인하면 공유할 수 있다는 안내 창 */
  readonly previewShareLoginNoticeCancel: string;
  /** preview.used.input: 미리보기를 이미 쓴 화면에서 입력한 정보 요약(호칭, 생일, 태어난 시간, 성별, 출생지 기준) 읽기 전용 목록의 항목 이름과 값 틀(D117) */
  readonly previewUsedInputName: string;
  /** preview.used.input: 미리보기를 이미 쓴 화면에서 입력한 정보 요약(호칭, 생일, 태어난 시간, 성별, 출생지 기준) 읽기 전용 목록의 항목 이름과 값 틀(D117) */
  readonly previewUsedInputBirth: string;
  /** preview.used.input: 미리보기를 이미 쓴 화면에서 입력한 정보 요약(호칭, 생일, 태어난 시간, 성별, 출생지 기준) 읽기 전용 목록의 항목 이름과 값 틀(D117) */
  readonly previewUsedInputTime: string;
  /** preview.used.input: 미리보기를 이미 쓴 화면에서 입력한 정보 요약(호칭, 생일, 태어난 시간, 성별, 출생지 기준) 읽기 전용 목록의 항목 이름과 값 틀(D117) */
  readonly previewUsedInputGender: string;
  /** preview.used.input: 미리보기를 이미 쓴 화면에서 입력한 정보 요약(호칭, 생일, 태어난 시간, 성별, 출생지 기준) 읽기 전용 목록의 항목 이름과 값 틀(D117) */
  readonly previewUsedInputBirthplace: string;
  /** preview.used.input: 미리보기를 이미 쓴 화면에서 입력한 정보 요약(호칭, 생일, 태어난 시간, 성별, 출생지 기준) 읽기 전용 목록의 항목 이름과 값 틀(D117) */
  readonly previewUsedInputBirthValue: (values: { calendar: string; date: string }) => string;
  /** preview.used.input: 미리보기를 이미 쓴 화면에서 입력한 정보 요약(호칭, 생일, 태어난 시간, 성별, 출생지 기준) 읽기 전용 목록의 항목 이름과 값 틀(D117) */
  readonly previewUsedInputBirthValueLeap: (values: { calendar: string; date: string }) => string;
  /** preview.used.notice: 미리보기를 이미 쓴 화면의 안내. 이 기기에서는 미리보기를 이미 봤고, 저장(로그인)한 뒤 나 탭 정보 수정에서 바꿀 수 있다는 말. 막는다는 말보다 권하는 말(D86 ⑤, D117) */
  readonly previewUsedNotice: string;
  /** profile-edit.bar.title: app-bar 제목(화면 이름 "정보 수정") */
  readonly profileEditBarTitle: string;
  /** profile-edit.recalc.confirm: 생일·시간·성별·출생지를 바꿔 저장할 때의 확인 창. 바뀌기 전 → 뒤 값과 영향(오늘·달력·나의 사주를 다시 계산하고, 이미 쓴 일기와 태그는 그때 기록 그대로 남음) */
  readonly profileEditRecalcConfirmTitle: string;
  /** profile-edit.recalc.confirm: 생일·시간·성별·출생지를 바꿔 저장할 때의 확인 창. 바뀌기 전 → 뒤 값과 영향(오늘·달력·나의 사주를 다시 계산하고, 이미 쓴 일기와 태그는 그때 기록 그대로 남음) */
  readonly profileEditRecalcConfirmBody: (values: { before: string; after: string }) => string;
  /** profile-edit.recalc.confirm: 생일·시간·성별·출생지를 바꿔 저장할 때의 확인 창. 바뀌기 전 → 뒤 값과 영향(오늘·달력·나의 사주를 다시 계산하고, 이미 쓴 일기와 태그는 그때 기록 그대로 남음) */
  readonly profileEditRecalcConfirmCancel: string;
  /** profile-edit.recalc.confirm: 생일·시간·성별·출생지를 바꿔 저장할 때의 확인 창. 바뀌기 전 → 뒤 값과 영향(오늘·달력·나의 사주를 다시 계산하고, 이미 쓴 일기와 태그는 그때 기록 그대로 남음) */
  readonly profileEditRecalcConfirmSave: string;
  /** profile-edit.recalc.notice: 바꾸면 풀이를 다시 계산한다는 안내 */
  readonly profileEditRecalcNotice: string;
  /** purchase-history.bar.title: app-bar 제목(화면 이름 "구매 내역") */
  readonly purchaseHistoryBarTitle: string;
  /** purchase-history.empty.body: 구매가 없을 때의 안내 */
  readonly purchaseHistoryEmptyBody: string;
  /** purchase-history.missing.notice: 결제했는데 목록에 없으면 문의하라는 안내 */
  readonly purchaseHistoryMissingNotice: string;
  /** saju-chart.bar.title: app-bar 제목(화면 이름 "사주 표") */
  readonly sajuChartBarTitle: string;
  /** saju-chart.daeun.desc: 대운 섹션 제목 아래 한 줄 설명(늘 보임) */
  readonly sajuChartDaeunDesc: string;
  /** saju-chart.daeun.title: 만세력과 대운 탭 섹션 제목 "대운" */
  readonly sajuChartDaeunTitle: string;
  /** saju-chart.head.title: 두 탭 공통 머리 "<호칭>님의 사주" 틀, 호칭 자리. 아래에 출생 정보 줄(달력 종류 꼬리표와 날짜, 시진 한자 태그와 시간, 성별 알약) */
  readonly sajuChartHeadTitle: (values: { nickname: string }) => string;
  /** saju-chart.jijanggan.desc: 지장간 한 줄 설명. 띠 안에 두지 않고 띠 이름 용어 칩을 누르면 여는 설명 시트의 본문 */
  readonly sajuChartJijangganDesc: string;
  /** saju-chart.manse.basis: 만세력과 대운 탭 위 "내 일간 <간>(<이름>) 기준" 틀(매개변수 stem) */
  readonly sajuChartManseBasis: (values: { stem: string }) => string;
  /** saju-chart.manse.basis: 만세력과 대운 탭 위 "내 일간 <간>(<이름>) 기준" 틀(매개변수 stem) */
  readonly sajuChartManseBasisStemSuffix: (values: { stemName: string; reading: string }) => string;
  /** saju-chart.ohaeng.desc: 오행 분포 섹션 제목 아래 한 줄 설명(늘 보임) */
  readonly sajuChartOhaengDesc: string;
  /** saju-chart.ohaeng.title: 원국 탭 섹션 제목 "오행 분포" */
  readonly sajuChartOhaengTitle: string;
  /** saju-chart.pillars.desc: 사주 섹션 제목 아래 한 줄 설명(늘 보임) */
  readonly sajuChartPillarsDesc: string;
  /** saju-chart.pillars.title: 원국 탭 섹션 제목 "사주"("네 기둥" 아님) */
  readonly sajuChartPillarsTitle: string;
  /** saju-chart.seun.desc: 세운 섹션 제목 아래 한 줄 설명(늘 보임) */
  readonly sajuChartSeunDesc: string;
  /** saju-chart.seun.title: 만세력과 대운 탭 섹션 제목 "세운" */
  readonly sajuChartSeunTitle: string;
  /** saju-chart.sinsal.desc: 신살 한 줄 설명. 띠 이름 용어 칩을 누르면 여는 설명 시트의 본문. 신살이 없는 자리는 비움 표시 */
  readonly sajuChartSinsalDesc: string;
  /** saju-chart.time-unknown.notice: 시간 모름으로 시주가 빠졌다는 안내 */
  readonly sajuChartTimeUnknownNotice: string;
  /** saju-chart.unseong.desc: 12운성 한 줄 설명. 띠 이름 용어 칩을 누르면 여는 설명 시트의 본문이고, 시트 안에 12단계 선형 띠와 내 네 자리(시, 일, 월, 연) */
  readonly sajuChartUnseongDesc: string;
  /** saju-chart.yongsin.open: 잠긴 용신 근거 줄의 "열기" */
  readonly sajuChartYongsinOpen: string;
  /** saju-chart.yongsin.title: 원국 탭 섹션 제목(용신 판정 근거). 잠겼을 때 스크린리더 라벨(구역 이름 + 잠김)의 앞부분 */
  readonly sajuChartYongsinTitle: string;
  /** settings.ad-free.label: 광고 제거 메뉴와 남은 기간 표시 */
  readonly settingsAdFreeLabel: string;
  /** settings.ad-free.label: 광고 제거 메뉴와 남은 기간 표시 */
  readonly settingsAdFreeLabelActive: (values: { date: string }) => string;
  /** settings.bar.title: app-bar 제목(화면 이름 "설정") */
  readonly settingsBarTitle: string;
  /** settings.language.birthplace-notice: 언어를 바꿀 때 출생지 입력 안내 */
  readonly settingsLanguageBirthplaceNotice: string;
  /** settings.language.birthplace-notice: 언어를 바꿀 때 출생지 입력 안내 */
  readonly settingsLanguageBirthplaceNoticeCta: string;
  /** settings.logout.confirm: 로그아웃 확인 */
  readonly settingsLogoutConfirm: string;
  /** settings.logout.confirm: 로그아웃 확인 */
  readonly settingsLogoutConfirmLogout: string;
  /** settings.logout.confirm: 로그아웃 확인 */
  readonly settingsLogoutConfirmCancel: string;
  /** settings.notify-time.note: 알림 시각 고르기(시트) 안의 안내: 고른 시각부터 10분 안에 도착(D109, 문구 writing) */
  readonly settingsNotifyTimeNote: string;
  /** settings.notify.denied.body: 이 기기에서 알림을 켜려는데 OS 알림 권한이 거절돼 있어 앱이 다시 물을 수 없을 때의 안내: 기기 설정에서 알림을 허용해야 함(D157) */
  readonly settingsNotifyDeniedBody: string;
  /** settings.notify.denied.cta: 위 안내의 버튼: 기기의 이 앱 알림 설정 열기(D157) */
  readonly settingsNotifyDeniedCta: string;
  /** settings.notify.register-failed: 이 기기를 알림 받을 곳으로 등록하지 못했을 때의 안내와 다시 시도(D157) */
  readonly settingsNotifyRegisterFailed: string;
  /** settings.notify.register-failed: 이 기기를 알림 받을 곳으로 등록하지 못했을 때의 안내와 다시 시도(D157) */
  readonly settingsNotifyRegisterFailedCta: string;
  /** settings.version.label: 목록 맨 아래 현재 앱 버전(prod 빌드). 버전 값 하나를 받음(D154) */
  readonly settingsVersionLabel: (values: { version: string }) => string;
  /** settings.version.label-staging: 같은 자리의 staging 빌드 표기. 버전과 빌드 번호를 받고 staging 글자를 붙임(D154) */
  readonly settingsVersionLabelStaging: (values: { version: string; build: string }) => string;
  /** share-preview.cta.share: 공유 버튼 */
  readonly sharePreviewCtaShare: string;
  /** share-preview.image.footer: 이미지 아래 앱 이름 */
  readonly sharePreviewImageFooter: string;
  /** share-preview.image.tagline: 공유 이미지 태그라인 */
  readonly sharePreviewImageTagline: string;
  /** share-preview.ratio.label: 공유 이미지 비율 이름(스토리 9:16·피드 4:5·정사각 1:1) */
  readonly sharePreviewRatioLabelStory: string;
  /** share-preview.ratio.label: 공유 이미지 비율 이름(스토리 9:16·피드 4:5·정사각 1:1) */
  readonly sharePreviewRatioLabelFeed: string;
  /** share-preview.ratio.label: 공유 이미지 비율 이름(스토리 9:16·피드 4:5·정사각 1:1) */
  readonly sharePreviewRatioLabelSquare: string;
  /** system-push.channel.morning: Android 알림 채널 이름(기기 설정 > 앱 > 알림의 채널 목록, 채널 id `morning`). 사용자가 아침 알림만 끌 때 읽는 짧은 이름이고 앱 언어를 따름. iOS에는 채널이 없어 보이지 않음 */
  readonly systemPushChannelMorning: string;
  /** tag-diary.bar.title: app-bar 제목. 고른 태그 이름을 넣는 틀입니다(매개변수 tag) */
  readonly tagDiaryBarTitle: (values: { tag: string }) => string;
  /** tag-diary.empty.body: 일기가 없을 때 안내 */
  readonly tagDiaryEmptyBody: string;
  /** tag-sheet.diary.cta: 그 태그가 붙은 내 일기 보기 링크. 편수 없이 늘 보이고, 일기가 없으면 tag-diary 빈 상태가 맡음(V79, DS1 관문) */
  readonly tagSheetDiaryCta: (values: { tag: string }) => string;
  /** tag-sheet.sentences.empty: 이 기운으로 정해진 오늘 문장이 없을 때 안내(가안 "오늘은 이 기운으로 정해진 문장이 없어요", 문구 writing) */
  readonly tagSheetSentencesEmpty: string;
  /** tag-sheet.sentences.title: 구역 제목 "이 기운에서 나온 오늘 문장". 아래 목록은 오늘 화면의 보조 문장(today.fortune.body), 오늘의 질문(today.guide.question)과 같은 문장 */
  readonly tagSheetSentencesTitle: string;
  /** today.bar.title: app-bar 제목(화면 이름 "오늘") */
  readonly todayBarTitle: string;
  /** today.date.iljin: 날짜 머리의 일진 틀(매개변수 pillar, 예: 癸未(계미)일) */
  readonly todayDateIljin: (values: { pillar: string }) => string;
  /** today.date.lunar: 날짜 머리의 음력 날짜 틀(매개변수 lunarDate). 음력은 server 계약 추가 */
  readonly todayDateLunar: (values: { month: number; day: number }) => string;
  /** today.date.lunar: 날짜 머리의 음력 날짜 틀(매개변수 lunarDate). 음력은 server 계약 추가 */
  readonly todayDateLunarLeap: (values: { month: number; day: number }) => string;
  /** today.date.solar: 날짜 머리의 날짜와 요일 틀(매개변수 date, 예: 11월 5일 목요일) */
  readonly todayDateSolar: (values: { date: string }) => string;
  /** today.date.virtue: 날짜 머리의 택일 덕일 표시(D124 ⑤): 천덕일, 월덕일 중 그날 해당하는 이름(辰, 未, 戌, 丑 달은 두 덕의 천간이 같아 둘 다인 날이 있음). 해당하지 않는 날은 자리째 없음. 모두에게 같은 날 정보지만 음력, 일진과 위상이 달라 형태를 달리함(design). 누르면 풀이 시트(원국의 천덕귀인, 월덕귀인과 이름과 풀이를 구분) */
  readonly todayDateVirtueCheondeok: string;
  /** today.date.virtue: 날짜 머리의 택일 덕일 표시(D124 ⑤): 천덕일, 월덕일 중 그날 해당하는 이름(辰, 未, 戌, 丑 달은 두 덕의 천간이 같아 둘 다인 날이 있음). 해당하지 않는 날은 자리째 없음. 모두에게 같은 날 정보지만 음력, 일진과 위상이 달라 형태를 달리함(design). 누르면 풀이 시트(원국의 천덕귀인, 월덕귀인과 이름과 풀이를 구분) */
  readonly todayDateVirtueWoldeok: string;
  /** today.event.summary: 오늘 일정 개수와 첫 일정 */
  readonly todayEventSummary: (values: { count: number; title: string }) => string;
  /** today.event.summary: 오늘 일정 개수와 첫 일정 */
  readonly todayEventSummaryOngoing: string;
  /** today.event.summary: 오늘 일정 개수와 첫 일정 */
  readonly todayEventSummaryNext: string;
  /** today.event.summary: 오늘 일정 개수와 첫 일정 */
  readonly todayEventSummaryDone: string;
  /** today.event.summary: 오늘 일정 개수와 첫 일정 */
  readonly todayEventSummaryNextAt: (values: { time: string; title: string }) => string;
  /** today.event.summary: 오늘 일정 개수와 첫 일정 */
  readonly todayEventSummaryAllPast: (values: { count: number }) => string;
  /** today.event.title: 일정 섹션 제목 "일정". 일정이 있는 날만 섹션째 보임(그날 시트 `day-sheet.event.title`과 같은 키, 사용자 결정 2026-11-07, 문구 writing) */
  readonly todayEventTitle: string;
  /** today.featured.empty: 대표 태그가 하나도 없는 날(합충, 십성 몰림, 신살이 없고 귀인의 날, 용신의 날도 아님, D124 뒤 표본 기준 약 6%) 사주 기운 섹션 제목 아래 한 줄 안내: 오늘은 두드러진 사주 기운이 없다는 사실(D112, 문구 writing) */
  readonly todayFeaturedEmpty: string;
  /** today.featured.title: 섹션 제목 "사주 기운"(가안, 문구 writing). 아래에 대표 태그(최대 둘)를 한자 아이콘 태그로 두고, 누르면 사주 기운 시트. 대표 태그가 없는 날도 제목은 두고 아래에 `today.featured.empty` 한 줄(D112) */
  readonly todayFeaturedTitle: string;
  /** today.fortune.title: 섹션 제목 "총운"(확정). 제목 줄 오른쪽에 좋아요 */
  readonly todayFortuneTitle: string;
  /** today.guide.cta: 일기 쓰기 버튼(언제나 새 일기. 오늘 이미 썼으면 한 편 더 쓰기, 10편을 채웠으면 누를 수 없고 더 쓸 수 없다는 문구, D83 ②) */
  readonly todayGuideCta: string;
  /** today.guide.cta: 일기 쓰기 버튼(언제나 새 일기. 오늘 이미 썼으면 한 편 더 쓰기, 10편을 채웠으면 누를 수 없고 더 쓸 수 없다는 문구, D83 ②) */
  readonly todayGuideCtaWritten: string;
  /** today.guide.cta: 일기 쓰기 버튼(언제나 새 일기. 오늘 이미 썼으면 한 편 더 쓰기, 10편을 채웠으면 누를 수 없고 더 쓸 수 없다는 문구, D83 ②) */
  readonly todayGuideCtaFull: string;
  /** today.guide.title: 섹션 제목 "오늘의 질문"(가안, 문구 writing). 아래에 오늘의 질문, 일기 쓰기, 오늘 쓴 일기 */
  readonly todayGuideTitle: string;
  /** today.lucky-color.pair.intro: 색이 둘인 날(D119) 행운 색 시트 맨 위 한 줄(가안 "오늘은 추천 색이 두 개예요"). "기준이 갈렸다"고 쓰지 않음. 칩과 색 소제목 옆에 기준 이름 부제목을 두지 않음(D123 ①) */
  readonly todayLuckyColorPairIntro: string;
  /** today.lucky-time.band.day: 시간 칩 시트 24시간 띠의 낮 구간 머리 낱말(가안 "낮", D123 ⑤) */
  readonly todayLuckyTimeBandDay: string;
  /** today.lucky-time.band.night: 24시간 띠의 밤 구간 머리 낱말(가안 "밤") */
  readonly todayLuckyTimeBandNight: string;
  /** today.lucky-time.band.now: 24시간 띠의 지금 줄 꼬리표(매개변수 time, 가안 "지금 {time}") */
  readonly todayLuckyTimeBandNow: (values: { time: string }) => string;
  /** today.lucky-time.band.tomorrow: 24시간 띠 끝 눈금의 날 낱말, 띠가 다음 날 07:30에서 끝날 때(가안 "내일"). 띠 칸 시진 이름은 writing 기존 시진 이름 */
  readonly todayLuckyTimeBandTomorrow: string;
  /** today.lucky-time.band.yesterday: 24시간 띠 끝 눈금의 날 낱말, 띠가 전날 21:30에서 시작할 때(가안 "어제") */
  readonly todayLuckyTimeBandYesterday: string;
  /** today.lucky-time.day.title: 낮 시간 칩 시트 제목(가안 "낮 집중 시간", D122 ⑤) */
  readonly todayLuckyTimeDayTitle: string;
  /** today.lucky-time.night.dawn: 밤 칩 값 앞 때 낱말, 0:00~07:29에 볼 때(지금 진행 중인 밤, 가안 "새벽", D123 ④) */
  readonly todayLuckyTimeNightDawn: string;
  /** today.lucky-time.night.title: 밤 시간 칩 시트 제목(가안 "밤 집중 시간", D122 ⑤) */
  readonly todayLuckyTimeNightTitle: string;
  /** today.lucky-time.night.tonight: 밤 칩 값 앞 때 낱말, 07:30부터 볼 때(오늘 밤, 가안 "오늘 밤", D123 ④) */
  readonly todayLuckyTimeNightTonight: string;
  /** today.lucky.title: 섹션 제목 "행운"(가안, 문구 writing). 아래에 색(색 견본), 방향(나침반), 숫자(#), 시간(시계) 칩 */
  readonly todayLuckyTitle: string;
  /** today.reaction.label: 총운 섹션 제목 줄 오른쪽 좋아요 반응의 접근성 라벨 */
  readonly todayReactionLabel: string;
  /** today.reaction.label: 총운 섹션 제목 줄 오른쪽 좋아요 반응의 접근성 라벨 */
  readonly todayReactionLabelSelected: string;
  /** today.update-recommend.body: 권장 업데이트 대화창 본문: 지금 버전도 쓸 수 있지만 새 버전을 권함(강제 아님) */
  readonly todayUpdateRecommendBody: string;
  /** today.update-recommend.cta.later: 권장 업데이트 대화창을 닫는 버튼. 누르면 그 권장 버전에서는 다시 묻지 않음 */
  readonly todayUpdateRecommendCtaLater: string;
  /** today.update-recommend.cta.update: 권장 업데이트 대화창의 스토어로 가는 버튼 */
  readonly todayUpdateRecommendCtaUpdate: string;
  /** today.update-recommend.head: 권장 업데이트 대화창 제목: 새 버전이 있음(D154) */
  readonly todayUpdateRecommendHead: string;
  /** 스크린리더가 읽는 컴포넌트 이름과 상태(처리 중, 광고, 불러오는 중, 용어 토큰, 진행 단계, 글자 수, 검색 결과 수, 입력칸 이름) */
  readonly actionBusy: string;
  /** 스크린리더가 읽는 컴포넌트 이름과 상태(처리 중, 광고, 불러오는 중, 용어 토큰, 진행 단계, 글자 수, 검색 결과 수, 입력칸 이름) */
  readonly adBannerLabel: string;
  /** 스크린리더가 읽는 컴포넌트 이름과 상태(처리 중, 광고, 불러오는 중, 용어 토큰, 진행 단계, 글자 수, 검색 결과 수, 입력칸 이름) */
  readonly skeletonLabel: string;
  /** 스크린리더가 읽는 컴포넌트 이름과 상태(처리 중, 광고, 불러오는 중, 용어 토큰, 진행 단계, 글자 수, 검색 결과 수, 입력칸 이름) */
  readonly termTokenSemantics: (values: { term: string }) => string;
  /** 스크린리더가 읽는 컴포넌트 이름과 상태(처리 중, 광고, 불러오는 중, 용어 토큰, 진행 단계, 글자 수, 검색 결과 수, 입력칸 이름) */
  readonly inputStepProgress: (values: { step: number; stepCount: number }) => string;
  /** 스크린리더가 읽는 컴포넌트 이름과 상태(처리 중, 광고, 불러오는 중, 용어 토큰, 진행 단계, 글자 수, 검색 결과 수, 입력칸 이름) */
  readonly textFieldCounter: (values: { current: number; max: number }) => string;
  /** 스크린리더가 읽는 컴포넌트 이름과 상태(처리 중, 광고, 불러오는 중, 용어 토큰, 진행 단계, 글자 수, 검색 결과 수, 입력칸 이름) */
  readonly citySearchResults: (values: { count: number }) => string;
  /** 스크린리더가 읽는 컴포넌트 이름과 상태(처리 중, 광고, 불러오는 중, 용어 토큰, 진행 단계, 글자 수, 검색 결과 수, 입력칸 이름) */
  readonly onboardCallInputLabel: string;
  /** 스크린리더가 읽는 컴포넌트 이름과 상태(처리 중, 광고, 불러오는 중, 용어 토큰, 진행 단계, 글자 수, 검색 결과 수, 입력칸 이름) */
  readonly birthplaceSearchLabel: string;
  /** 계정 합치기 화면(account-merge) account-choice: 카드 알약(지금 계정 `Current`, 가져올 계정 `Other`) */
  readonly accountChoiceCurrent: string;
  /** 계정 합치기 화면(account-merge) account-choice: 카드 알약(지금 계정 `Current`, 가져올 계정 `Other`) */
  readonly accountChoiceOther: string;
  /** 계정 합치기 화면(account-merge) 오류 상태: 합치기 실패. 고른 계정을 둔 채 다시 누를 수 있게 dialog notice로 보입니다(design #441) */
  readonly accountMergeError: string;
  /** 계정 합치기 화면(account-merge) account-choice: 카드의 사주 요약 줄(design #441) */
  readonly accountChoiceSaju: (values: { date: string; calendar: string; time: string }) => string;
  /** 계정 합치기 화면(account-merge) account-choice: 카드의 사주 요약 줄(design #441) */
  readonly accountChoiceSajuNoTime: (values: { date: string; calendar: string }) => string;
  /** 계정 합치기 화면(account-merge) account-choice: 카드의 사주 요약 줄(design #441) */
  readonly accountChoiceSajuLeap: (values: {
    date: string;
    calendar: string;
    time: string;
  }) => string;
  /** 계정 합치기 화면(account-merge) account-choice: 카드의 사주 요약 줄(design #441) */
  readonly accountChoiceSajuNoTimeLeap: (values: { date: string; calendar: string }) => string;
  /** 계정 합치기 화면(account-merge) account-choice: 카드의 사주 요약 줄(design #441) */
  readonly accountChoiceSajuEmpty: string;
  /** 계정 합치기 화면(account-merge) 요약·고르기 단계: "가져올 기록" 상자의 머리, 줄 이름, 값(design #509) */
  readonly accountMergeSummaryHead: string;
  /** 계정 합치기 화면(account-merge) 요약·고르기 단계: "가져올 기록" 상자의 머리, 줄 이름, 값(design #509) */
  readonly accountMergeSummaryDiary: string;
  /** 계정 합치기 화면(account-merge) 요약·고르기 단계: "가져올 기록" 상자의 머리, 줄 이름, 값(design #509) */
  readonly accountMergeSummaryEvent: string;
  /** 계정 합치기 화면(account-merge) 요약·고르기 단계: "가져올 기록" 상자의 머리, 줄 이름, 값(design #509) */
  readonly accountMergeSummaryAdFree: string;
  /** 계정 합치기 화면(account-merge) 요약·고르기 단계: "가져올 기록" 상자의 머리, 줄 이름, 값(design #509) */
  readonly accountMergeSummaryDiaryCount: (values: { count: number }) => string;
  /** 계정 합치기 화면(account-merge) 요약·고르기 단계: "가져올 기록" 상자의 머리, 줄 이름, 값(design #509) */
  readonly accountMergeSummaryEventCount: (values: { count: number }) => string;
  /** 계정 합치기 화면(account-merge) 요약·고르기 단계: "가져올 기록" 상자의 머리, 줄 이름, 값(design #509) */
  readonly accountMergeSummaryAdFreeDays: (values: { days: number }) => string;
  /** 여러 화면이 함께 쓰는 동작 버튼·링크 이름(다시 시도, 닫기, 확인, 다음, 저장, 공유, 약관 보기, 입력 지우기) */
  readonly actionRetry: string;
  /** 여러 화면이 함께 쓰는 동작 버튼·링크 이름(다시 시도, 닫기, 확인, 다음, 저장, 공유, 약관 보기, 입력 지우기) */
  readonly actionClose: string;
  /** 여러 화면이 함께 쓰는 동작 버튼·링크 이름(다시 시도, 닫기, 확인, 다음, 저장, 공유, 약관 보기, 입력 지우기) */
  readonly actionConfirm: string;
  /** 여러 화면이 함께 쓰는 동작 버튼·링크 이름(다시 시도, 닫기, 확인, 다음, 저장, 공유, 약관 보기, 입력 지우기) */
  readonly onboardingNext: string;
  /** 여러 화면이 함께 쓰는 동작 버튼·링크 이름(다시 시도, 닫기, 확인, 다음, 저장, 공유, 약관 보기, 입력 지우기) */
  readonly onboardingSave: string;
  /** 여러 화면이 함께 쓰는 동작 버튼·링크 이름(다시 시도, 닫기, 확인, 다음, 저장, 공유, 약관 보기, 입력 지우기) */
  readonly shareLabel: string;
  /** 여러 화면이 함께 쓰는 동작 버튼·링크 이름(다시 시도, 닫기, 확인, 다음, 저장, 공유, 약관 보기, 입력 지우기) */
  readonly consentView: string;
  /** 여러 화면이 함께 쓰는 동작 버튼·링크 이름(다시 시도, 닫기, 확인, 다음, 저장, 공유, 약관 보기, 입력 지우기) */
  readonly textFieldClear: string;
  /** 광고 제거 화면(ad-free) offer-card 이용 중 표시: 끝나는 날 아래 혜택 한 줄. 작은 글씨(type.caption.lg) 두 줄까지, 비우면 그리지 않음. 구매 직후 열림 반짝임이 걸리는 줄. IA 밖 writing 슬롯(design V135) */
  readonly adFreeStatusBenefit: string;
  /** 광고 제거 화면(ad-free) offer-card: 가격 아래 확인 두 줄의 둘째 줄, 자동 결제 없음. 앞에 체크 아이콘, 본문 크기 두 줄까지. IA 밖 writing 슬롯(design V135) */
  readonly adFreeOfferRenewal: string;
  /** 오류 상태: 앱 시작 준비가 실패했을 때의 안내 */
  readonly bootstrapFailed: string;
  /** 앱 바·작업 전환기에 보이는 앱 이름 */
  readonly appTitle: string;
  /** 오프라인 안내 배너와 빈 상태 기본 문장 */
  readonly noticeOffline: string;
  /** 오프라인 안내 배너와 빈 상태 기본 문장 */
  readonly emptyStateDefault: string;
  /** 오류 화면의 문의 번호 표시와 복사 뒤 토스트 */
  readonly traceIdLabel: (values: { traceId: string }) => string;
  /** 오류 화면의 문의 번호 표시와 복사 뒤 토스트 */
  readonly traceIdCopied: string;
  /** 사주 표 머리 아래 출생 정보 줄(birth-info-row)의 시진 칸. 달력 종류는 `calendarSolar`·`calendarLunar`, 성별은 `genderMale`·`genderFemale`, 시간 모름은 `timeUnknownLabel`을 함께 씁니다(R30-13) */
  readonly birthInfoHour: (values: { branch: string }) => string;
  /** 출생 정보 입력의 선택지 이름(양력·음력, 시간 모름, 성별). 윤달은 월 휠에서 고릅니다(`datePickerLeapMonthValue`, V31). 사주 표 출생 정보 줄의 알약과 꼬리표도 같은 키를 씁니다(R30-13, design 5.0.0, 상한은 더 좁은 segmented 칸 기준 그대로) */
  readonly calendarSolar: string;
  /** 출생 정보 입력의 선택지 이름(양력·음력, 시간 모름, 성별). 윤달은 월 휠에서 고릅니다(`datePickerLeapMonthValue`, V31). 사주 표 출생 정보 줄의 알약과 꼬리표도 같은 키를 씁니다(R30-13, design 5.0.0, 상한은 더 좁은 segmented 칸 기준 그대로) */
  readonly calendarLunar: string;
  /** 출생 정보 입력의 선택지 이름(양력·음력, 시간 모름, 성별). 윤달은 월 휠에서 고릅니다(`datePickerLeapMonthValue`, V31). 사주 표 출생 정보 줄의 알약과 꼬리표도 같은 키를 씁니다(R30-13, design 5.0.0, 상한은 더 좁은 segmented 칸 기준 그대로) */
  readonly timeUnknownLabel: string;
  /** 출생 정보 입력의 선택지 이름(양력·음력, 시간 모름, 성별). 윤달은 월 휠에서 고릅니다(`datePickerLeapMonthValue`, V31). 사주 표 출생 정보 줄의 알약과 꼬리표도 같은 키를 씁니다(R30-13, design 5.0.0, 상한은 더 좁은 segmented 칸 기준 그대로) */
  readonly genderMale: string;
  /** 출생 정보 입력의 선택지 이름(양력·음력, 시간 모름, 성별). 윤달은 월 휠에서 고릅니다(`datePickerLeapMonthValue`, V31). 사주 표 출생 정보 줄의 알약과 꼬리표도 같은 키를 씁니다(R30-13, design 5.0.0, 상한은 더 좁은 segmented 칸 기준 그대로) */
  readonly genderFemale: string;
  /** 달력 한 달 보기(calendar-month): 이전 달·다음 달 버튼 이름 */
  readonly calendarPrevMonth: string;
  /** 달력 한 달 보기(calendar-month): 이전 달·다음 달 버튼 이름 */
  readonly calendarNextMonth: string;
  /** 문의 화면(contact): 보내기 실패(error 상태)와 메일 주소 형식 오류(IA 밖, #752) */
  readonly contactSendFailed: string;
  /** 문의 화면(contact): 보내기 실패(error 상태)와 메일 주소 형식 오류(IA 밖, #752) */
  readonly contactEmailInvalid: string;
  /** 생일 날짜 휠(date-picker birth)의 양력 확인 줄(solarConfirm, design V31, #313). 고른 음력 날짜를 양력으로 바꾼 날짜를 보입니다 */
  readonly datePickerSolarConfirm: (values: { date: string }) => string;
  /** 달력 날짜 칸(day-cell): 스크린리더 조각 */
  readonly dayCellLunar: (values: { month: number; day: number }) => string;
  /** 달력 날짜 칸(day-cell): 스크린리더 조각 */
  readonly dayCellLeapMonth: string;
  /** 달력 날짜 칸(day-cell): 스크린리더 조각 */
  readonly dayCellEventCount: (values: { count: number }) => string;
  /** 달력 날짜 칸(day-cell): 스크린리더 조각 */
  readonly dayCellDiaryWritten: string;
  /** 달력 날짜 칸(day-cell): 스크린리더 조각 */
  readonly dayCellToday: string;
  /** 달력 날짜 칸(day-cell): 스크린리더 조각 */
  readonly a11yListSeparator: string;
  /** 달력 날짜 칸(day-cell) 음력 줄: 윤달 초하루 표지(#260, design V38). 평달 초하루 `M.1`·절기 이름·일(日)은 app이 숫자로 그립니다 */
  readonly dayCellLeapNewMoon: (values: { month: number }) => string;
  /** 근거 아이콘(book-open-text)의 스크린리더 이름: 오늘 화면 문장 끝에서 근거 시트로 가는 아이콘(#153, DS1 V63, #807) */
  readonly depthLinkEvidence: (values: { subject: string }) => string;
  /** 풀이 시트(sheet)의 접근성 라벨. 깊이 풀이 단계(explain)의 이름입니다(D79로 기본 깊이 설정이 빠져 segmented 칸에는 쓰지 않음) */
  readonly depthExplain: string;
  /** 일기 쓰기 화면(diary-edit): 상단 바 오른쪽 저장 글자 버튼(app-bar textAction, DS1 V82, V94). 누르면 diary-view로 갑니다(#275) */
  readonly diaryEditSave: string;
  /** 일기 쓰기 인용 질문 옆 질문 바꾸기 아이콘 버튼(arrows-clockwise)의 스크린리더 이름. 바꾼 뒤에는 새 질문을 읽습니다(DS1 V82, D77 ② IA 밖) */
  readonly diaryEditQuestionSwap: string;
  /** 일기 목록 화면(diary-list) 날짜 시트(date-picker calendar)의 아래 버튼. 누르면 그날 새 일기 diary-edit로 갑니다(#294, D83 ③) */
  readonly diaryListPickDateConfirm: (values: { date: string }) => string;
  /** 일기 목록 화면(diary-list) 날짜 시트(date-picker calendar)의 아래 버튼. 누르면 그날 새 일기 diary-edit로 갑니다(#294, D83 ③) */
  readonly diaryListPickDateConfirmFull: string;
  /** 일기 보기 화면(diary-view) app-bar의 아이콘 버튼 접근성 라벨(#275, D77 ② IA 밖) */
  readonly diaryViewEditAction: string;
  /** 일기 보기 화면(diary-view) app-bar의 아이콘 버튼 접근성 라벨(#275, D77 ② IA 밖) */
  readonly diaryViewDeleteAction: string;
  /** 일기 보기 화면(diary-view): 일기를 지운 뒤 toast(#275) */
  readonly diaryViewDeleted: string;
  /** 오류 상태·토스트: 앱이 나눈 통신 오류 종류별 안내(연결 없음, 시간 초과, 4xx, 5xx, 그 밖, 준비 중) */
  readonly errorOffline: string;
  /** 오류 상태·토스트: 앱이 나눈 통신 오류 종류별 안내(연결 없음, 시간 초과, 4xx, 5xx, 그 밖, 준비 중) */
  readonly errorTimeout: string;
  /** 오류 상태·토스트: 앱이 나눈 통신 오류 종류별 안내(연결 없음, 시간 초과, 4xx, 5xx, 그 밖, 준비 중) */
  readonly errorClient: string;
  /** 오류 상태·토스트: 앱이 나눈 통신 오류 종류별 안내(연결 없음, 시간 초과, 4xx, 5xx, 그 밖, 준비 중) */
  readonly errorServer: string;
  /** 오류 상태·토스트: 앱이 나눈 통신 오류 종류별 안내(연결 없음, 시간 초과, 4xx, 5xx, 그 밖, 준비 중) */
  readonly errorUnexpected: string;
  /** 오류 상태·토스트: 앱이 나눈 통신 오류 종류별 안내(연결 없음, 시간 초과, 4xx, 5xx, 그 밖, 준비 중) */
  readonly errorNotImplemented: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorRequestMalformed: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorRequestInvalid: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorAuthTokenExpired: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorAuthTokenInvalid: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorAuthRefreshReused: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorAuthProviderTokenInvalid: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorAuthExchangeInvalid: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorAuthIdentityNotFound: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorAuthProviderTaken: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorAuthIdentityInUse: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorAuthLastIdentity: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorMergeTokenInvalid: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorAppCheckInvalid: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorConsentRequired: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorPreviewUsed: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorRouteNotFound: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorDiaryNotFound: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorReactionNotFound: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorScheduleNotFound: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorMethodNotAllowed: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorProfileRequired: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorDiaryDateTaken: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorDiaryDayFull: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorIdempotencyInProgress: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorRequestTooLarge: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorRequestUnsupportedMediaType: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorDateOutOfRange: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorBirthOutOfRange: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorDateInvalid: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorRangeTooLong: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorRequestInconsistent: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorBirthInvalid: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorDiaryFutureDate: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorNameEmpty: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorNameTooLong: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorNameEmoji: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorNameControl: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorNameInvalidChar: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorIdempotencyMismatch: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorConsentVersionMismatch: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorRateLimited: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorInternal: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorEngineError: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorEngineUnavailable: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorAuthProviderUnavailable: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorBillingProviderUnavailable: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorServiceUnavailable: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorEngineTimeout: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorCityNotFound: string;
  /** 오류 상태·토스트: server 오류 코드(`server/api/openapi.yaml`)별 안내. 키 이름은 app이 오류 코드에서 만든 이름입니다 */
  readonly errorTimezoneInvalid: string;
  /** 일정 편집 화면(event-edit): 일정 지우기 버튼. 누르면 `event-edit.delete.confirm`을 엽니다 */
  readonly eventEditDelete: string;
  /** 일정 편집 화면(event-edit): 하루 종일·시간 지정, 날짜·시간 이름. 저장·지우기 버튼과 오프라인·실패 안내는 IA 슬롯 `event-edit.*`(D77) */
  readonly eventEditAllDay: string;
  /** 일정 편집 화면(event-edit): 하루 종일·시간 지정, 날짜·시간 이름. 저장·지우기 버튼과 오프라인·실패 안내는 IA 슬롯 `event-edit.*`(D77) */
  readonly eventEditTimed: string;
  /** 일정 편집 화면(event-edit): 하루 종일·시간 지정, 날짜·시간 이름. 저장·지우기 버튼과 오프라인·실패 안내는 IA 슬롯 `event-edit.*`(D77) */
  readonly eventEditDateLabel: string;
  /** 일정 편집 화면(event-edit): 하루 종일·시간 지정, 날짜·시간 이름. 저장·지우기 버튼과 오프라인·실패 안내는 IA 슬롯 `event-edit.*`(D77) */
  readonly eventEditTimeLabel: string;
  /** 일정 편집 화면(event-edit): 연결이 없어 지금 저장할 수 없다는 안내 */
  readonly eventEditOfflineNotice: string;
  /** 일정 편집 화면(event-edit): 저장 버튼 */
  readonly eventEditSave: string;
  /** 일정 편집 화면(event-edit): 일정 저장에 실패했다는 안내 */
  readonly eventEditSaveFailed: string;
  /** 일정 줄(event-row): 더 있음·하루 종일 표시와 스크린리더 이름 */
  readonly eventRowMore: (values: { count: number }) => string;
  /** 일정 줄(event-row): 더 있음·하루 종일 표시와 스크린리더 이름 */
  readonly eventRowAllDay: string;
  /** 일정 줄(event-row): 더 있음·하루 종일 표시와 스크린리더 이름 */
  readonly eventRowLabel: (values: { status: string; time: string; title: string }) => string;
  /** 근거 시트(evidence-sheet): 사주 표 칸에서 열었는데 그 자리의 원국 개인 해석(personal.*)이 없을 때 */
  readonly evidenceSheetPersonalEmpty: string;
  /** 근거 시트(sheet) 제목(#153) */
  readonly evidenceSheetTitle: string;
  /** 풀이 시트(explain-sheet): 용어 칩(term-token)을 눌러 열었는데 뜻과 오늘 이유가 없고 근거로 넘길 원전 출처도 없을 때. 제목과 한자 아래 한 줄, 근거 진입점 없음(design V123, app A130) */
  readonly explainSheetTermEmpty: string;
  /** date-header 일진, date-block 일진, saju-pillars, luck-pillar, manse-table: 간지를 한자와 독음으로 보이거나 스크린리더가 독음으로 읽는 자리 */
  readonly ganjiReading: (values: { stem: string; branch: string }) => string;
  /** date-header 일진, date-block 일진, saju-pillars, luck-pillar, manse-table: 간지를 한자와 독음으로 보이거나 스크린리더가 독음으로 읽는 자리 */
  readonly ganjiReadingSuffix: (values: { reading: string }) => string;
  /** 가이드 질문 카드(guide-question-card)의 스크린리더 문구: 카드 묶음 이름(a11y.label), 일기를 쓴 뒤 상태 알림(stateAnnounced)(#153) */
  readonly todayGuideLabel: string;
  /** 가이드 질문 카드(guide-question-card)의 스크린리더 문구: 카드 묶음 이름(a11y.label), 일기를 쓴 뒤 상태 알림(stateAnnounced)(#153) */
  readonly todayGuideWritten: string;
  /** 가이드 질문 카드(guide-question-card) 위 작은 머리글(#153) */
  readonly todayGuideEyebrow: string;
  /** text-field focused의 키보드 위 내리기 원형 버튼(keyboardDismiss, caret-down)의 스크린리더 이름. 입력칸에 초점이 있는 동안만 보입니다(DS1 V68, #807) */
  readonly keyboardDismiss: string;
  /** 약관과 정책 화면(legal): 문서 줄 이름 */
  readonly legalTermsLabel: string;
  /** 약관과 정책 화면(legal): 문서 줄 이름 */
  readonly legalPrivacyLabel: string;
  /** 약관과 정책 화면(legal): 문서 줄 이름 */
  readonly legalLicensesLabel: string;
  /** 로그인 수단 화면(login-methods) social-login-button connected 상태: 제공자 이름과 연결됨 표시, 떼기 스크린리더 힌트(design V39). 연결하지 않은 수단은 로그인 라벨(ui.login.provider)을 그대로 씁니다 */
  readonly loginProviderKakao: string;
  /** 로그인 수단 화면(login-methods) social-login-button connected 상태: 제공자 이름과 연결됨 표시, 떼기 스크린리더 힌트(design V39). 연결하지 않은 수단은 로그인 라벨(ui.login.provider)을 그대로 씁니다 */
  readonly loginProviderLine: string;
  /** 로그인 수단 화면(login-methods) social-login-button connected 상태: 제공자 이름과 연결됨 표시, 떼기 스크린리더 힌트(design V39). 연결하지 않은 수단은 로그인 라벨(ui.login.provider)을 그대로 씁니다 */
  readonly loginProviderGoogle: string;
  /** 로그인 수단 화면(login-methods) social-login-button connected 상태: 제공자 이름과 연결됨 표시, 떼기 스크린리더 힌트(design V39). 연결하지 않은 수단은 로그인 라벨(ui.login.provider)을 그대로 씁니다 */
  readonly loginProviderApple: string;
  /** 로그인 수단 화면(login-methods) social-login-button connected 상태: 제공자 이름과 연결됨 표시, 떼기 스크린리더 힌트(design V39). 연결하지 않은 수단은 로그인 라벨(ui.login.provider)을 그대로 씁니다 */
  readonly loginMethodsRowConnected: string;
  /** 로그인 수단 화면(login-methods) social-login-button connected 상태: 제공자 이름과 연결됨 표시, 떼기 스크린리더 힌트(design V39). 연결하지 않은 수단은 로그인 라벨(ui.login.provider)을 그대로 씁니다 */
  readonly loginMethodsRowUnlink: string;
  /** 로그인 화면 오류 상태: 로그인 창을 닫음, Android Apple 웹 로그인 복귀 실패 */
  readonly loginCancelled: string;
  /** 로그인 화면 오류 상태: 로그인 창을 닫음, Android Apple 웹 로그인 복귀 실패 */
  readonly appleWebErrorStateMismatch: string;
  /** 로그인 화면 오류 상태: 로그인 창을 닫음, Android Apple 웹 로그인 복귀 실패 */
  readonly appleWebErrorCancelled: string;
  /** 로그인 화면 오류 상태: 로그인 창을 닫음, Android Apple 웹 로그인 복귀 실패 */
  readonly appleWebErrorOther: string;
  /** 소셜 로그인 버튼 글자. 제공자 가이드 문구를 그대로 씁니다(카카오 로그인 디자인 가이드, Sign in with Apple HIG, LINE Login button design guidelines, Sign in with Google branding guidelines) */
  readonly loginKakaoLabel: string;
  /** 소셜 로그인 버튼 글자. 제공자 가이드 문구를 그대로 씁니다(카카오 로그인 디자인 가이드, Sign in with Apple HIG, LINE Login button design guidelines, Sign in with Google branding guidelines) */
  readonly loginAppleLabel: string;
  /** 소셜 로그인 버튼 글자. 제공자 가이드 문구를 그대로 씁니다(카카오 로그인 디자인 가이드, Sign in with Apple HIG, LINE Login button design guidelines, Sign in with Google branding guidelines) */
  readonly loginLineLabel: string;
  /** 소셜 로그인 버튼 글자. 제공자 가이드 문구를 그대로 씁니다(카카오 로그인 디자인 가이드, Sign in with Apple HIG, LINE Login button design guidelines, Sign in with Google branding guidelines) */
  readonly loginGoogleLabel: string;
  /** 오늘 화면(today): lucky-card 칩의 스크린리더 항목 이름(이름 다음에 값을 읽음)과 행운 색 두 칸 알약의 칸 순서(D119, design V114 `pairLabel`) */
  readonly todayLuckyColorName: string;
  /** 오늘 화면(today): lucky-card 칩의 스크린리더 항목 이름(이름 다음에 값을 읽음)과 행운 색 두 칸 알약의 칸 순서(D119, design V114 `pairLabel`) */
  readonly todayLuckyDirectionName: string;
  /** 오늘 화면(today): lucky-card 칩의 스크린리더 항목 이름(이름 다음에 값을 읽음)과 행운 색 두 칸 알약의 칸 순서(D119, design V114 `pairLabel`) */
  readonly todayLuckyNumberName: string;
  /** 오늘 화면(today): lucky-card 칩의 스크린리더 항목 이름(이름 다음에 값을 읽음)과 행운 색 두 칸 알약의 칸 순서(D119, design V114 `pairLabel`) */
  readonly todayLuckyTimeName: string;
  /** 오늘 화면(today): lucky-card 칩의 스크린리더 항목 이름(이름 다음에 값을 읽음)과 행운 색 두 칸 알약의 칸 순서(D119, design V114 `pairLabel`) */
  readonly todayLuckyPairPosition: (values: { index: number; total: number }) => string;
  /** 나 탭 명리일기 회고 카드의 낱말: 28px 숫자 옆 편수 단위, 날의 성격 막대 머리, 자주 붙은 태그 머리(DS1 V76, D77 ② IA 밖) */
  readonly mySajuRecordCountUnit: (values: { count: number }) => string;
  /** 나 탭 명리일기 회고 카드의 낱말: 28px 숫자 옆 편수 단위, 날의 성격 막대 머리, 자주 붙은 태그 머리(DS1 V76, D77 ② IA 밖) */
  readonly mySajuRecordDayKindHead: string;
  /** 나 탭 명리일기 회고 카드의 낱말: 28px 숫자 옆 편수 단위, 날의 성격 막대 머리, 자주 붙은 태그 머리(DS1 V76, D77 ② IA 밖) */
  readonly mySajuRecordTagHead: string;
  /** 앱 바 뒤로 버튼과 시트 바깥 덮개의 스크린리더 이름 */
  readonly appBarBack: string;
  /** 앱 바 뒤로 버튼과 시트 바깥 덮개의 스크린리더 이름 */
  readonly sheetDismiss: string;
  /** 탭 바의 탭 이름 */
  readonly tabToday: string;
  /** 탭 바의 탭 이름 */
  readonly tabCalendar: string;
  /** 탭 바의 탭 이름 */
  readonly tabDiary: string;
  /** 탭 바의 탭 이름 */
  readonly tabMe: string;
  /** 날짜·시간 휠 칸의 글자(연·월·일·시·분, 오전·오후, 윤달 월) */
  readonly datePickerYearItem: (values: { year: number }) => string;
  /** 날짜·시간 휠 칸의 글자(연·월·일·시·분, 오전·오후, 윤달 월) */
  readonly datePickerMonthItem: (values: { month: number }) => string;
  /** 날짜·시간 휠 칸의 글자(연·월·일·시·분, 오전·오후, 윤달 월) */
  readonly datePickerDayItem: (values: { day: number }) => string;
  /** 날짜·시간 휠 칸의 글자(연·월·일·시·분, 오전·오후, 윤달 월) */
  readonly timePickerHourItem: (values: { hour: number }) => string;
  /** 날짜·시간 휠 칸의 글자(연·월·일·시·분, 오전·오후, 윤달 월) */
  readonly timePickerMinuteItem: (values: { minute: string }) => string;
  /** 날짜·시간 휠 칸의 글자(연·월·일·시·분, 오전·오후, 윤달 월) */
  readonly timePickerAm: string;
  /** 날짜·시간 휠 칸의 글자(연·월·일·시·분, 오전·오후, 윤달 월) */
  readonly timePickerPm: string;
  /** 날짜·시간 휠 칸의 글자(연·월·일·시·분, 오전·오후, 윤달 월) */
  readonly datePickerLeapMonthValue: (values: { month: number }) => string;
  /** 날짜·시간 휠의 스크린리더 이름 */
  readonly datePickerYearLabel: string;
  /** 날짜·시간 휠의 스크린리더 이름 */
  readonly datePickerMonthLabel: string;
  /** 날짜·시간 휠의 스크린리더 이름 */
  readonly datePickerDayLabel: string;
  /** 날짜·시간 휠의 스크린리더 이름 */
  readonly timePickerMeridiemLabel: string;
  /** 날짜·시간 휠의 스크린리더 이름 */
  readonly timePickerHourLabel: string;
  /** 날짜·시간 휠의 스크린리더 이름 */
  readonly timePickerMinuteLabel: string;
  /** 정보 수정 화면(profile-edit): 출생지를 묻지 않았거나 건너뛰었을 때 출생지 줄의 값 */
  readonly profileEditBirthplaceKorea: string;
  /** 구매 내역 화면(purchase-history) purchase-row: 구매일과 사용 기간 줄 */
  readonly purchaseMetaPurchased: (values: { date: string }) => string;
  /** 구매 내역 화면(purchase-history) purchase-row: 구매일과 사용 기간 줄 */
  readonly purchaseMetaPeriod: (values: { start: string; end: string }) => string;
  /** 구매 내역 화면(purchase-history) purchase-row: 상품 이름. 상품 종류마다 키 하나이고 app이 상품 id를 이 키에 잇습니다(상품 id는 저장소에 두지 않음, server S89). 키가 없는 상품은 스토어의 현지화된 이름을 씁니다(D88 ②) */
  readonly purchaseProductAdFreeMonth: string;
  /** 구매 내역 화면(purchase-history) purchase-row: 상태 낱말(기간권). `Active`는 광고 제거 화면 offer-card 이용 중 표시에도 씀 */
  readonly purchaseStatusActive: string;
  /** 구매 내역 화면(purchase-history) purchase-row: 상태 낱말(기간권). `Active`는 광고 제거 화면 offer-card 이용 중 표시에도 씀 */
  readonly purchaseStatusPending: string;
  /** 구매 내역 화면(purchase-history) purchase-row: 상태 낱말(기간권). `Active`는 광고 제거 화면 offer-card 이용 중 표시에도 씀 */
  readonly purchaseStatusExpired: string;
  /** 구매 내역 화면(purchase-history) purchase-row: 상태 낱말(기간권). `Active`는 광고 제거 화면 offer-card 이용 중 표시에도 씀 */
  readonly purchaseStatusRefunded: string;
  /** 사주 표 화면(saju-chart): 위쪽 segmented 두 칸(원국표, 오행 분포, 용신 판정 근거 / 만세력 표, 대운, 세운) */
  readonly sajuChartTabNatal: string;
  /** 사주 표 화면(saju-chart): 위쪽 segmented 두 칸(원국표, 오행 분포, 용신 판정 근거 / 만세력 표, 대운, 세운) */
  readonly sajuChartTabLuck: string;
  /** saju-pillars, manse-table, daeun-table, ohaeng-bar: 스크린리더 표 이름과 항목 */
  readonly sajuPillarsTableLabel: string;
  /** saju-pillars, manse-table, daeun-table, ohaeng-bar: 스크린리더 표 이름과 항목 */
  readonly manseTableLabel: string;
  /** saju-pillars, manse-table, daeun-table, ohaeng-bar: 스크린리더 표 이름과 항목 */
  readonly daeunTableLabel: (values: { age: number }) => string;
  /** saju-pillars, manse-table, daeun-table, ohaeng-bar: 스크린리더 표 이름과 항목 */
  readonly luckYearLabel: (values: { year: number }) => string;
  /** saju-pillars, manse-table, daeun-table, ohaeng-bar: 스크린리더 표 이름과 항목 */
  readonly ohaengBarItem: (values: { element: string; weight: string }) => string;
  /** saju-pillars, manse-table, daeun-table, ohaeng-bar: 스크린리더 표 이름과 항목 */
  readonly bandTableEmptyCell: string;
  /** saju-pillars, manse-table: 열 머리(시주, 일주, 월주, 연주), 행 머리(지장간, 12운성, 신살), 일주 천간 위 일간 라벨 */
  readonly sajuPillarHour: string;
  /** saju-pillars, manse-table: 열 머리(시주, 일주, 월주, 연주), 행 머리(지장간, 12운성, 신살), 일주 천간 위 일간 라벨 */
  readonly sajuPillarDay: string;
  /** saju-pillars, manse-table: 열 머리(시주, 일주, 월주, 연주), 행 머리(지장간, 12운성, 신살), 일주 천간 위 일간 라벨 */
  readonly sajuPillarMonth: string;
  /** saju-pillars, manse-table: 열 머리(시주, 일주, 월주, 연주), 행 머리(지장간, 12운성, 신살), 일주 천간 위 일간 라벨 */
  readonly sajuPillarYear: string;
  /** saju-pillars, manse-table: 열 머리(시주, 일주, 월주, 연주), 행 머리(지장간, 12운성, 신살), 일주 천간 위 일간 라벨 */
  readonly sajuPillarDayMaster: string;
  /** saju-pillars, manse-table: 열 머리(시주, 일주, 월주, 연주), 행 머리(지장간, 12운성, 신살), 일주 천간 위 일간 라벨 */
  readonly manseRowHiddenStems: string;
  /** saju-pillars, manse-table: 열 머리(시주, 일주, 월주, 연주), 행 머리(지장간, 12운성, 신살), 일주 천간 위 일간 라벨 */
  readonly manseRowTwelveStages: string;
  /** saju-pillars, manse-table: 열 머리(시주, 일주, 월주, 연주), 행 머리(지장간, 12운성, 신살), 일주 천간 위 일간 라벨 */
  readonly manseRowShinsal: string;
  /** 나 탭 대운, 세운 줄(luck-pillar compact)의 기간. 대운은 나이 범위와 연도 범위, 세운은 연도와 나이(DS1 V77, D77 ② IA 밖) */
  readonly luckDaeunAgeRange: (values: { startAge: number; endAge: number }) => string;
  /** 나 탭 대운, 세운 줄(luck-pillar compact)의 기간. 대운은 나이 범위와 연도 범위, 세운은 연도와 나이(DS1 V77, D77 ② IA 밖) */
  readonly luckDaeunYearRange: (values: { startYear: number; endYear: number }) => string;
  /** 나 탭 대운, 세운 줄(luck-pillar compact)의 기간. 대운은 나이 범위와 연도 범위, 세운은 연도와 나이(DS1 V77, D77 ② IA 밖) */
  readonly luckSeunYear: (values: { year: number }) => string;
  /** 나 탭 대운, 세운 줄(luck-pillar compact)의 기간. 대운은 나이 범위와 연도 범위, 세운은 연도와 나이(DS1 V77, D77 ② IA 밖) */
  readonly luckSeunAge: (values: { age: number }) => string;
  /** 12운성 설명 시트의 12단계 띠(stage-strip)에서 내 네 자리 위 원 18 안 기둥 한 글자(DS1 V91, D77 ② IA 밖) */
  readonly sajuStageMarkerHour: string;
  /** 12운성 설명 시트의 12단계 띠(stage-strip)에서 내 네 자리 위 원 18 안 기둥 한 글자(DS1 V91, D77 ② IA 밖) */
  readonly sajuStageMarkerDay: string;
  /** 12운성 설명 시트의 12단계 띠(stage-strip)에서 내 네 자리 위 원 18 안 기둥 한 글자(DS1 V91, D77 ② IA 밖) */
  readonly sajuStageMarkerMonth: string;
  /** 12운성 설명 시트의 12단계 띠(stage-strip)에서 내 네 자리 위 원 18 안 기둥 한 글자(DS1 V91, D77 ② IA 밖) */
  readonly sajuStageMarkerYear: string;
  /** saju-pillars, daeun-table: 칸 꼬리표(일간 칸의 나, 지금 대운, 올해 세운) */
  readonly sajuTagMe: string;
  /** saju-pillars, daeun-table: 칸 꼬리표(일간 칸의 나, 지금 대운, 올해 세운) */
  readonly daeunTagNow: string;
  /** saju-pillars, daeun-table: 칸 꼬리표(일간 칸의 나, 지금 대운, 올해 세운) */
  readonly seunTagThisYear: string;
  /** 설정 화면(settings) settings-row: 로그인 수단 화면으로 가는 줄 이름 */
  readonly settingsLoginMethodsLabel: string;
  /** 설정 화면(settings): settings-row 줄 이름(알림 시각, 언어, 문의하기, 로그아웃)과 알림을 끈 값 */
  readonly settingsNotifyLabel: string;
  /** 설정 화면(settings): settings-row 줄 이름(알림 시각, 언어, 문의하기, 로그아웃)과 알림을 끈 값 */
  readonly settingsNotifyOff: string;
  /** 설정 화면(settings): settings-row 줄 이름(알림 시각, 언어, 문의하기, 로그아웃)과 알림을 끈 값 */
  readonly settingsLanguageLabel: string;
  /** 설정 화면(settings): settings-row 줄 이름(알림 시각, 언어, 문의하기, 로그아웃)과 알림을 끈 값 */
  readonly settingsContactLabel: string;
  /** 설정 화면(settings): settings-row 줄 이름(알림 시각, 언어, 문의하기, 로그아웃)과 알림을 끈 값 */
  readonly settingsLogoutLabel: string;
  /** 공유 미리보기 화면(share-preview): 이미지 미리보기와 비율 선택 묶음의 스크린리더 이름 */
  readonly shareImageSemantics: string;
  /** 공유 미리보기 화면(share-preview): 이미지 미리보기와 비율 선택 묶음의 스크린리더 이름 */
  readonly sharePreviewRatioGroup: string;
  /** 아래 '붙는 신살'의 풀이 시트(explain-sheet, 원국 `term.shinsal.*`)와 사주 기운 시트(tag-sheet, 오늘 태그 `term.tag.*`)에서 뜻 바로 아래 뉴트럴 상자 한두 줄(D124 ⑦, design V120, IA 밖) */
  readonly shinsalWeighingNote: string;
  /** iOS 사진 권한 시스템 창의 본문. 제목과 버튼은 iOS가 정합니다. 접근 권한 창은 지금 앱에서 띄우지 않지만 App Store 심사에 필요합니다 */
  readonly iosPhotoLibraryUsageDescription: string;
  /** iOS 사진 권한 시스템 창의 본문. 제목과 버튼은 iOS가 정합니다. 접근 권한 창은 지금 앱에서 띄우지 않지만 App Store 심사에 필요합니다 */
  readonly iosPhotoLibraryAddUsageDescription: string;
  /** iOS 앱 추적 투명성(ATT) 시스템 창의 본문. 제목과 버튼은 iOS가 정하고, UMP IDFA 안내 다음에 나옵니다 */
  readonly iosTrackingUsageDescription: string;
  /** 사주 기운 시트 문장 목록(tag-sentence-list) 줄 왼쪽 52px 이름 칸. 칸 안에서 줄바꿈합니다(DS1 V79, D77 ② IA 밖) */
  readonly tagSheetSentenceKindFortune: string;
  /** 사주 기운 시트 문장 목록(tag-sentence-list) 줄 왼쪽 52px 이름 칸. 칸 안에서 줄바꿈합니다(DS1 V79, D77 ② IA 밖) */
  readonly tagSheetSentenceKindGuide: string;
  /** welcome.concept.body: 앱이 해주는 일 설명 */
  readonly welcomeConceptBody: string;
  /** welcome.concept.head: 컨셉 한 문장 */
  readonly welcomeConceptHead: string;
  /** welcome.cta.signin: 이미 계정이 있어요 버튼 */
  readonly welcomeCtaSignin: string;
  /** welcome.cta.start: 시작하기 버튼 */
  readonly welcomeCtaStart: string;
  /** glossary.value_name: branch.ja */
  readonly branchJa: string;
  /** glossary.value_name: branch.chuk */
  readonly branchChuk: string;
  /** glossary.value_name: branch.in */
  readonly branchIn: string;
  /** glossary.value_name: branch.myo */
  readonly branchMyo: string;
  /** glossary.value_name: branch.jin */
  readonly branchJin: string;
  /** glossary.value_name: branch.sa */
  readonly branchSa: string;
  /** glossary.value_name: branch.o */
  readonly branchO: string;
  /** glossary.value_name: branch.mi */
  readonly branchMi: string;
  /** glossary.value_name: branch.shin */
  readonly branchShin: string;
  /** glossary.value_name: branch.yu */
  readonly branchYu: string;
  /** glossary.value_name: branch.sul */
  readonly branchSul: string;
  /** glossary.value_name: branch.hae */
  readonly branchHae: string;
  /** glossary.value_name: stem_reading.gap */
  readonly stemReadingGap: string;
  /** glossary.value_name: stem_reading.eul */
  readonly stemReadingEul: string;
  /** glossary.value_name: stem_reading.byeong */
  readonly stemReadingByeong: string;
  /** glossary.value_name: stem_reading.jeong */
  readonly stemReadingJeong: string;
  /** glossary.value_name: stem_reading.mu */
  readonly stemReadingMu: string;
  /** glossary.value_name: stem_reading.gi */
  readonly stemReadingGi: string;
  /** glossary.value_name: stem_reading.gyeong */
  readonly stemReadingGyeong: string;
  /** glossary.value_name: stem_reading.sin */
  readonly stemReadingSin: string;
  /** glossary.value_name: stem_reading.im */
  readonly stemReadingIm: string;
  /** glossary.value_name: stem_reading.gye */
  readonly stemReadingGye: string;
  /** glossary.value_name: branch_reading.ja */
  readonly branchReadingJa: string;
  /** glossary.value_name: branch_reading.chuk */
  readonly branchReadingChuk: string;
  /** glossary.value_name: branch_reading.in */
  readonly branchReadingIn: string;
  /** glossary.value_name: branch_reading.myo */
  readonly branchReadingMyo: string;
  /** glossary.value_name: branch_reading.jin */
  readonly branchReadingJin: string;
  /** glossary.value_name: branch_reading.sa */
  readonly branchReadingSa: string;
  /** glossary.value_name: branch_reading.o */
  readonly branchReadingO: string;
  /** glossary.value_name: branch_reading.mi */
  readonly branchReadingMi: string;
  /** glossary.value_name: branch_reading.shin */
  readonly branchReadingShin: string;
  /** glossary.value_name: branch_reading.yu */
  readonly branchReadingYu: string;
  /** glossary.value_name: branch_reading.sul */
  readonly branchReadingSul: string;
  /** glossary.value_name: branch_reading.hae */
  readonly branchReadingHae: string;
  /** glossary.value_name: direction8.n */
  readonly direction8N: string;
  /** glossary.value_name: direction8.ne */
  readonly direction8Ne: string;
  /** glossary.value_name: direction8.e */
  readonly direction8E: string;
  /** glossary.value_name: direction8.se */
  readonly direction8Se: string;
  /** glossary.value_name: direction8.s */
  readonly direction8S: string;
  /** glossary.value_name: direction8.sw */
  readonly direction8Sw: string;
  /** glossary.value_name: direction8.w */
  readonly direction8W: string;
  /** glossary.value_name: direction8.nw */
  readonly direction8Nw: string;
  /** glossary.value_name: day_kind.gwiin_day */
  readonly dayKindGwiinDay: string;
  /** glossary.value_name: day_kind.yongsin_day */
  readonly dayKindYongsinDay: string;
  /** glossary.value_name: day_kind.gisin_day */
  readonly dayKindGisinDay: string;
  /** glossary.value_name: day_kind.ordinary_day */
  readonly dayKindOrdinaryDay: string;
}
