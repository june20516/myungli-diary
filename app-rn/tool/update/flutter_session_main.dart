// 업데이트 시험(계획 5-3)용 Flutter 앱 진입점. app/은 동결이라 고치지 않고, 이 파일을 `-t`로 넘겨 빌드합니다.
//
// staging server에 로그인한 원래 앱을 띄웁니다. 계정은 relay(app-rn/tool/e2e/staging/)가 만들고, 저장소에 남는 값은
// 모두 원래 앱의 코드가 씁니다. 비밀은 앱에 없습니다.
import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:myungli_diary/app/myungli_app.dart';
import 'package:myungli_diary/core/api/api_providers.dart';

import '../../../app/patrol_test/support/staging_session.dart';

void main() => runApp(const _SessionHost());

/// 로그아웃 요청만 연결 오류로 끊어, 폐기하지 못한 세션(`auth.pendingRevoke`)을 남기게 합니다.
class _CutLogout extends Interceptor {
  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    if (options.path != '/v1/auth/logout') return handler.next(options);
    handler.reject(
      DioException.connectionError(requestOptions: options, reason: 'cut'),
      true,
    );
  }
}

class _SessionHost extends StatefulWidget {
  const _SessionHost();

  @override
  State<_SessionHost> createState() => _SessionHostState();
}

class _SessionHostState extends State<_SessionHost> {
  ProviderContainer? _container;
  Object? _failure;

  Future<void> _start({required bool cutsLogout}) async {
    try {
      final container = await bootstrapStaging(
        scenario: 'member',
        deviceLocale: const Locale('ko', 'KR'),
      );
      if (cutsLogout) {
        container.read(dioProvider).interceptors.add(_CutLogout());
      }
      setState(() => _container = container);
    } on Object catch (error) {
      setState(() => _failure = error.runtimeType);
    }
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
        body: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            _button('session.start', cutsLogout: false),
            _button('session.start-cut-logout', cutsLogout: true),
            if (_failure case final failure?) Text('session-failed $failure'),
          ],
        ),
      ),
    );
  }

  Widget _button(String id, {required bool cutsLogout}) => Center(
    child: Semantics(
      identifier: id,
      child: TextButton(
        onPressed: () => unawaited(_start(cutsLogout: cutsLogout)),
        child: Text(id),
      ),
    ),
  );
}
