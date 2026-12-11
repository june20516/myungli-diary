import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:myungli_diary/core/firebase/firebase_env.dart';
import 'package:myungli_diary/core/ia/gen/ia.g.dart';
import 'package:myungli_diary/core/l10n/gen/app_localizations.dart';
import 'package:package_info_plus/package_info_plus.dart';

/// 설치된 앱의 버전(`1.0.1`)과 빌드 번호(`16`).
typedef InstalledBuild = ({String version, String buildNumber});

/// 설치된 앱의 버전과 빌드 번호. 테스트가 바꿉니다.
final installedBuildProvider = FutureProvider<InstalledBuild>((ref) async {
  final info = await PackageInfo.fromPlatform();
  return (version: info.version, buildNumber: info.buildNumber);
}, retry: (_, _) => null);

/// 이 빌드의 설정 환경(`FIREBASE_ENV`, staging과 prod). debug에서 값이 없으면 staging입니다.
/// 테스트가 바꿉니다.
final buildEnvProvider = Provider<FirebaseEnv>(
  (ref) => firebaseEnvFromEnvironment(),
);

/// 설정 맨 아래 버전 표기(D154). prod 빌드는 버전만, staging 빌드는 버전, 빌드 번호, staging
/// 표시입니다. 글자와 그 IA 슬롯 id를 함께 돌려줍니다.
({String text, String slot}) appVersionLabel(
  AppLocalizations l10n,
  InstalledBuild build,
  FirebaseEnv env,
) => switch (env) {
  FirebaseEnv.prod => (
    text: l10n.settingsVersionLabel(build.version),
    slot: SlotIds.settingsVersionLabel,
  ),
  FirebaseEnv.staging => (
    text: l10n.settingsVersionLabelStaging(build.version, build.buildNumber),
    slot: SlotIds.settingsVersionLabelStaging,
  ),
};
