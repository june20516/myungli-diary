import 'package:flutter/material.dart';
import 'package:myungli_diary/core/firebase/firebase_env.dart';
import 'package:myungli_diary/core/l10n/gen/app_localizations.dart';
import 'package:myungli_diary/design/components/action/settings_row.dart';
import 'package:myungli_diary/features/me/application/app_version_label.dart';
import 'package:myungli_diary/features/me/presentation/settings_version_label.dart';

import '../support/golden.dart';

/// 설정 맨 아래 묶음과 그 아래 버전 표기(prod, staging, D154).
Widget _versionLabels() => Builder(
  builder: (context) {
    final l10n = AppLocalizations.of(context);
    const build = (version: '1.0.1', buildNumber: '16');
    final prod = appVersionLabel(l10n, build, FirebaseEnv.prod);
    final staging = appVersionLabel(l10n, build, FirebaseEnv.staging);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SettingsGroup(
          children: [
            SettingsRow(
              variant: SettingsRowVariant.destructive,
              label: l10n.settingsLogoutLabel,
              onTap: () {},
            ),
          ],
        ),
        SettingsVersionLabel(text: prod.text, slot: prod.slot),
        SettingsVersionLabel(text: staging.text, slot: staging.slot),
      ],
    );
  },
);

void main() {
  goldenTest('settings 버전 표기: prod(버전만), staging(버전, 빌드 번호, staging)', (
    tester,
  ) async {
    await goldenMatrix(tester, 'me_settings_version', _versionLabels);
  });
}
