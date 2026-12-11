import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:myungli_diary/app/entry/pending_revocations.dart';
import 'package:myungli_diary/app/entry/sign_out.dart';
import 'package:myungli_diary/core/api/gen/api/default_api.dart';
import 'package:myungli_diary/core/api/gen/model/refresh_request.dart';
import 'package:myungli_diary/core/api/gen/model/token_pair.dart';
import 'package:myungli_diary/core/api/interceptors/auth.dart';
import 'package:myungli_diary/core/api/token_store.dart';
import 'package:myungli_diary/core/platform/fakes.dart';
import 'package:myungli_diary/core/storage/secure_store.dart';

DioException _offline() => DioException(
  requestOptions: RequestOptions(),
  type: DioExceptionType.connectionError,
);

DioException _status(int status) => DioException(
  requestOptions: RequestOptions(),
  type: DioExceptionType.badResponse,
  response: Response(
    requestOptions: RequestOptions(),
    statusCode: status,
    headers: Headers.fromMap({
      Headers.contentTypeHeader: ['application/problem+json'],
    }),
    data: {
      'type': 'about:blank',
      'title': 'x',
      'status': status,
      'code': status == 401 ? 'auth.refresh_invalid' : 'service.unavailable',
    },
  ),
);

/// `refresh`와 `logout`을 흉내 냅니다. refresh는 받은 토큰에 `-next`를 붙여 새 쌍을 줍니다.
final class _AuthApi implements DefaultApi {
  final refreshed = <String>[];
  final loggedOut = <({String refreshToken, String? bearer, Object? skip})>[];

  /// 있으면 refresh가 던집니다.
  DioException? refreshError;

  /// 있으면 logout이 던집니다.
  DioException? logoutError;

  @override
  Future<Response<TokenPair>> refreshToken({
    required RefreshRequest refreshRequest,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    refreshed.add(refreshRequest.refreshToken);
    if (refreshError != null) throw refreshError!;
    final token = refreshRequest.refreshToken;
    return Response(
      requestOptions: RequestOptions(),
      data: TokenPair(
        accessToken: 'access-of-$token',
        accessTokenExpiresAt: DateTime.utc(2030),
        refreshToken: '$token-next',
        refreshTokenExpiresAt: DateTime.utc(2031),
      ),
    );
  }

  @override
  Future<Response<void>> logout({
    required RefreshRequest refreshRequest,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    loggedOut.add((
      refreshToken: refreshRequest.refreshToken,
      bearer: headers?['Authorization'] as String?,
      skip: extra?[skipAuthExtra],
    ));
    if (logoutError != null) throw logoutError!;
    return Response(requestOptions: RequestOptions(), statusCode: 204);
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

void main() {
  late MemorySecureStore store;
  late _AuthApi api;
  late FakeCrashReporter reporter;
  late PendingRevocations pending;

  setUp(() {
    store = MemorySecureStore();
    api = _AuthApi();
    reporter = FakeCrashReporter();
    pending = PendingRevocations(store, api, reporter);
  });

  /// 남은 대기 토큰을 revokeAll로 다시 폐기해 보며 refresh에 넘어간 값으로 읽습니다.
  Future<List<String>> remaining() async {
    final probe = _AuthApi()..refreshError = _offline();
    await PendingRevocations(store, probe, reporter).revokeAll();
    return probe.refreshed;
  }

  group('recordIfRetryable', () {
    test('오프라인, 시간 초과, 5xx면 남깁니다', () async {
      await pending.recordIfRetryable('r1', _offline());
      await pending.recordIfRetryable(
        'r2',
        DioException(
          requestOptions: RequestOptions(),
          type: DioExceptionType.receiveTimeout,
        ),
      );
      await pending.recordIfRetryable('r3', _status(503));
      expect(await remaining(), ['r1', 'r2', 'r3']);
    });

    test('4xx(이미 쓸 수 없는 세션), 501, 예상 밖 오류는 남기지 않습니다', () async {
      await pending.recordIfRetryable('r0', _status(501));
      await pending.recordIfRetryable('r1', _status(401));
      await pending.recordIfRetryable('r2', StateError('x'));
      expect(await remaining(), isEmpty);
    });

    test('같은 토큰은 한 번만, 최대 개수를 넘으면 오래된 것부터 버립니다', () async {
      for (var i = 0; i < PendingRevocations.maxPending + 2; i++) {
        await pending.recordIfRetryable('r$i', _offline());
        await pending.recordIfRetryable('r$i', _offline());
      }
      expect(await remaining(), [
        for (var i = 2; i < PendingRevocations.maxPending + 2; i++) 'r$i',
      ]);
    });
  });

  group('revokeAll', () {
    test('그 토큰으로 refresh한 뒤 받은 쌍으로 logout하고 대기를 비웁니다', () async {
      await pending.recordIfRetryable('r1', _offline());
      await pending.revokeAll();
      expect(api.refreshed, ['r1']);
      expect(api.loggedOut.single.refreshToken, 'r1-next');
      expect(api.loggedOut.single.bearer, 'Bearer access-of-r1');
      // 지금 로그인한 계정의 토큰과 섞이지 않게 인증 interceptor를 건너뜁니다.
      expect(api.loggedOut.single.skip, isTrue);
      expect(await remaining(), isEmpty);
    });

    test('refresh가 401이면 이미 쓸 수 없는 세션이라 버립니다', () async {
      await pending.recordIfRetryable('r1', _offline());
      api.refreshError = _status(401);
      await pending.revokeAll();
      expect(api.loggedOut, isEmpty);
      expect(await remaining(), isEmpty);
    });

    test('refresh가 오프라인이면 그 토큰을 남깁니다', () async {
      await pending.recordIfRetryable('r1', _offline());
      api.refreshError = _offline();
      await pending.revokeAll();
      expect(await remaining(), ['r1']);
    });

    test('refresh 뒤 logout이 오프라인이면 새 refresh token을 남깁니다', () async {
      await pending.recordIfRetryable('r1', _offline());
      api.logoutError = _offline();
      await pending.revokeAll();
      expect(await remaining(), ['r1-next']);
    });

    test('남은 것이 없으면 요청하지 않습니다', () async {
      await pending.revokeAll();
      expect(api.refreshed, isEmpty);
      expect(reporter.errors, isEmpty);
    });
  });

  group('revokeAndSignOut', () {
    late TokenStore tokens;

    setUp(() async {
      tokens = TokenStore(MemorySecureStore());
      await tokens.save(
        TokenPair(
          accessToken: 'access',
          accessTokenExpiresAt: DateTime.utc(2030),
          refreshToken: 'refresh',
          refreshTokenExpiresAt: DateTime.utc(2031),
        ),
      );
    });

    tearDown(() => tokens.dispose());

    test('오프라인 로그아웃은 토큰을 대기로 남기고 로컬 로그아웃은 합니다(D157 ④)', () async {
      api.logoutError = _offline();
      await revokeAndSignOut(
        api: api,
        tokens: tokens,
        releaseDevice: () async {},
        pending: pending,
      );
      expect(await tokens.refreshToken(), isNull);
      expect(await remaining(), ['refresh']);
    });

    test('server 폐기가 성공하면 남기지 않습니다', () async {
      await revokeAndSignOut(
        api: api,
        tokens: tokens,
        releaseDevice: () async {},
        pending: pending,
      );
      expect(await remaining(), isEmpty);
    });
  });
}
