import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:myungli_diary/app/entry/entry_providers.dart';
import 'package:myungli_diary/app/entry/entry_state.dart';
import 'package:myungli_diary/app/screens/launch_screen.dart';
import 'package:myungli_diary/core/api/app_error.dart';
import 'package:myungli_diary/core/l10n/gen/app_localizations.dart';
import 'package:myungli_diary/core/platform/fakes.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/design/components/feedback/error_state.dart';
import 'package:myungli_diary/design/theme/app_theme.dart';
import 'package:myungli_diary/design/tokens/gen/tokens.g.dart';
import 'package:myungli_diary/testing/covers.dart';

/// 진입 계산이 끝나지 않는 대역(launch `loading`).
final class _PendingEntry extends EntryController {
  @override
  Future<EntrySnapshot> build() => Completer<EntrySnapshot>().future;
}

/// 진입 계산이 오프라인으로 실패하는 대역(launch `offline`).
final class _OfflineEntry extends EntryController {
  @override
  Future<EntrySnapshot> build() => Future.error(const OfflineError());
}

Future<void> _pump(
  WidgetTester tester,
  EntryController Function() entry, {
  Brightness brightness = Brightness.light,
}) async {
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        entryStateProvider.overrideWith(entry),
        crashReporterProvider.overrideWithValue(FakeCrashReporter()),
      ],
      child: MaterialApp(
        locale: const Locale('ko'),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        theme: buildTheme(brightness: brightness, locale: const Locale('ko')),
        home: const LaunchScreen(),
      ),
    ),
  );
  await tester.pump();
}

void main() {
  group('launch 표지(design 결정 V150, D157 ⑦)', () {
    for (final brightness in Brightness.values) {
      testWidgets('loading이면 ${brightness.name} bg.base 위 화면 전체 가운데에 288 표지', (
        tester,
      ) async {
        covers(const Covers(decisions: ['D157']));
        await _pump(tester, _PendingEntry.new, brightness: brightness);

        final mark = find.byKey(LaunchScreen.markKey);
        // 300ms 규칙과 상관없이 첫 프레임부터 보입니다.
        expect(mark, findsOneWidget);
        expect(tester.getSize(mark), const Size.square(LaunchScreen.markSize));
        // 안전 영역이 아니라 화면 전체의 가운데입니다.
        expect(tester.getCenter(mark), tester.getCenter(find.byType(Scaffold)));
        final image = tester.widget<Image>(mark);
        expect((image.image as AssetImage).assetName, LaunchScreen.markAsset);
        final scaffold = tester.widget<Scaffold>(find.byType(Scaffold));
        final theme = Theme.of(tester.element(find.byType(Scaffold)));
        expect(scaffold.backgroundColor, isNull);
        expect(
          theme.scaffoldBackgroundColor,
          brightness == Brightness.light
              ? lightColors.bgBase
              : darkColors.bgBase,
        );
      });
    }

    testWidgets('표지는 스크린리더가 읽지 않습니다', (tester) async {
      final handle = tester.ensureSemantics();
      await _pump(tester, _PendingEntry.new);

      expect(
        find.descendant(
          of: find.byKey(LaunchScreen.markKey),
          matching: find.bySemanticsLabel(RegExp('.+')),
        ),
        findsNothing,
      );
      expect(
        tester.getSemantics(find.byKey(LaunchScreen.markKey)).label,
        isEmpty,
      );
      handle.dispose();
    });

    testWidgets('광고 동의 창이 뜨면 표지를 거두고 바탕만 남깁니다(D157 ⑦)', (tester) async {
      await _pump(tester, _PendingEntry.new);
      expect(find.byKey(LaunchScreen.markKey), findsOneWidget);

      final container = ProviderScope.containerOf(
        tester.element(find.byType(LaunchScreen)),
      );
      container.read(adConsentWindowProvider.notifier).open();
      await tester.pump();

      expect(find.byKey(LaunchScreen.markKey), findsNothing);
      expect(find.byType(ErrorState), findsNothing);
    });

    testWidgets('오프라인 오류는 표지 없이 error-state입니다', (tester) async {
      await _pump(tester, _OfflineEntry.new);
      await tester.pump();

      expect(find.byType(ErrorState), findsOneWidget);
      expect(find.byKey(LaunchScreen.markKey), findsNothing);
    });
  });
}
