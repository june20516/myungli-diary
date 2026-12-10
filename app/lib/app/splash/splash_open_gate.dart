import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';

/// 스플래시 열림 애니메이션과 기기 준비의 창(광고 동의) 사이를 잇습니다(D157 ⑦, V151).
///
/// 창은 애니메이션 뒤에 뜹니다. 창을 띄우려는 쪽이 [clearForWindow]를 부르면 열림 덮개가
/// 펼친 끝 모습까지 간 뒤 책을 `disappear.seep`으로 거두고 바탕만 남긴 다음 [markCleared]로
/// 알립니다. 덮개가 없으면(이미 다음 화면으로 넘어갔거나 앱 밖의 테스트) 바로 끝납니다.
///
/// 상태는 창 때문에 책을 거두라는 요청이 있었는지입니다.
class SplashOpenGate extends Notifier<bool> {
  bool _attached = false;
  Completer<void>? _cleared;

  @override
  bool build() => false;

  /// 열림 덮개가 화면에 있습니다.
  void attach() => _attached = true;

  /// 열림 덮개가 사라졌습니다. 기다리던 창은 바로 뜹니다.
  void detach() {
    _attached = false;
    _complete();
  }

  /// 창을 띄우기 전에 부릅니다. 책을 거두고 바탕만 남으면 끝납니다.
  Future<void> clearForWindow() {
    if (!_attached) return Future<void>.value();
    final cleared = _cleared ??= Completer<void>();
    state = true;
    return cleared.future;
  }

  /// 덮개가 책을 거뒀습니다.
  void markCleared() => _complete();

  void _complete() {
    final cleared = _cleared;
    if (cleared != null && !cleared.isCompleted) cleared.complete();
  }
}

/// 열림 애니메이션과 기기 준비의 창 사이 조율.
final splashOpenGateProvider = NotifierProvider<SplashOpenGate, bool>(
  SplashOpenGate.new,
);
