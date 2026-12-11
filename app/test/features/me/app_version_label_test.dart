import 'package:flutter_test/flutter_test.dart';
import 'package:myungli_diary/core/firebase/firebase_env.dart';
import 'package:myungli_diary/core/ia/gen/ia.g.dart';
import 'package:myungli_diary/core/l10n/gen/app_localizations_en.dart';
import 'package:myungli_diary/core/l10n/gen/app_localizations_ja.dart';
import 'package:myungli_diary/core/l10n/gen/app_localizations_ko.dart';
import 'package:myungli_diary/features/me/application/app_version_label.dart';

void main() {
  const build = (version: '1.0.1', buildNumber: '16');

  test('prod 빌드는 버전만(D154)', () {
    final label = appVersionLabel(
      AppLocalizationsKo(),
      build,
      FirebaseEnv.prod,
    );
    expect(label.text, '버전 1.0.1');
    expect(label.slot, SlotIds.settingsVersionLabel);
  });

  test('staging 빌드는 버전, 빌드 번호, staging 표시', () {
    final label = appVersionLabel(
      AppLocalizationsKo(),
      build,
      FirebaseEnv.staging,
    );
    expect(label.text, '버전 1.0.1 (16) staging');
    expect(label.slot, SlotIds.settingsVersionLabelStaging);
  });

  test('en, ja도 버전과 빌드 번호를 넣고 staging 글자는 그대로', () {
    for (final l10n in [AppLocalizationsEn(), AppLocalizationsJa()]) {
      final prod = appVersionLabel(l10n, build, FirebaseEnv.prod).text;
      final staging = appVersionLabel(l10n, build, FirebaseEnv.staging).text;
      expect(prod, contains('1.0.1'));
      expect(prod, isNot(contains('16')));
      expect(staging, allOf(contains('1.0.1'), contains('16')));
      expect(staging, endsWith('staging'));
      // 화면 문구에 긴 대시, 가운뎃점을 쓰지 않습니다(D93).
      expect('$prod$staging', isNot(matches(RegExp('[—–·]'))));
    }
  });
}
