import 'package:myungli_diary/app/entry/pending_revocations.dart';
import 'package:myungli_diary/core/api/gen/api/default_api.dart';
import 'package:myungli_diary/core/api/gen/model/refresh_request.dart';
import 'package:myungli_diary/core/api/interceptors/auth.dart';
import 'package:myungli_diary/core/api/token_store.dart';

/// server에 refresh token 폐기(`logout`)를 시도한 뒤 로컬에서 로그아웃합니다.
///
/// 자발적 로그아웃(계획 6의 설정)이 이 함수를 거칩니다. server 호출은 best-effort라
/// 실패해도 로컬 로그아웃([TokenStore.signOut])은 반드시 합니다. 그 `signedOut` 이벤트를
/// 받아 로컬 정리(`SignOutCleaner`), 외부 SDK 연결 해제(`AccountLinker`), 진입 재계산이
/// 돕니다.
///
/// server가 이미 거부한 토큰(refresh 거부, `getMe` 401)에는 폐기할 것이 없으므로
/// [TokenStore.signOut]을 바로 씁니다.
///
/// 알림 기기 해제([releaseDevice], 던지지 않음)는 server 로그아웃 **전에** 부릅니다. 해제는
/// bearer 요청이라 토큰을 폐기한 뒤에는 보낼 수 없습니다(계약 `deleteDevice`, #347 ②).
///
/// server 폐기가 통신 실패로 끝나면 그 토큰을 [pending]에 남겨 다음 실행 때 먼저 폐기합니다
/// (D157 ④, AQ4-A2 ②).
Future<void> revokeAndSignOut({
  required DefaultApi api,
  required TokenStore tokens,
  required Future<void> Function() releaseDevice,
  PendingRevocations? pending,
}) async {
  await releaseDevice();
  await revokeStoredRefreshToken(api: api, tokens: tokens, pending: pending);
  // `logout`은 bearer 요청이라, access token이 만료됐고 refresh가 거부되면 interceptor가
  // 이미 로그아웃했을 수 있습니다. 그때 signedOut을 두 번 내지 않습니다.
  if (await _hasSessionOrUnknown(tokens)) {
    await tokens.signOut();
  }
}

/// 남은 토큰이 있는지. 저장소를 읽지 못하면 지우는 쪽(true)으로 봅니다.
Future<bool> _hasSessionOrUnknown(TokenStore tokens) async {
  try {
    return await tokens.hasSession();
  } on Object {
    return true;
  }
}

/// 저장된 refresh token의 server 폐기(`logout`)만 시도합니다. 로컬 토큰과 이벤트는 건드리지 않습니다.
///
/// 새 로그인이 이전 세션의 토큰을 덮어쓰기 전에 씁니다. 실패해도 server의 refresh token은
/// 만료로 끝나므로 오류를 삼킵니다.
///
/// [recoverAuth]가 false면 access token 만료 때의 refresh·로그아웃 처리를 거치지 않습니다
/// ([skipAuthRecoveryExtra]). 새 로그인 직전처럼 이 요청의 실패가 로컬 세션을 지우면 안 될 때 씁니다.
///
/// 다시 시도할 실패(오프라인 등)면 토큰을 [pending]에 남겨 다음 실행 때 먼저 폐기합니다.
Future<void> revokeStoredRefreshToken({
  required DefaultApi api,
  required TokenStore tokens,
  bool recoverAuth = true,
  PendingRevocations? pending,
}) async {
  String? refreshToken;
  try {
    refreshToken = await tokens.refreshToken();
    if (refreshToken != null) {
      await api.logout(
        refreshRequest: RefreshRequest(refreshToken: refreshToken),
        extra: recoverAuth ? null : {skipAuthRecoveryExtra: true},
      );
    }
  } on Object catch (error) {
    // 폐기에 실패해도 로컬 로그아웃이 우선입니다. 다시 시도할 실패면 다음 실행 때 폐기합니다.
    if (refreshToken != null) {
      await pending?.recordIfRetryable(refreshToken, error);
    }
  }
}
