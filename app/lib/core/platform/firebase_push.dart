import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:myungli_diary/core/ia/gen/ia.g.dart';
import 'package:myungli_diary/core/platform/crash_reporter.dart';
import 'package:myungli_diary/core/platform/push.dart';

/// 알림 `data`에서 열 화면. `kind`가 `morning`이면 오늘 화면이고, 모르는 종류(열린 값)나
/// 빈 `data`는 앱만 열도록 null입니다(#603).
PushOpen? pushOpenFromData(Map<String, Object?> data) =>
    data['kind'] == 'morning' ? PushOpen.tryCreate(ScreenIds.today) : null;

/// SDK 권한 상태를 [PushPermission]으로 옮깁니다. Android 13 이상의 한 번 거절(`denied`)과
/// 영구 거절(`deniedPermanently`)은 모두 거절입니다(Android 12 이하는 허락과 거절만 옵니다).
PushPermission pushPermissionOf(AuthorizationStatus status) => switch (status) {
  AuthorizationStatus.authorized ||
  AuthorizationStatus.provisional => PushPermission.granted,
  AuthorizationStatus.denied ||
  AuthorizationStatus.deniedPermanently => PushPermission.denied,
  AuthorizationStatus.notDetermined => PushPermission.notDetermined,
};

/// Firebase Messaging SDK 경계. SDK 호출을 그대로 옮기기만 하고 분기는
/// [FirebasePushMessaging]에 둡니다.
abstract interface class MessagingApi {
  /// 알림 권한을 요청합니다. 허용(임시 허용 포함)하면 true.
  Future<bool> requestPermission();

  /// 묻지 않고 지금 알림 권한 상태를 읽습니다.
  Future<PushPermission> permission();

  /// 지금의 FCM 토큰.
  Future<String?> getToken();

  /// FCM 토큰이 바뀔 때마다.
  Stream<String> get onTokenRefresh;

  /// 지금의 FCM 토큰을 버립니다.
  Future<void> deleteToken();

  /// 실행 중 알림을 눌러 열릴 때마다 그 메시지의 `data`.
  Stream<Map<String, Object?>> get onMessageOpenedApp;

  /// 꺼진 상태에서 알림으로 시작했으면 그 메시지의 `data`.
  Future<Map<String, Object?>?> getInitialMessageData();
}

/// 실제 Firebase Messaging SDK를 부르는 경계(기본값).
final class SdkMessagingApi implements MessagingApi {
  /// 경계를 만듭니다.
  const new();

  @override
  Future<bool> requestPermission() async =>
      _allowed(await FirebaseMessaging.instance.requestPermission());

  @override
  Future<PushPermission> permission() async => pushPermissionOf(
    (await FirebaseMessaging.instance.getNotificationSettings())
        .authorizationStatus,
  );

  static bool _allowed(NotificationSettings settings) =>
      pushPermissionOf(settings.authorizationStatus) == PushPermission.granted;

  @override
  Future<String?> getToken() => FirebaseMessaging.instance.getToken();

  @override
  Stream<String> get onTokenRefresh =>
      FirebaseMessaging.instance.onTokenRefresh;

  @override
  Future<void> deleteToken() => FirebaseMessaging.instance.deleteToken();

  @override
  Stream<Map<String, Object?>> get onMessageOpenedApp =>
      FirebaseMessaging.onMessageOpenedApp.map((message) => message.data);

  @override
  Future<Map<String, Object?>?> getInitialMessageData() async =>
      (await FirebaseMessaging.instance.getInitialMessage())?.data;
}

/// 푸시 알림의 실제 구현(FCM).
///
/// Firebase 초기화가 실패했으면(A93) SDK가 동기로 던질 수 있어 모든 호출을 감쌉니다.
/// 토큰과 처음 사건은 null, 스트림은 빈 스트림, 권한 요청은 false, 권한 읽기는 미정으로
/// 끝납니다. 삼킨 예외는 [reporter]에 요약(타입 이름)만 남깁니다(D64 ②, #1625).
final class FirebasePushMessaging implements PushMessaging {
  /// adapter를 만듭니다.
  const new({required this.reporter, this.api = const SdkMessagingApi()});

  /// SDK 경계.
  final MessagingApi api;

  /// 삼킨 예외의 요약을 남길 곳.
  final CrashReporter reporter;

  @override
  Future<bool> requestPermission() =>
      _swallow(api.requestPermission, fallback: false);

  @override
  Future<PushPermission> permission() =>
      _swallow(api.permission, fallback: PushPermission.notDetermined);

  @override
  Future<String?> token() => _swallow(api.getToken, fallback: null);

  // 지우지 못하면 server 기기 행만 남고, 다음 계정이 같은 토큰을 등록할 때 옮겨집니다(S119).
  @override
  Future<void> deleteToken() => _swallow(api.deleteToken, fallback: null);

  @override
  Stream<String> get tokenRefreshes => _guard(() => api.onTokenRefresh);

  @override
  Stream<PushOpen> get opens =>
      _guard(() => api.onMessageOpenedApp)
          .map(pushOpenFromData)
          .where((open) => open != null)
          .cast<PushOpen>();

  @override
  Future<PushOpen?> initialOpen() async {
    final data = await _swallow(api.getInitialMessageData, fallback: null);
    return data == null ? null : pushOpenFromData(data);
  }

  Future<T> _swallow<T>(
    Future<T> Function() call, {
    required T fallback,
  }) async {
    try {
      return await call();
    } on Object catch (error, stack) {
      _report(error, stack);
      return fallback;
    }
  }

  Stream<T> _guard<T>(Stream<T> Function() stream) {
    try {
      return stream().handleError(_report);
    } on Object catch (error, stack) {
      _report(error, stack);
      return const Stream.empty();
    }
  }

  void _report(Object error, StackTrace stack) =>
      reporter.record(CrashSummary.from(error), stack);
}
