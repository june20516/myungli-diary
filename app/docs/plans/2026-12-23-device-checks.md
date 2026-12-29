# 실기기에서 확인할 것과 남은 일

`app/CLAUDE.md`의 "다음 할 일"에 있던 목록을 옮긴 것입니다(#1751). 끝낸 줄은 지웁니다.
prod 빌드의 확인 목록은 [따로](2026-11-25-i3-prod-device-checklist.md) 있습니다.

RN 이전(#1770, D161) 뒤에는 Flutter에만 있는 항목이 필요 없어집니다. 그때 이 문서를 다시 고릅니다.

## 빌드와 도구
* 빌드 8 실기기에서 열림 테두리, 달력 탭 재선택(스크린리더 초점 포함), 근거 아이콘 자리를 확인합니다.
* Flutter 3.50.0(stable 2026-11-12)으로 올리기: `tool/golden_flutter_version`, 로컬 Flutter, `pubspec.lock`, golden을 한 PR에서(A144). 그 전까지 CI는 3.47.7로 고정입니다.
* drift #916(PR #993) 남은 사용자 확인: TalkBack이나 VoiceOver를 켜고 일기 쓰기 질문 떼기와 다시 붙이기에서 한 번만 읽히는지.
* DS1에서 남긴 원고 쪽 확인거리(`stage-strip` 읽기 연결의 "와", en 윤달 태그 대소문자, 세운 연도와 나이 배치, 그날 시트 내역 "지지합 / 합")는 PR #872 본문 "남은 것"에 있습니다.
* staging 광고(A106): staging release 실기기에서 모의 광고와 보상 열림 확인, iPhone 광고 실패 코드 확인.
* Crashlytics(A105): iOS는 dSYM 업로드만 했고 보고 시험은 하지 않았습니다(사용자 결정, 아이폰 연결 때 `CRASHLYTICS_SELF_TEST` release로 확인).
* 빌드 14의 실기기 확인 항목: 카카오, LINE, Apple 로그인 뒤 복귀, LINE 로그인(OkHttp 4)과 배너(Guava 33), 로그아웃 뒤 알림 없음, 계정 전환 뒤 이전 계정 일기 안 보임(#1345).

## 계획 7 A2 남은 것(#311, #387, #484)
[spec](../specs/2026-10-21-real-login-design.md)·[계획](../plans/2026-10-22-real-login.md) "진행 순서"의 A2 열대로 합니다.
* **실기기 확인 목록(spec §12):** 카카오톡 로그인·계정 로그인·각 취소, LINE 앱·웹 로그인(LINE 앱 없음)·취소, Google 계정 선택·취소와 두 번째 로그인에서 계정 선택이 다시 뜨는지, iOS Apple 로그인·취소, Android Auth Tab이 server 303을 받는지·안내 페이지 intent 복귀·앱이 내려간 뒤 복귀, `assetlinks.json` 검증(`adb shell pm get-app-links app.myungli.diary`), 붙이기·떼기·합치기(LINE·Google 허가는 제공자 쪽 연결 앱 목록에 남는 것이 맞음, D95). Auth Tab이 303을 받지 못하면 안내 페이지 intent 경로를 기본으로 할지 다시 판단하고 server와 문구는 Issue로 올립니다.
* **App Link(#311 ③):** 패키지 이름·서명 인증서 SHA-256 지문(release·Play App Signing)과 스토어 URL을 server에 알립니다(server `ANDROID_APP_PACKAGE`·`ANDROID_CERT_SHA256`·`ANDROID_STORE_URL`, #114에서 debug 지문만 알림).
* **광고(A99, #686):** 실기기에서 배너와 보상형 테스트 광고 확인(로그인 뒤 탭 루트, 근거 열람), SSV 끝까지 확인(staging server와 AdMob 콘솔 SSV 콜백 URL 등록 뒤), iOS ATT 실기기 확인(UMP 동의 창이 IDFA 안내 다음에 ATT를 물음, A101), UMP 동의 메시지(E16 뒤 콘솔 게시).
* **수익 쪽(spec §14, A98):** debug + staging으로 결제 흐름 끝까지 시험(server staging 결제와 Test Store 상품, #683, README "결제 시험"), iOS sandbox에서 `syncPurchasesForResult`가 Apple ID 로그인 창을 띄우는지(뜨면 지휘에 알림, #493), `Purchases.products()` 시간 한계(구매 내역 `loading` 길이도 같은 기준).
* **`AccountLinker`:** `logIn` 실패를 진입 계산·앱 재개마다 다시 시도하므로, 실제 SDK 오류 의미에 맞춰 재시도 간격과 반복 오류 보고 억제를 정합니다.
* **#603 아침 알림:** 교체 키(`tag`·`apns-collapse-id`)에 대한 server 답을 확인합니다.
* en 십성 이름으로 대운 라벨 두 줄 규칙을 실제 글자로 확인합니다.

## 출시 전(I4) 확인
* 실기기에서 iOS 백업 제외(설정 > iCloud > 저장 공간에 DB가 잡히지 않는지)와 기기 이전 뒤 로그아웃 상태로 시작하는지 확인합니다(기반은 빌드·단위 테스트까지만 확인).
* 글꼴 31M를 release 빌드 다운로드 크기로 보고 subset 여부 재판단. Pretendard 업스트림 저작권 고지(Inter·Source Han Sans·M PLUS 1p `NOTICE.txt`)가 법적으로 충분한지 라이선스 검토. Apple 로고 라이선스 검토도 출시 전에 마칩니다.
