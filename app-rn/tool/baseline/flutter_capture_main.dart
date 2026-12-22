// Flutter 앱 기준 그림 수집용 진입점(계획 3-0-1). app/은 동결이라 고치지 않고, 이 파일을 `-t`로 넘겨 빌드합니다.
//
// 첫 화면의 입력 칸에 명령 한 줄을 넣고 시작을 누르면, 원래 앱(bootstrap, MyungliApp)을 그 상태로 띄웁니다.
// 상태 줄 길게 누르기(개발 메뉴)는 Android에서 시스템이 터치를 가져가 쓸 수 없고, 받는 중과 요청 실패는
// 시나리오만으로 만들 수 없어 따로 둡니다.
//
// 명령: 빈칸으로 나눈 `이름=값`
//   scenario=member            fake 시나리오(필수)
//   locale=ko-KR               기기 언어와 지역(기본 ko-KR, 시나리오가 정한 값이 있으면 scenario로 적음)
//   hold=GET:/v1/chart         그 요청을 끝내지 않음(받는 중)
//   fail=GET:/v1/chart         그 요청을 503으로 답함
//   cut=GET:/v1/me/purchases   그 요청을 연결 오류로 끊음(오프라인)
//   empty=GET:/v1/diaries      그 요청에 빈 목록으로 답함
//   open=/settings             진입 화면에 도착한 뒤 그 경로를 push
//   products=none|hold|fail|cut  광고 제거권 상품: 없음, 받는 중, 받지 못함, 연결 오류
//   version=1.0.0              진입 계산이 보는 앱 버전(권장 업데이트 대화창용)
import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:myungli_diary/app/bootstrap.dart';
import 'package:myungli_diary/app/entry/entry_providers.dart';
import 'package:myungli_diary/app/myungli_app.dart';
import 'package:myungli_diary/app/router/app_router.dart';
import 'package:myungli_diary/core/api/api_providers.dart';
import 'package:myungli_diary/core/api/app_error.dart';
import 'package:myungli_diary/core/api/http_client.dart';
import 'package:myungli_diary/core/ia/gen/ia.g.dart';
import 'package:myungli_diary/core/platform/fakes.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/core/platform/purchases.dart';
import 'package:pub_semver/pub_semver.dart';

void main() {
  WidgetsApp.debugAllowBannerOverride = false;
  runApp(const _CaptureHost());
}

/// 해석한 명령.
class _Command {
  _Command(String line)
    : _values = {
        for (final part in line.trim().split(RegExp(r'\s+')))
          // 값에도 `=`가 올 수 있어(`open=/tag-diary?tag=…`) 첫 `=`에서만 나눕니다.
          if (part.indexOf('=') case final cut when cut > 0)
            part.substring(0, cut): part.substring(cut + 1),
      };

  final Map<String, String> _values;

  String get scenario => _values['scenario']!;
  String? get open => _values['open'];
  String? get products => _values['products'];
  String? get version => _values['version'];

  /// null이면 시나리오의 locale을 씁니다.
  Locale? get locale {
    final value = _values['locale'] ?? 'ko-KR';
    if (value == 'scenario') return null;
    final [language, country] = value.split('-');
    return Locale(language, country);
  }

  bool matches(String action, RequestOptions request) =>
      _values[action] == '${request.method}:${request.path}';
}

/// 명령대로 요청을 붙잡거나 실패시킵니다. 대역 서버 바로 앞에 끼웁니다.
class _RequestControl extends Interceptor {
  _RequestControl(this.command);

  final _Command command;

  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    if (command.matches('hold', options)) return;
    if (command.matches('cut', options)) {
      handler.reject(
        DioException.connectionError(requestOptions: options, reason: 'cut'),
        true,
      );
      return;
    }
    if (command.matches('fail', options)) {
      handler.reject(_serviceUnavailable(options), true);
      return;
    }
    if (command.matches('empty', options)) {
      handler.resolve(
        Response<Object?>(
          requestOptions: options,
          statusCode: 200,
          data: {'items': <Object?>[]},
        ),
        true,
      );
      return;
    }
    handler.next(options);
  }

  DioException _serviceUnavailable(RequestOptions options) =>
      DioException.badResponse(
        statusCode: 503,
        requestOptions: options,
        response: Response<Object?>(
          requestOptions: options,
          statusCode: 503,
          headers: Headers.fromMap({
            Headers.contentTypeHeader: ['application/problem+json'],
          }),
          data: {
            'type': 'about:blank',
            'title': 'Unavailable',
            'status': 503,
            'code': 'service.unavailable',
            'traceId': 'capture',
          },
        ),
      );
}

/// 상품 목록만 [mode]대로 바꾼 결제 대역.
class _CapturePurchases implements Purchases {
  _CapturePurchases(this.mode);

  final String mode;
  final FakePurchases _inner = FakePurchases(catalog: const []);

  @override
  Future<List<StoreProduct>> products() => switch (mode) {
    'hold' => Completer<List<StoreProduct>>().future,
    'fail' => Future.error(const UnexpectedError('capture')),
    'cut' => Future.error(const OfflineError()),
    _ => _inner.products(),
  };

  @override
  Future<PurchaseOutcome> buy(String productId) => _inner.buy(productId);

  @override
  Future<void> logIn(String accountId) => _inner.logIn(accountId);

  @override
  Future<void> logOut() => _inner.logOut();

  @override
  Future<void> sync() => _inner.sync();
}

class _CaptureHost extends StatefulWidget {
  const _CaptureHost();

  @override
  State<_CaptureHost> createState() => _CaptureHostState();
}

class _CaptureHostState extends State<_CaptureHost> {
  final TextEditingController _line = TextEditingController();
  ProviderContainer? _container;
  Object? _failure;

  Future<void> _start() async {
    FocusManager.instance.primaryFocus?.unfocus();
    try {
      final command = _Command(_line.text);
      final container = await bootstrap(
        mode: ApiMode.fake,
        scenarioId: command.scenario,
        deviceLocale: command.locale,
        overrides: [
          if (command.products case final mode?)
            purchasesProvider.overrideWithValue(_CapturePurchases(mode)),
          if (command.version case final version?)
            appVersionProvider.overrideWith((ref) => Version.parse(version)),
        ],
      );
      final interceptors = container.read(dioProvider).interceptors;
      interceptors.insert(interceptors.length - 1, _RequestControl(command));
      setState(() => _container = container);
      if (command.open case final path?) {
        await _arrived(container);
        unawaited(container.read(routerProvider).push<void>(path));
      }
    } on Object catch (error) {
      setState(() => _failure = error);
    }
  }

  /// launch를 떠나 진입 화면에 도착할 때까지 기다립니다.
  Future<void> _arrived(ProviderContainer container) async {
    final delegate = container.read(routerProvider).routerDelegate;
    final launch = pathOf(ScreenIds.launch);
    while (delegate.currentConfiguration.isEmpty ||
        delegate.currentConfiguration.uri.path == launch) {
      await Future<void>.delayed(const Duration(milliseconds: 100));
    }
    await Future<void>.delayed(const Duration(milliseconds: 500));
  }

  @override
  Widget build(BuildContext context) {
    if (_container case final container?) {
      return UncontrolledProviderScope(
        container: container,
        child: const MyungliApp(),
      );
    }
    return MaterialApp(
      home: Scaffold(
        body: SafeArea(
          child: Column(
            children: [
              Semantics(
                identifier: 'capture.command',
                child: TextField(
                  controller: _line,
                  autocorrect: false,
                  enableSuggestions: false,
                ),
              ),
              Semantics(
                identifier: 'capture.start',
                child: TextButton(
                  onPressed: () => unawaited(_start()),
                  child: const Text('start'),
                ),
              ),
              if (_failure case final failure?) Text('capture-failed $failure'),
            ],
          ),
        ),
      ),
    );
  }
}
