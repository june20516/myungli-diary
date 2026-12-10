import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:myungli_diary/app/entry/entry_providers.dart';
import 'package:myungli_diary/app/entry/entry_state.dart';
import 'package:myungli_diary/app/screens/launch_screen.dart';
import 'package:myungli_diary/core/l10n/gen/app_localizations.dart';
import 'package:myungli_diary/core/platform/fakes.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/design/theme/app_theme.dart';

import '../support/golden.dart';

/// 진입 계산이 끝나지 않는 대역(launch `loading`).
final class _PendingEntry extends EntryController {
  @override
  Future<EntrySnapshot> build() => Completer<EntrySnapshot>().future;
}

/// 전화기 화면 크기(논리 px)와 상태 바, 홈 표시줄 자리. 표지가 안전 영역이 아니라
/// 화면 전체의 가운데에 놓이는지 보려고 위아래 여백을 다르게 둡니다.
const Size _phone = Size(390, 844);
const EdgeInsets _systemBars = EdgeInsets.only(top: 47, bottom: 34);

Widget _launch(Brightness brightness) => SizedBox.fromSize(
  size: _phone,
  child: ProviderScope(
    overrides: [
      entryStateProvider.overrideWith(_PendingEntry.new),
      crashReporterProvider.overrideWithValue(FakeCrashReporter()),
    ],
    child: MediaQuery(
      data: const MediaQueryData(size: _phone, padding: _systemBars),
      child: MaterialApp(
        debugShowCheckedModeBanner: false,
        locale: const Locale('ko'),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        theme: buildTheme(brightness: brightness, locale: const Locale('ko')),
        home: const LaunchScreen(),
      ),
    ),
  ),
);

void main() {
  goldenTest('launch loading: 스플래시와 같은 바탕과 표지(라이트, 다크, V150, D157 ⑦)', (
    tester,
  ) async {
    const gap = 16.0;
    tester.view
      ..devicePixelRatio = 1
      ..physicalSize = Size(
        _phone.width * 2 + gap * 3,
        _phone.height + gap * 2,
      );
    addTearDown(tester.view.reset);
    final key = GlobalKey();
    await tester.pumpWidget(
      Directionality(
        textDirection: TextDirection.ltr,
        child: Align(
          alignment: Alignment.topLeft,
          child: RepaintBoundary(
            key: key,
            child: ColoredBox(
              color: const Color(0xFFFFFFFF),
              child: Padding(
                padding: const EdgeInsets.all(gap),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    _launch(Brightness.light),
                    const SizedBox(width: gap),
                    _launch(Brightness.dark),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pump();
    await precacheTreeImages(tester);
    await tester.pump();
    await expectLater(find.byKey(key), matchesGoldenFile('launch_loading.png'));
  });
}
