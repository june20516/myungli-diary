import 'dart:async';
import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:myungli_diary/core/api/api_providers.dart';
import 'package:myungli_diary/core/api/app_error.dart';
import 'package:myungli_diary/core/api/gen/api/default_api.dart';
import 'package:myungli_diary/core/api/gen/model/refresh_request.dart';
import 'package:myungli_diary/core/api/interceptors/auth.dart';
import 'package:myungli_diary/core/platform/crash_reporter.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/core/storage/secure_store.dart';

/// 로그아웃 때 server에서 폐기하지 못한 refresh token을 남겨 두고 다음 실행 때 먼저
/// 폐기합니다(D157 ④, AQ4-A2 ②).
///
/// server는 `logout`으로 그 세션의 기기를 끄므로, 오프라인에서 로그아웃하면 다음 온라인
/// 실행까지 이전 계정의 알림이 올 수 있습니다. 이 틈을 줄이려고 폐기에 실패한 토큰을 보안
/// 저장소에 남기고, 다음 실행의 진입 계산 앞에서 [revokeAll]로 폐기합니다.
///
/// `logout`은 bearer 계정의 토큰만 폐기하므로(다른 계정이면 아무것도 하지 않고 204), 남긴
/// 토큰으로 `refresh`를 먼저 불러 그 계정의 access token과 새 refresh token을 받고 그 쌍으로
/// `logout`합니다(새 refresh token도 같은 family라 함께 폐기됨). 요청은 인증 interceptor를
/// 건너뛰어 지금 로그인한 계정의 토큰과 섞이지 않습니다.
///
/// 다시 시도할 가치가 있는 실패(오프라인, 시간 초과, 500, 502, 503, 504)만 남깁니다. 4xx(이미 쓸 수 없는
/// 세션, 예 `auth.refresh_invalid`)는 버립니다.
final class PendingRevocations {
  /// [_store]에 대기 토큰을 두고 [_api]로 폐기합니다.
  new(this._store, this._api, this._reporter);

  static const _key = 'auth.pendingRevoke';

  /// 남겨 둘 대기 토큰의 최대 수. 오프라인 로그아웃이 쌓여도 저장소가 늘지 않게 오래된 것부터
  /// 버립니다(버린 토큰은 server 만료로 끝남).
  static const maxPending = 5;

  final SecureStore _store;
  final DefaultApi _api;
  final CrashReporter _reporter;

  /// 폐기에 실패한 [refreshToken]을 대기로 남길지 [error]로 판단해 남깁니다. 던지지 않습니다.
  Future<void> recordIfRetryable(String refreshToken, Object error) async {
    if (!isRetryable(error)) return;
    try {
      final tokens = await _read();
      if (tokens.contains(refreshToken)) return;
      await _write([...tokens, refreshToken]);
    } on Object catch (error, stack) {
      _reporter.record(CrashSummary.from(error), stack);
    }
  }

  Future<void>? _revoking;

  /// 남은 토큰을 모두 폐기합니다. 다시 시도할 실패면 그 토큰(받은 새 토큰)을 남깁니다.
  /// 던지지 않습니다. 진행 중이면 그 시도를 돌려줍니다.
  Future<void> revokeAll() =>
      _revoking ??= _revokeAll().whenComplete(() => _revoking = null);

  Future<void> _revokeAll() async {
    try {
      final tokens = await _read();
      if (tokens.isEmpty) return;
      final remaining = <String>[];
      for (final token in tokens) {
        final left = await _revoke(token);
        if (left != null) remaining.add(left);
      }
      await _write(remaining);
    } on Object catch (error, stack) {
      _reporter.record(CrashSummary.from(error), stack);
    }
  }

  /// [token]을 폐기합니다. 다시 시도해야 하면 남길 토큰을, 끝났으면 null을 돌려줍니다.
  Future<String?> _revoke(String token) async {
    final String accessToken;
    final String refreshToken;
    try {
      final pair = (await _api.refreshToken(
        refreshRequest: RefreshRequest(refreshToken: token),
        extra: {skipAuthExtra: true},
      )).data;
      if (pair == null) return null;
      accessToken = pair.accessToken;
      refreshToken = pair.refreshToken;
    } on Object catch (error) {
      return isRetryable(error) ? token : null;
    }
    try {
      await _api.logout(
        refreshRequest: RefreshRequest(refreshToken: refreshToken),
        headers: {'Authorization': 'Bearer $accessToken'},
        extra: {skipAuthExtra: true},
      );
      return null;
    } on Object catch (error) {
      // refresh가 이전 토큰을 돌렸으므로 다시 시도할 때는 새 토큰을 씁니다.
      return isRetryable(error) ? refreshToken : null;
    }
  }

  Future<List<String>> _read() async {
    final raw = await _store.read(_key);
    if (raw == null) return const [];
    final decoded = jsonDecode(raw);
    return decoded is List ? decoded.whereType<String>().toList() : const [];
  }

  Future<void> _write(List<String> tokens) async {
    if (tokens.isEmpty) {
      await _store.delete(_key);
      return;
    }
    final kept = tokens.length > maxPending
        ? tokens.sublist(tokens.length - maxPending)
        : tokens;
    await _store.write(_key, jsonEncode(kept));
  }
}

/// 다시 시도해 나아질 수 있는 server 상태. 501(구현 없음)처럼 다시 보내도 같은 것은 뺍니다.
const _retryableStatuses = {500, 502, 503, 504};

/// 다시 시도할 가치가 있는 실패인지(오프라인, 시간 초과, [_retryableStatuses]).
bool isRetryable(Object error) {
  final appError = switch (error) {
    DioException() => appErrorFrom(error),
    AppError() => error,
    _ => null,
  };
  return switch (appError) {
    OfflineError() || TimeoutError() => true,
    ProblemError(:final status) => _retryableStatuses.contains(status),
    UnexpectedError(:final cause) =>
      cause is DioException &&
          _retryableStatuses.contains(cause.response?.statusCode),
    _ => false,
  };
}

/// 로그아웃 해제 대기.
final pendingRevocationsProvider = Provider<PendingRevocations>(
  (ref) => PendingRevocations(
    ref.watch(secureStoreProvider),
    ref.watch(restClientProvider),
    ref.watch(crashReporterProvider),
  ),
);
