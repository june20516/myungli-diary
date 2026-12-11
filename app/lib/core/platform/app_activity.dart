import 'dart:async';

import 'package:flutter/widgets.dart';

/// 앱이 화면 앞에서 입력을 받는 상태(active, Flutter `resumed`)인지 기다리는 경계.
///
/// iOS는 앱이 active가 아니면 ATT 권한 창을 띄우지 않고 바로 끝냅니다(Apple
/// `requestTrackingAuthorization(completionHandler:)` 문서, AQ4-A1). 그 창을 부르기 전에
/// 기다립니다.
abstract interface class AppActivity {
  /// 앱이 active이면 바로, 아니면 active가 될 때 끝납니다.
  Future<void> untilActive();
}

/// Flutter 앱 생명 주기로 기다립니다(기본값).
final class BindingAppActivity implements AppActivity {
  /// 경계를 만듭니다.
  const new();

  @override
  Future<void> untilActive() async {
    if (WidgetsBinding.instance.lifecycleState == AppLifecycleState.resumed) {
      return;
    }
    final resumed = Completer<void>();
    final listener = AppLifecycleListener(
      onResume: () {
        if (!resumed.isCompleted) {
          resumed.complete();
        }
      },
    );
    try {
      await resumed.future;
    } finally {
      listener.dispose();
    }
  }
}

/// 늘 active로 보는 경계(테스트, active를 따지지 않는 플랫폼).
final class AlwaysActive implements AppActivity {
  /// 경계를 만듭니다.
  const new();

  @override
  Future<void> untilActive() async {}
}
