import 'package:myungli_diary/core/ia/ia_ids.dart';

/// 알림을 눌러 앱이 열린 사건.
final class PushOpen {
  const new _({required this.screenId});

  /// 열려야 할 화면 id(IA)로 만듭니다. IA 화면 id가 아니면 null입니다.
  ///
  /// 모르는 값을 `today` 같은 화면으로 바꾸지 않고 사건을 무시합니다.
  static PushOpen? tryCreate(String screenId) {
    final sanitized = sanitizeScreenId(screenId);
    return sanitized == null ? null : PushOpen._(screenId: sanitized);
  }

  /// 열려야 할 화면 id(IA).
  final String screenId;
}

/// 이 기기의 OS 알림 권한.
enum PushPermission {
  /// 허락(iOS 임시 허용 포함).
  granted,

  /// 거절. iOS는 거절, Android 13 이상은 한 번 이상 거절(영구 거절 포함), Android 12 이하는
  /// 앱 알림을 끈 상태입니다.
  denied,

  /// 아직 묻지 않았습니다. 이 설치본에서 한 번도 요청하지 않은 iOS, Android 13 이상입니다.
  notDetermined,
}

/// 푸시 알림(FCM).
abstract interface class PushMessaging {
  /// 알림 권한을 요청합니다. 허용하면 true.
  Future<bool> requestPermission();

  /// 묻지 않고 지금 OS 알림 권한 상태를 읽습니다.
  Future<PushPermission> permission();

  /// 지금의 기기 토큰. 없으면 null.
  Future<String?> token();

  /// 기기 토큰이 바뀔 때마다 새 토큰.
  Stream<String> get tokenRefreshes;

  /// 지금 기기 토큰을 버립니다. 다음 [token]은 새 토큰입니다. 로그아웃한 기기에 이전 계정
  /// 알림이 가지 않게 로그아웃 정리에서 부릅니다(#1254 app-Q1-4). 실패해도 던지지 않습니다.
  Future<void> deleteToken();

  /// 앱이 실행 중일 때 알림을 눌러 열릴 때마다.
  Stream<PushOpen> get opens;

  /// 앱이 꺼진 상태에서 알림을 눌러 시작됐으면 그 사건. 아니면 null.
  Future<PushOpen?> initialOpen();
}
