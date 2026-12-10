import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:myungli_diary/app/entry/update_recommend.dart';
import 'package:myungli_diary/core/api/gen/model/app_config.dart';
import 'package:myungli_diary/core/api/gen/model/legal_links.dart';
import 'package:myungli_diary/core/api/gen/model/minimum_version.dart';
import 'package:myungli_diary/core/api/gen/model/recommended_version.dart';
import 'package:pub_semver/pub_semver.dart';

AppConfig _config({RecommendedVersion? recommended}) => AppConfig(
  minimumVersion: MinimumVersion(ios: '1.0.0', android: '1.0.0'),
  recommendedVersion: recommended,
  legal: LegalLinks(
    terms: 'https://example.com/terms',
    privacy: 'https://example.com/privacy',
  ),
);

void main() {
  group('recommendedVersionFor', () {
    test('플랫폼에 맞는 값을 고릅니다', () {
      final config = _config(
        recommended: RecommendedVersion(ios: '1.0.2', android: '1.0.3'),
      );
      expect(
        recommendedVersionFor(config, TargetPlatform.iOS),
        Version(1, 0, 2),
      );
      expect(
        recommendedVersionFor(config, TargetPlatform.android),
        Version(1, 0, 3),
      );
    });

    test('필드가 없거나 0.0.0이면 권장 없음(AQ3-S1)', () {
      expect(recommendedVersionFor(_config(), TargetPlatform.iOS), isNull);
      expect(
        recommendedVersionFor(
          _config(
            recommended: RecommendedVersion(ios: '0.0.0', android: '0.0.0'),
          ),
          TargetPlatform.iOS,
        ),
        isNull,
      );
    });

    test('해석할 수 없는 값은 권장 없음(앱을 멈추지 않음)', () {
      expect(
        recommendedVersionFor(
          _config(
            recommended: RecommendedVersion(ios: 'abc', android: ''),
          ),
          TargetPlatform.android,
        ),
        isNull,
      );
    });
  });

  group('shouldRecommendUpdate', () {
    final v100 = Version(1, 0, 0);
    final v101 = Version(1, 0, 1);
    final v102 = Version(1, 0, 2);

    test('최소 이상, 권장 미만이면 띄움', () {
      expect(
        shouldRecommendUpdate(
          app: v100,
          minimum: v100,
          recommended: v101,
          dismissed: null,
        ),
        isTrue,
      );
    });

    test('권장 이상이거나 권장이 없으면 안 띄움', () {
      for (final recommended in [v100, null]) {
        expect(
          shouldRecommendUpdate(
            app: v100,
            minimum: v100,
            recommended: recommended,
            dismissed: null,
          ),
          isFalse,
        );
      }
      expect(
        shouldRecommendUpdate(
          app: v102,
          minimum: v100,
          recommended: v101,
          dismissed: null,
        ),
        isFalse,
      );
    });

    test('최소 미만이면 강제 업데이트 화면만이라 안 띄움', () {
      expect(
        shouldRecommendUpdate(
          app: v100,
          minimum: v101,
          recommended: v102,
          dismissed: null,
        ),
        isFalse,
      );
    });

    test('"나중에"를 고른 같은 권장 버전이면 안 띄우고, 더 높은 권장 버전이면 다시 띄움', () {
      expect(
        shouldRecommendUpdate(
          app: v100,
          minimum: v100,
          recommended: v101,
          dismissed: v101,
        ),
        isFalse,
      );
      expect(
        shouldRecommendUpdate(
          app: v100,
          minimum: v100,
          recommended: v102,
          dismissed: v101,
        ),
        isTrue,
      );
    });
  });
}
