/// 광고 동의 결과.
enum AdConsentResult {
  /// 맞춤 광고 가능.
  personalized,

  /// 비맞춤 광고만 가능.
  nonPersonalized,
}

/// 광고 동의(iOS ATT, 필요한 지역 UMP).
abstract interface class AdConsent {
  /// 앱 실행마다 광고를 보이기 전에 동의를 확인합니다(D157 ①).
  ///
  /// UMP를 먼저, 그다음 ATT 순서입니다. 거절이거나 오류면 예외 없이
  /// [AdConsentResult.nonPersonalized]를 돌려줍니다.
  ///
  /// 동의 창(UMP, iOS는 IDFA 안내와 ATT)이 뜰 때만 그 직전에 [beforeWindow]를 부르고 끝나기를
  /// 기다립니다. 스플래시 열림 애니메이션이 끝나 책을 거둔 뒤 창이 뜨게 합니다(D157 ⑦, V151).
  Future<AdConsentResult> gather({Future<void> Function()? beforeWindow});
}
