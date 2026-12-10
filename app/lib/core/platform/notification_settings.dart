import 'package:flutter/services.dart';

/// 기기 설정의 이 앱 알림 설정 열기(D157 ⑥). OS에서 알림을 거절해 앱이 다시 물을 수 없을 때
/// 설정 알림 시트의 "설정 열기"가 부릅니다.
abstract interface class NotificationSettingsOpener {
  /// 이 앱의 알림 설정 화면을 엽니다. 열지 못하면 플랫폼 예외입니다.
  Future<void> open();
}

/// 네이티브 채널로 여는 실제 adapter.
///
/// iOS는 16 이상에서 이 앱의 알림 설정(`openNotificationSettingsURLString`), 그 아래는 앱
/// 설정(`openSettingsURLString`)을 엽니다. Android는 8.0(API 26) 이상에서 앱 알림 설정
/// (`ACTION_APP_NOTIFICATION_SETTINGS`), 그 아래는 앱 정보 화면을 엽니다. 채널 이름은
/// `AppDelegate.swift`, `MainActivity.kt`와 같습니다.
final class ChannelNotificationSettingsOpener
    implements NotificationSettingsOpener {
  /// 실제 adapter를 만듭니다.
  const new();

  /// 네이티브와 같은 채널 이름.
  static const MethodChannel channel = MethodChannel(
    'app.myungli.diary/settings',
  );

  @override
  Future<void> open() => channel.invokeMethod<void>('openNotificationSettings');
}
