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
  group('launch(design 결정 V150, V151, D157 ⑦)', () {
    for (final brightness in Brightness.values) {
      testWidgets('loading이면 ${brightness.name} bg.base 바탕만 그립니다(책은 열림 덮개)', (
        tester,
      ) async {
        covers(const Covers(decisions: ['D157']));
        await _pump(tester, _PendingEntry.new, brightness: brightness);

        expect(find.byType(Image), findsNothing);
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

    testWidgets('오프라인 오류는 error-state입니다', (tester) async {
      await _pump(tester, _OfflineEntry.new);
      await tester.pump();

      expect(find.byType(ErrorState), findsOneWidget);
      expect(find.byType(Image), findsNothing);
    });
  });
}
