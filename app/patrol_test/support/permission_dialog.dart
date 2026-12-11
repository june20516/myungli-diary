import 'package:patrol/patrol.dart';

/// OS 권한 창을 기다리고 다루는 도우미(AQ3-R6).
///
/// Patrol의 Android 권한 창 탐지와 허락은 UiAutomator 조회를 되풀이하다가, 조회 하나가
/// 끝난 뒤에야 걸린 시간을 봅니다. CI 에뮬레이터(x86_64, 소프트웨어 GPU)에서는 앱이 권한 창
/// 뒤에서 그리는 동안 조회 하나가 15~19초 묶인 적이 있고(run 48439271266, 48443517882), 그
/// 조회가 시간 한도를 다 써서 창이 뜬 뒤 다시 찾지 않고 false를 돌려줬습니다(OS 창은 logcat에
/// `GrantPermissionsActivity` Displayed로 떠 있었음). 그래서 짧은 호출을 마감까지 되풀이해,
/// 묶인 조회가 풀린 뒤에도 다시 찾습니다. 창이 끝내 뜨지 않으면 여전히 false이고 시험은 실패합니다.
const Duration permissionDialogDeadline = Duration(seconds: 90);

/// [within] 안에 OS 권한 창이 보이면 true입니다.
Future<bool> waitForPermissionDialog(
  PatrolIntegrationTester $, {
  Duration within = permissionDialogDeadline,
}) async {
  final deadline = DateTime.now().add(within);
  do {
    final visible = await $.platform.mobile.isPermissionDialogVisible(
      timeout: const Duration(seconds: 5),
    );
    if (visible) return true;
  } while (DateTime.now().isBefore(deadline));
  return false;
}

/// 보이는 OS 권한 창에서 "앱 사용 중에만 허용"(Android 13+ 알림은 "허용")을 누릅니다.
///
/// 버튼 조회가 묶여 못 찾으면 [within] 안에서 다시 시도하고, 마감이 지나면 마지막 오류를 던집니다.
Future<void> grantPermissionWhenInUseWithin(
  PatrolIntegrationTester $, {
  Duration within = permissionDialogDeadline,
}) async {
  final deadline = DateTime.now().add(within);
  while (true) {
    try {
      await $.platform.mobile.grantPermissionWhenInUse();
      return;
    } on Exception {
      if (!DateTime.now().isBefore(deadline)) rethrow;
    }
  }
}

/// 보이는 OS 권한 창에서 "허용 안함"을 누릅니다. 조회가 묶이면 [within] 안에서 다시 시도합니다.
Future<void> denyPermissionWithin(
  PatrolIntegrationTester $, {
  Duration within = permissionDialogDeadline,
}) async {
  final deadline = DateTime.now().add(within);
  while (true) {
    try {
      await $.platform.mobile.denyPermission();
      return;
    } on Exception {
      if (!DateTime.now().isBefore(deadline)) rethrow;
    }
  }
}
