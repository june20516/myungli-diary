import 'dart:async';
import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:myungli_diary/core/api/api_providers.dart';
import 'package:myungli_diary/core/api/api_route.dart';
import 'package:myungli_diary/core/api/fake/fake_diary_store.dart';
import 'package:myungli_diary/core/api/fake/fake_identity_store.dart';
import 'package:myungli_diary/core/api/fake/fake_problem.dart';
import 'package:myungli_diary/core/api/fake/fake_schedule_store.dart';
import 'package:myungli_diary/core/api/fake/scenario.dart';
import 'package:myungli_diary/core/api/http_client.dart';
import 'package:myungli_diary/core/clock/clock.dart';

/// 현재 시나리오. 앱 시작 코드가 `loadScenarios`로 고른 값을 override합니다.
final scenarioProvider = Provider<Scenario>(
  (ref) => throw UnimplementedError('scenarioProvider를 override하세요.'),
);

/// fake 모드에서만 대역 interceptor를 돌려줍니다.
///
/// 연결: `fakeServerProvider.overrideWith(
///   (ref) => ref.watch(fakeServerInterceptorProvider))`.
final fakeServerInterceptorProvider = Provider<Interceptor?>((ref) {
  if (ref.watch(apiModeProvider) != ApiMode.fake) {
    return null;
  }
  return FakeServerInterceptor(
    scenario: ref.watch(scenarioProvider),
    bundle: rootBundle,
  );
});

const _problemType = 'https://api.myungli-diary.app/problems';
const _fakeTraceId = 'fake-server';

/// 요청을 `fixtures/<시나리오>/` JSON으로 답하는 대역 서버입니다.
///
/// 생성 클라이언트와 직렬화는 실제와 같이 거치고 네트워크 어댑터만 건너뜁니다.
/// fixture 찾는 순서: 매개변수 파일(`<operationId>__<값>.json`) → 기본 파일
/// (`<operationId>.json`)을 [Scenario.lineage] 시나리오마다 차례로 봅니다.
final class FakeServerInterceptor extends Interceptor {
  /// [scenario]의 fixture를 [bundle]에서 읽습니다.
  new({required this.scenario, required this.bundle});

  /// 시나리오.
  final Scenario scenario;

  /// fixture를 읽는 번들.
  final AssetBundle bundle;

  @override
  Future<void> onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    if (scenario.offline) {
      handler.reject(
        DioException.connectionError(
          requestOptions: options,
          reason: '대역 서버: ${scenario.id} 시나리오는 오프라인입니다.',
        ),
        true,
      );
      return;
    }
    if (scenario.delay > Duration.zero) {
      await Future<void>.delayed(scenario.delay);
    }
    final route = matchRoute(options.method, routePathOf(options));
    if (route == null) {
      _respond(
        options,
        handler,
        _problem(
          404,
          'route.not_found',
          'Route not found',
          '${options.method} ${routePathOf(options)}',
        ),
      );
      return;
    }
    _operationCounts[route.operationId] = callCountOf(route.operationId) + 1;
    _requestBodies.putIfAbsent(route.operationId, () => []).add(options.data);
    _requestHeaders.putIfAbsent(route.operationId, () => []).add({
      for (final entry in options.headers.entries)
        entry.key.toLowerCase(): '${entry.value}',
    });
    final path = routePathOf(options);
    final fixture = await _findFixture(route, path);
    final stored =
        await _answerFromScheduleStore(route, path, options, fixture) ??
        await _answerFromDiaryStore(route, path, options, fixture) ??
        await _answerFromIdentityStore(route, path, options, fixture) ??
        await _answerFromProfile(route, options, fixture) ??
        await _answerFromDevice(route, options, fixture);
    _respond(
      options,
      handler,
      stored ??
          fixture ??
          _problem(
            501,
            'not_implemented',
            'Not implemented',
            '${scenario.id} 시나리오에 ${route.operationId} fixture가 없습니다.',
          ),
    );
  }

  final _operationCounts = <String, int>{};

  /// [operationId]로 지금까지 들어온(오프라인이 아닌) 요청 수. 테스트용입니다.
  @visibleForTesting
  int callCountOf(String operationId) => _operationCounts[operationId] ?? 0;

  final _requestBodies = <String, List<Object?>>{};

  /// [operationId]로 들어온 요청 본문을 받은 순서대로 돌려줍니다. 테스트용입니다.
  @visibleForTesting
  List<Object?> requestBodiesOf(String operationId) =>
      List.unmodifiable(_requestBodies[operationId] ?? const []);

  final _requestHeaders = <String, List<Map<String, String>>>{};

  /// [operationId]로 들어온 요청 헤더를 받은 순서대로 돌려줍니다. 이름은 소문자입니다. 테스트용입니다.
  @visibleForTesting
  List<Map<String, String>> requestHeadersOf(String operationId) =>
      List.unmodifiable(_requestHeaders[operationId] ?? const []);

  Future<FakeScheduleStore>? _scheduleStore;

  /// 일정 operation이면 대역 일정 저장소로 답합니다. 그 밖의 operation이면 null입니다.
  ///
  /// 시나리오가 그 operation의 파일을 따로 두면(오류 시나리오) 파일이 우선이라 null을
  /// 돌려줍니다. `listSchedules` 파일은 200이면 저장소의 처음 목록이고, 그 밖의 status면
  /// 파일이 답합니다.
  Future<_Fixture?> _answerFromScheduleStore(
    ApiRoute route,
    String path,
    RequestOptions options,
    _Fixture? fixture,
  ) async {
    final operationId = route.operationId;
    if (!_scheduleOperations.contains(operationId)) {
      return null;
    }
    final fileWins = operationId == 'listSchedules'
        ? fixture != null && fixture.status != 200
        : fixture != null;
    if (fileWins) {
      return null;
    }
    final store = await (_scheduleStore ??= _loadScheduleStore());
    final id = route.pathParametersOf(path)?['id'];
    try {
      switch (operationId) {
        case 'listSchedules':
          final query = options.queryParameters;
          return _ok(200, store.list(from: query['from'], to: query['to']));
        case 'createSchedule':
          final schedule = store.create(
            options.data,
            idempotencyKey: _headerOf(options, 'idempotency-key'),
          );
          return _ok(
            201,
            schedule,
            headers: {'location': '/v1/schedules/${schedule['id']}'},
          );
        case 'updateSchedule':
          return _ok(200, store.update(id!, options.data));
        default:
          store.delete(id!);
          return const _Fixture(status: 204, headers: {}, body: null);
      }
    } on FakeProblem catch (problem) {
      return _problemOf(problem);
    }
  }

  /// 준비를 마친 일기 저장소. 준비 중인 Future는 캐시하지 않습니다: widget 테스트에서 가짜 시간
  /// 영역의 요청(앱 시작 때 오늘 일기 여부)이 만든 Future를 실제 시간 영역의 요청이 기다리면
  /// 끝나지 않습니다. 준비가 겹치면 먼저 끝난 저장소를 씁니다(준비 중에는 쓰기가 없음).
  FakeDiaryStore? _diaryStore;

  /// 일기 operation이면 대역 일기 저장소로 답합니다. 그 밖의 operation이면 null입니다.
  ///
  /// 시나리오가 오류 응답 파일을 두면(오류 시나리오) 파일이 우선이라 null입니다.
  /// `getDiaryStats`는 저장소의 살아 있는 일기로 셉니다(200 파일은 무시, 오류 파일은 우선).
  /// `fixtures/member/getDiaryStats.json`은 스키마 검증용이라 200에서는 쓰이지 않습니다.
  /// `listDiaries`·`getDiary` 파일의 200 응답은 저장소의 처음 상태이고, `getDiary`의 404
  /// 파일은 "기본은 없음"이라 저장소가 답합니다.
  Future<_Fixture?> _answerFromDiaryStore(
    ApiRoute route,
    String path,
    RequestOptions options,
    _Fixture? fixture,
  ) async {
    final operationId = route.operationId;
    if (!_diaryOperations.contains(operationId)) {
      return null;
    }
    final status = fixture?.status;
    final fileWins = switch (operationId) {
      'listDiaries' => status != null && status != 200,
      'getDiary' => status != null && status != 200 && status != 404,
      'getDiaryStats' => status != null && status != 200,
      _ => fixture != null,
    };
    if (fileWins) {
      return null;
    }
    final store = _diaryStore ?? (_diaryStore = await _loadDiaryStore());
    final id = route.pathParametersOf(path)?['id'];
    try {
      switch (operationId) {
        case 'listDiaries':
          final query = options.queryParameters;
          return _ok(
            200,
            store.list(
              from: query['from'],
              to: query['to'],
              tag: query['tag'],
              cursor: query['cursor'],
              limit: query['limit'],
            ),
          );
        case 'createDiary':
          final diary = store.create(
            options.data,
            idempotencyKey: _headerOf(options, 'idempotency-key'),
          );
          return _ok(
            201,
            diary,
            headers: {'location': '/v1/diaries/${diary['id']}'},
          );
        case 'getDiaryStats':
          return _ok(200, store.stats());
        case 'getDiary':
          return _ok(200, store.get(id!));
        case 'updateDiary':
          return _ok(200, store.update(id!, options.data));
        default:
          store.delete(id!);
          return const _Fixture(status: 204, headers: {}, body: null);
      }
    } on FakeProblem catch (problem) {
      return _problemOf(problem);
    }
  }

  /// 시나리오의 `listDiaries`·`getDiary`(200일 때)로 일기 저장소를 시작하고, 새 일기의
  /// 태그·가이드 질문은 `getDaily`(200일 때)에서 가져옵니다. 시각은 시나리오 시계입니다.
  Future<FakeDiaryStore> _loadDiaryStore() async {
    Future<Map<String, Object?>?> firstOkBody(String name) async {
      final found = await findFixtureSource([name]);
      final first = found == null
          ? null
          : _parseFixture(found.source, found.key).first;
      final body = first?.status == 200 ? first!.body : null;
      return body is Map<String, Object?> ? body : null;
    }

    final [list, diary, daily] = await Future.wait([
      firstOkBody('listDiaries.json'),
      firstOkBody('getDiary.json'),
      firstOkBody('getDaily.json'),
    ]);
    final items = list?['items'];
    final clock = noonClockOn(scenario.today, scenario.timezone);
    return FakeDiaryStore(
      summaries: [
        if (items is List<Object?>)
          for (final item in items) Map<String, Object?>.from(item! as Map),
      ],
      diaries: [?diary],
      daily: daily,
      today: scenario.today,
      nowUtc: clock.nowUtc,
    );
  }

  _Fixture _problemOf(FakeProblem problem) => _problem(
    problem.status,
    problem.code,
    problem.title,
    problem.detail,
    errors: problem.errors,
  );

  FakeIdentityStore? _identityStore;

  /// 로그인 수단 연결 operation이면 대역 연결 목록으로 답합니다. 그 밖의 operation이면 null입니다.
  ///
  /// 시나리오에 `listIdentities` 파일(200)이 없으면 null이라 fixture 규칙을 따릅니다.
  /// `listIdentities` 파일이 200이면 처음 목록이고, 그 밖의 status면 파일이 답합니다.
  /// `linkIdentity`·`unlinkIdentity` 파일이 있으면 파일이 우선입니다. `previewMerge`는
  /// 연결 목록으로 인증을 가린 뒤, 통과하면 시나리오 `previewMerge` 파일이 요약을 답합니다.
  /// `mergeAccounts`는 파일이 답합니다.
  Future<_Fixture?> _answerFromIdentityStore(
    ApiRoute route,
    String path,
    RequestOptions options,
    _Fixture? fixture,
  ) async {
    final operationId = route.operationId;
    if (!_identityOperations.contains(operationId)) {
      return null;
    }
    final fileWins = switch (operationId) {
      // 200 파일은 처음 목록이고, 그 밖의 status 파일이 답합니다.
      'listIdentities' => fixture != null && fixture.status != 200,
      // 연결 목록으로 인증을 가린 뒤 200 파일이 요약을 답합니다.
      'previewMerge' => fixture == null || fixture.status != 200,
      // 붙이기·떼기는 파일이 있으면 파일이 우선입니다.
      _ => fixture != null,
    };
    if (fileWins) {
      return null;
    }
    final store = _identityStore ??= await _loadIdentityStore();
    if (store == null) {
      return null;
    }
    try {
      switch (operationId) {
        case 'listIdentities':
          return _ok(200, store.list());
        case 'linkIdentity':
          final (created, list) = store.link(
            route.pathParametersOf(path)!['provider']!,
          );
          return _ok(created ? 201 : 200, list);
        case 'unlinkIdentity':
          store.unlink(route.pathParametersOf(path)!['provider']!);
          return const _Fixture(status: 204, headers: {}, body: null);
        default:
          store.checkMergeable('${decodeJsonObject(options.data)['provider']}');
          return null;
      }
    } on FakeProblem catch (problem) {
      return _problemOf(problem);
    }
  }

  /// 시나리오 `listIdentities` 파일의 첫 응답이 200이면 그 `items`로 시작합니다. 아니면 null.
  Future<FakeIdentityStore?> _loadIdentityStore() async {
    final found = await findFixtureSource(const ['listIdentities.json']);
    final first = found == null
        ? null
        : _parseFixture(found.source, found.key).first;
    final body = first?.status == 200 ? first!.body : null;
    final items = body is Map<String, Object?> ? body['items'] : null;
    if (items is! List<Object?>) {
      return null;
    }
    final clock = noonClockOn(scenario.today, scenario.timezone);
    return FakeIdentityStore(
      seed: [for (final item in items) Map<String, Object?>.from(item! as Map)],
      nowUtc: clock.nowUtc,
    );
  }

  /// 마지막으로 저장한 프로필(`Profile` JSON). 처음 저장 전에는 null입니다.
  Map<String, Object?>? _profile;

  /// 이번 실행에서 프로필을 만들었는지(새 계정). 새 계정의 기기 알림은 미정입니다.
  bool _profileCreated = false;

  /// 이 기기의 알림 설정(D157 ③). 처음 등록할 때 정합니다.
  Map<String, Object?>? _deviceNotification;

  /// 이 기기의 id. 시나리오 `registerDevice` 파일의 id, 없으면 고정 값입니다.
  String? _deviceId;

  /// 기기 등록(`registerDevice`)과 이 기기 알림 저장(`updateDeviceNotification`)을 대역
  /// 기기로 답합니다(D157 ③). 시나리오 파일이 2xx가 아니면(오류 시나리오) 파일이 답합니다.
  ///
  /// 처음 등록한 기기의 알림은 시나리오 `registerDevice` 파일의 값(이 기기에서 이미 정한
  /// 값)이고, 파일이 없거나 이번 실행에서 프로필을 만든 새 계정이면 미정(`not_asked`)입니다.
  /// 저장한 값은 이번 실행 동안 기억해 다시 등록하면 그 값이 옵니다.
  Future<_Fixture?> _answerFromDevice(
    ApiRoute route,
    RequestOptions options,
    _Fixture? fixture,
  ) async {
    if (fixture != null && (fixture.status < 200 || fixture.status >= 300)) {
      return null;
    }
    switch (route.operationId) {
      case 'registerDevice':
        final input = decodeJsonObject(options.data);
        final body = fixture?.body;
        _deviceId ??= body is Map<String, Object?> && body['id'] is String
            ? body['id']! as String
            : _fakeDeviceId;
        _deviceNotification ??= _initialDeviceNotification(body);
        return _ok(201, {
          'id': _deviceId,
          if (input['installationId'] != null)
            'installationId': input['installationId'],
          'platform': input['platform'],
          'notification': _deviceNotification,
        });
      case 'updateDeviceNotification':
        final id = routePathOf(options).split('/').reversed.elementAt(1);
        if (id != _deviceId) {
          return _problem(404, 'device.not_found', 'Device not found', id);
        }
        _deviceNotification = decodeJsonObject(options.data);
        return _ok(200, {
          'id': _deviceId,
          'platform': 'android',
          'notification': _deviceNotification,
        });
      default:
        return null;
    }
  }

  Map<String, Object?> _initialDeviceNotification(Object? fixtureBody) {
    final notification = fixtureBody is Map<String, Object?>
        ? fixtureBody['notification']
        : null;
    return !_profileCreated && notification is Map<String, Object?>
        ? notification
        : const {'status': 'not_asked'};
  }

  /// 프로필 operation을 대역 프로필로 답합니다. 그 밖의 경우는 null입니다.
  ///
  /// * `createProfile`: 답은 시나리오 파일 그대로이고, 200이면 그 `profile`을 기억해 뒤의
  ///   `updateProfile`·`getProfile`이 그 위에서 이어 갑니다. 요청 본문(입력값)은 응답에 반영하지
  ///   않습니다(fixture가 정한 프로필이 기준).
  /// * `updateProfile`: 시나리오 파일이 200이면 보낸 필드만 프로필에 덮어(merge-patch, 필드가
  ///   없으면 "바꾸지 않음") 답하고 기억합니다. 처음 프로필은 그 200 응답의 `profile`입니다.
  ///   200이 아니면(오류 시나리오) 파일이 그대로 답합니다.
  /// * `getProfile`: 시나리오 파일이 없으면 기억한 프로필, 그것도 없으면 `updateProfile`
  ///   200 파일의 `profile`로 답합니다.
  Future<_Fixture?> _answerFromProfile(
    ApiRoute route,
    RequestOptions options,
    _Fixture? fixture,
  ) async {
    switch (route.operationId) {
      case 'createProfile':
        final body = fixture?.body;
        if (fixture?.status == 200 && body is Map<String, Object?>) {
          _profile = _profileOf(body) ?? _profile;
          _profileCreated = true;
        }
        return null;
      case 'updateProfile':
        final body = fixture?.body;
        if (fixture?.status != 200 || body is! Map<String, Object?>) {
          return null;
        }
        final base = _profile ?? _profileOf(body);
        if (base == null) {
          return null;
        }
        final patch = decodeJsonObject(options.data);
        final merged = _profile = {
          ...base,
          for (final field in _profilePatchFields)
            if (patch.containsKey(field)) field: patch[field],
        };
        return _ok(200, {...body, 'profile': merged});
      case 'getProfile':
        if (fixture != null) {
          return null;
        }
        final profile = _profile ?? await _savedProfileFixture();
        return profile == null ? null : _ok(200, profile);
      default:
        return null;
    }
  }

  /// 시나리오 `updateProfile` 파일의 첫 200 응답의 `profile`. 없으면 null입니다.
  Future<Map<String, Object?>?> _savedProfileFixture() async {
    final found = await findFixtureSource(const ['updateProfile.json']);
    if (found == null) {
      return null;
    }
    for (final response in _parseFixture(found.source, found.key)) {
      final body = response.body;
      if (response.status == 200 && body is Map<String, Object?>) {
        return _profileOf(body);
      }
    }
    return null;
  }

  /// 시나리오의 `listSchedules` 파일(첫 응답이 200일 때 그 `items`)로 저장소를 시작합니다.
  /// 파일이 없으면 빈 저장소입니다. 시각은 시나리오 시계(오늘 현지 정오)입니다.
  Future<FakeScheduleStore> _loadScheduleStore() async {
    final found = await findFixtureSource(const ['listSchedules.json']);
    final first = found == null
        ? null
        : _parseFixture(found.source, found.key).first;
    final body = first?.status == 200 ? first!.body : null;
    final items = body is Map<String, Object?> ? body['items'] : null;
    final clock = noonClockOn(scenario.today, scenario.timezone);
    return FakeScheduleStore(
      seed: [
        if (items is List<Object?>)
          for (final item in items) Map<String, Object?>.from(item! as Map),
      ],
      nowUtc: clock.nowUtc,
    );
  }

  /// fixture 파일 경로별 지금까지의 호출 수(`sequence` 순서용).
  final _callCounts = <String, int>{};

  Future<_Fixture?> _findFixture(ApiRoute route, String path) async {
    final parameters = route.pathParametersOf(path) ?? const {};
    final found = await findFixtureSource([
      if (parameters.isNotEmpty)
        '${route.operationId}__${parameters.values.join('-')}.json',
      '${route.operationId}.json',
    ]);
    if (found == null) {
      return null;
    }
    final responses = _parseFixture(found.source, found.key);
    final count = _callCounts[found.key] ?? 0;
    _callCounts[found.key] = count + 1;
    // 목록을 넘으면 마지막 응답을 되풀이합니다.
    return responses[count < responses.length ? count : responses.length - 1];
  }

  /// [names] 순서(바깥은 [Scenario.lineage] 순서)로 처음 찾은 fixture 파일의 key와 본문.
  ///
  /// 없으면 null입니다. 요청 응답과 앱 시작 코드(토큰 심기)가 같은 조회를 씁니다.
  Future<({String key, String source})?> findFixtureSource(
    List<String> names,
  ) async {
    for (final scenarioId in scenario.lineage) {
      for (final name in names) {
        final key = 'fixtures/$scenarioId/$name';
        final source = await _tryLoad(key);
        if (source != null) {
          return (key: key, source: source);
        }
      }
    }
    return null;
  }

  Future<Set<String>>? _assetKeys;

  /// 번들 manifest에 없는 key면 null이고, 있는 key의 읽기 오류는 그대로 던집니다.
  Future<String?> _tryLoad(String key) async {
    final Set<String> keys;
    try {
      keys = await (_assetKeys ??= _loadAssetKeys());
    } on Object {
      // 실패한 Future를 붙들어 두면 이후 요청이 모두 같은 오류로 끝나므로 다시 읽게 합니다.
      _assetKeys = null;
      rethrow;
    }
    // 번들이 읽은 Future를 붙들어 두지 않게 합니다. fixture는 개발·테스트에서만 읽고,
    // widget 테스트에서는 이전 테스트의 가짜 시계에 묶인 Future가 다음 테스트를 멈춥니다.
    return keys.contains(key)
        ? await bundle.loadString(key, cache: false)
        : null;
  }

  Future<Set<String>> _loadAssetKeys() async {
    final manifest = await AssetManifest.loadFromAssetBundle(bundle);
    return manifest.listAssets().toSet();
  }

  void _respond(
    RequestOptions options,
    RequestInterceptorHandler handler,
    _Fixture fixture,
  ) {
    final response = Response<Object?>(
      requestOptions: options,
      statusCode: fixture.status,
      data: fixture.body,
      headers: Headers.fromMap({
        for (final entry in fixture.headers.entries) entry.key: [entry.value],
      }),
    );
    if (fixture.status >= 400) {
      handler.reject(
        DioException.badResponse(
          statusCode: fixture.status,
          requestOptions: options,
          response: response,
        ),
        true,
      );
    } else {
      handler.resolve(response, true);
    }
  }

  _Fixture _problem(
    int status,
    String code,
    String title,
    String detail, {
    List<FakeFieldError> errors = const [],
  }) {
    return _Fixture(
      status: status,
      headers: const {Headers.contentTypeHeader: _problemMediaType},
      body: <String, Object?>{
        'type': '$_problemType/$code',
        'title': title,
        'status': status,
        'code': code,
        'traceId': _fakeTraceId,
        'detail': detail,
        if (errors.isNotEmpty)
          'errors': [
            for (final error in errors)
              {'field': error.field, 'code': error.code},
          ],
      },
    );
  }
}

/// 대역 일기 저장소가 답하는 operation.
const _diaryOperations = {
  'listDiaries',
  'createDiary',
  'getDiary',
  'getDiaryStats',
  'updateDiary',
  'deleteDiary',
};

/// 대역 연결 목록이 답하는 operation.
const _identityOperations = {
  'listIdentities',
  'linkIdentity',
  'unlinkIdentity',
  'previewMerge',
};

/// `ProfilePatch`의 필드. 대역 프로필 저장이 이 필드만 덮습니다.
const _profilePatchFields = {
  'honorific',
  'language',
  'currentTimezone',
  'birth',
  'notification',
};

/// 프로필 저장 응답 본문의 `profile`을 복사해 돌려줍니다. 없으면 null입니다.
/// 시나리오에 `registerDevice` 파일이 없을 때 쓰는 대역 기기 id.
const _fakeDeviceId = '7c1e4a52-9b3d-4e08-a6f1-2d5b8c0e9f34';

Map<String, Object?>? _profileOf(Map<String, Object?> body) {
  final profile = body['profile'];
  return profile is Map ? Map<String, Object?>.from(profile) : null;
}

/// 대역 일정 저장소가 답하는 operation.
const _scheduleOperations = {
  'listSchedules',
  'createSchedule',
  'updateSchedule',
  'deleteSchedule',
};

_Fixture _ok(
  int status,
  Map<String, Object?> body, {
  Map<String, String> headers = const {},
}) => _Fixture(
  status: status,
  headers: {Headers.contentTypeHeader: _jsonMediaType, ...headers},
  body: body,
);

/// 요청 헤더 [name](소문자)의 값. 없으면 null입니다.
String? _headerOf(RequestOptions options, String name) {
  for (final entry in options.headers.entries) {
    if (entry.key.toLowerCase() == name && entry.value != null) {
      return '${entry.value}';
    }
  }
  return null;
}

const _jsonMediaType = 'application/json';
const _problemMediaType = 'application/problem+json';

/// fixture 파일 하나: `{ "status", "headers"(선택), "body"(선택) }`.
final class _Fixture {
  const new({required this.status, required this.headers, required this.body});

  final int status;
  final Map<String, String> headers;
  final Object? body;
}

/// fixture 파일을 응답 목록으로 읽습니다. 단일 형식이면 하나짜리 목록입니다.
List<_Fixture> _parseFixture(String source, String name) {
  final json = jsonDecode(source);
  if (json is Map<String, Object?> && json.containsKey('sequence')) {
    final sequence = json['sequence'];
    if (json.length != 1 || sequence is! List<Object?> || sequence.isEmpty) {
      throw FormatException(
        'sequence는 비어 있지 않은 배열이어야 하고 다른 키와 함께 쓸 수 없습니다: $name',
      );
    }
    return [for (final item in sequence) _parseResponse(item, name)];
  }
  return [_parseResponse(json, name)];
}

_Fixture _parseResponse(Object? json, String name) {
  if (json is! Map<String, Object?> || json['status'] is! int) {
    throw FormatException('fixture에 정수 status가 필요합니다: $name');
  }
  final status = json['status']! as int;
  final rawHeaders = json['headers'];
  final headers =
      <String, String>{
          if (rawHeaders is Map<String, Object?>)
            for (final entry in rawHeaders.entries)
              entry.key.toLowerCase(): '${entry.value}',
        }
        // 계약 응답 종류에 맞춘 기본 Content-Type: 2xx는 json, 4xx·5xx는 problem+json.
        ..putIfAbsent(
          Headers.contentTypeHeader,
          () => status >= 400 ? _problemMediaType : _jsonMediaType,
        );
  return _Fixture(status: status, headers: headers, body: json['body']);
}
