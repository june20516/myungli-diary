import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:myungli_diary/app/entry/entry_providers.dart';
import 'package:myungli_diary/app/entry/entry_state.dart';
import 'package:myungli_diary/app/screens/launch_screen.dart';
import 'package:myungli_diary/app/splash/splash_open_gate.dart';
import 'package:myungli_diary/app/splash/splash_open_host.dart';
import 'package:myungli_diary/app/splash/splash_open_spec.dart';
import 'package:myungli_diary/core/api/app_error.dart';
import 'package:myungli_diary/core/l10n/gen/app_localizations.dart';
import 'package:myungli_diary/core/platform/fakes.dart';
import 'package:myungli_diary/core/platform/native_splash.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/design/components/feedback/error_state.dart';
import 'package:myungli_diary/design/interaction/patterns.dart';
import 'package:myungli_diary/design/theme/app_theme.dart';
import 'package:myungli_diary/design/tokens/gen/tokens.g.dart';
import 'package:myungli_diary/testing/covers.dart';

/// 테스트가 끝낼 때를 정하는 진입 계산 대역.
final class _HeldEntry extends EntryController {
  new(this.result);

  final Completer<EntrySnapshot> result;

  @override
  Future<EntrySnapshot> build() => result.future;
}

const _ready = EntrySnapshot(EntryState.signedOut, null);

final class _Launch {
  new(this.tester, this.entry);

  final WidgetTester tester;
  final Completer<EntrySnapshot> entry;

  ProviderContainer get container =>
      ProviderScope.containerOf(tester.element(find.byType(SplashOpenHost)));

  Finder get overlay => find.byKey(SplashOpenHost.overlayKey);

  /// 지금 그리는 열림 모습. 책이 없으면 null입니다.
  SplashOpenFrame? get frame {
    final book = find.byType(SplashOpenBook);
    if (book.evaluate().isEmpty) return null;
    return tester.widget<SplashOpenBook>(book).frame;
  }

  /// 첫 프레임 시각부터 [elapsed]만큼 흘립니다.
  Future<void> advance(Duration elapsed) => tester.pump(elapsed);
}

/// 테스트가 걷힐 때를 정하는 네이티브 스플래시 대역.
final class _HeldSplash implements NativeSplash {
  final Completer<void> gone = Completer<void>();

  @override
  Future<void> untilGone() => gone.future;
}

/// launch 위에 열림 덮개를 얹어 띄우고 층 그림을 읽힙니다(첫 프레임 = 시각 0).
Future<_Launch> _start(
  WidgetTester tester, {
  Brightness brightness = Brightness.light,
  bool reduceMotion = false,
  bool loadImages = true,
  NativeSplash splash = const NoNativeSplash(),
}) async {
  // 읽기를 늦추는 시험은 끝나지 않는 읽기를 줍니다.
  Future<void> neverLoads(BuildContext _) => Completer<void>().future;
  final preload = loadImages ? SplashOpenHost.precacheLayers : neverLoads;
  final entry = Completer<EntrySnapshot>();
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        entryStateProvider.overrideWith(() => _HeldEntry(entry)),
        crashReporterProvider.overrideWithValue(FakeCrashReporter()),
        nativeSplashProvider.overrideWithValue(splash),
      ],
      child: MediaQuery(
        data: MediaQueryData(disableAnimations: reduceMotion),
        child: MaterialApp(
          locale: const Locale('ko'),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          theme: buildTheme(brightness: brightness, locale: const Locale('ko')),
          builder: (context, child) =>
              SplashOpenHost(preload: preload, child: child!),
          home: const LaunchScreen(),
        ),
      ),
    ),
  );
  if (loadImages) {
    // 층 그림은 실제 I/O로 읽습니다. 다 읽으면 그 프레임이 시각 0입니다.
    for (var i = 0; i < 20; i++) {
      await tester.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 20)),
      );
      await tester.pump();
      if (find.byType(SplashOpenBook).evaluate().isNotEmpty) break;
    }
    expect(find.byType(SplashOpenBook), findsOneWidget, reason: '층 그림을 읽음');
  }
  return _Launch(tester, entry);
}

bool _contentBlurred(WidgetTester tester) => tester
    .widgetList<ImageFiltered>(
      find.ancestor(
        of: find.byType(LaunchScreen),
        matching: find.byType(ImageFiltered),
      ),
    )
    .any((filter) => filter.enabled);

void main() {
  group('스플래시 열림 애니메이션(design 결정 V151, D157 ⑦ 개정)', () {
    for (final brightness in Brightness.values) {
      testWidgets('${brightness.name}: 네이티브 표지 자리의 닫힌 책에서 시작합니다', (
        tester,
      ) async {
        covers(const Covers(decisions: ['D157']));
        final launch = await _start(tester, brightness: brightness);

        final frame = launch.frame!;
        expect(frame.scale, 1);
        expect(frame.flips.map((flip) => flip.angle), everyElement(0));
        // 화면 전체(안전 영역이 아님) 가운데의 288 캔버스입니다.
        final book = find.byType(SplashOpenBook);
        expect(tester.getSize(book), const Size.square(SplashOpenSpec.canvas));
        expect(tester.getCenter(book), tester.getCenter(find.byType(Scaffold)));
        final background = tester.widget<ColoredBox>(
          find.descendant(
            of: launch.overlay,
            matching: find.byType(ColoredBox),
          ),
        );
        expect(
          background.color,
          brightness == Brightness.light
              ? lightColors.bgBase
              : darkColors.bgBase,
        );
        launch.entry.complete(_ready);
        await tester.pumpAndSettle();
      });
    }

    testWidgets('네이티브 스플래시가 걷힐 때까지 닫힌 책 그대로이고 그 뒤에 커집니다(#1699)', (
      tester,
    ) async {
      final splash = _HeldSplash();
      final launch = await _start(tester, splash: splash);
      // 첫 프레임이 그려지고 네이티브 스플래시가 걷히는 동안은 시간이 흘러도 배율 1입니다.
      for (var i = 0; i < 6; i++) {
        expect(launch.frame!.scale, 1, reason: '걷히기 전 ${i * 100}ms');
        expect(launch.frame!.flips.map((flip) => flip.angle), everyElement(0));
        await launch.advance(const Duration(milliseconds: 100));
      }
      splash.gone.complete();
      await tester.pump();
      expect(launch.frame!.scale, 1, reason: '걷힌 뒤 첫 프레임');
      await launch.advance(const Duration(milliseconds: 16));
      await launch.advance(SplashOpenSpec.growDuration);
      expect(launch.frame!.scale, closeTo(SplashOpenSpec.growScale, 0.001));
      launch.entry.complete(_ready);
      await tester.pumpAndSettle();
      expect(launch.overlay, findsNothing);
    });

    testWidgets('커진 뒤 표지와 속지 두 장이 넘어가 펼친 끝 모습이 됩니다', (tester) async {
      final launch = await _start(tester);

      await launch.advance(SplashOpenSpec.growDuration);
      expect(launch.frame!.scale, SplashOpenSpec.growScale);
      expect(launch.frame!.flips.map((flip) => flip.angle), everyElement(0));

      await launch.advance(const Duration(milliseconds: 400));
      final turning = launch.frame!;
      expect(
        turning.flips
            .singleWhere((f) => f.layer == SplashFlipLayer.cover)
            .angle,
        inExclusiveRange(0, 180),
      );

      await launch.advance(const Duration(milliseconds: 400));
      final opened = launch.frame!;
      expect(opened.flips.map((flip) => flip.angle), everyElement(180));
      expect(opened.slideX, SplashOpenSpec.slideX);
      expect(opened.shadowLeftOpacity, 1);
      launch.entry.complete(_ready);
      await tester.pumpAndSettle();
    });

    testWidgets('진입 계산이 먼저 끝나도 펼친 끝 모습 뒤에 다음 화면이 스밉니다', (tester) async {
      final launch = await _start(tester);
      launch.entry.complete(_ready);

      await launch.advance(const Duration(milliseconds: 1000));
      expect(launch.overlay, findsOneWidget);
      expect(_contentBlurred(tester), isFalse);

      // 펼친 끝 모습에 닿은 다음 프레임부터 스밉니다.
      await launch.advance(const Duration(milliseconds: 230));
      await launch.advance(const Duration(milliseconds: 100));
      // 스미는 동안 다음 화면은 흐림 8에서 맑아지고 덮개는 옅어집니다.
      expect(_contentBlurred(tester), isTrue);
      final fading = tester.widget<Opacity>(
        find
            .descendant(of: launch.overlay, matching: find.byType(Opacity))
            .first,
      );
      expect(fading.opacity, inExclusiveRange(0, 1));

      await launch.advance(InteractionPattern.appearSeep.duration);
      expect(launch.overlay, findsNothing);
      expect(_contentBlurred(tester), isFalse);
    });

    testWidgets('진입 계산이 늦으면 펼친 끝 모습으로 기다립니다', (tester) async {
      final launch = await _start(tester);

      await launch.advance(const Duration(seconds: 5));
      expect(launch.overlay, findsOneWidget);
      expect(launch.frame!.flips.map((flip) => flip.angle), everyElement(180));

      launch.entry.complete(_ready);
      await tester.pump();
      await tester.pumpAndSettle();
      expect(launch.overlay, findsNothing);
    });

    testWidgets('동작 줄이기면 닫힌 책 그대로 있다가 다음 화면이 투명도만으로 나타납니다', (tester) async {
      final launch = await _start(tester, reduceMotion: true);

      await launch.advance(const Duration(seconds: 2));
      expect(launch.frame!.scale, 1);
      expect(launch.frame!.flips.map((flip) => flip.angle), everyElement(0));

      launch.entry.complete(_ready);
      await tester.pump();
      await launch.advance(const Duration(milliseconds: 100));
      expect(launch.overlay, findsOneWidget);
      expect(_contentBlurred(tester), isFalse);
      await tester.pumpAndSettle();
      expect(launch.overlay, findsNothing);
    });

    testWidgets('광고 동의 창은 펼친 끝 모습 뒤 책을 거두고 바탕만 남긴 다음 뜹니다', (tester) async {
      final launch = await _start(tester);
      await launch.advance(const Duration(milliseconds: 300));

      var cleared = false;
      unawaited(
        launch.container
            .read(splashOpenGateProvider.notifier)
            .clearForWindow()
            .then((_) => cleared = true),
      );
      await launch.advance(const Duration(milliseconds: 800));
      // 아직 펼치는 중이라 창은 기다립니다.
      expect(cleared, isFalse);
      expect(launch.frame, isNotNull);

      // 펼친 끝 모습에 닿은 다음 프레임부터 책을 거둡니다.
      await launch.advance(const Duration(milliseconds: 150));
      await tester.pump();
      // 시간이 지난 다음 프레임에 끝난 것으로 칩니다.
      await launch.advance(InteractionPattern.disappearSeep.duration);
      await launch.advance(const Duration(milliseconds: 16));
      expect(cleared, isTrue);
      expect(launch.frame, isNull);
      expect(launch.overlay, findsOneWidget, reason: '바탕은 남음');

      launch.entry.complete(_ready);
      await tester.pump();
      await tester.pumpAndSettle();
      expect(launch.overlay, findsNothing);
    });

    testWidgets('진입 계산이 실패하면 펼친 뒤 오류가 스며 보입니다', (tester) async {
      final launch = await _start(tester);
      launch.entry.completeError(const OfflineError());

      await tester.pumpAndSettle();
      expect(launch.overlay, findsNothing);
      expect(find.byType(ErrorState), findsOneWidget);
    });

    testWidgets('층 그림을 한계 안에 읽지 못해도 기다리지 않고 시작합니다', (tester) async {
      final launch = await _start(tester, loadImages: false);
      expect(launch.frame, isNull);

      await launch.advance(SplashOpenHost.imageWait);
      expect(launch.frame, isNotNull);
      launch.entry.complete(_ready);
      await tester.pumpAndSettle();
    });

    testWidgets('첫 프레임은 층 그림을 읽을 때까지만 미루고 1초 한계 뒤 반드시 보냅니다', (tester) async {
      // 앱 실행처럼 아직 엔진에 프레임을 보내지 않은 상태에서 시작합니다.
      tester.binding.resetFirstFrameSent();
      final launch = await _start(tester, loadImages: false);
      expect(tester.binding.sendFramesToEngine, isFalse);

      await launch.advance(SplashOpenHost.imageWait);
      expect(tester.binding.sendFramesToEngine, isTrue);
      launch.entry.complete(_ready);
      await tester.pumpAndSettle();
    });

    testWidgets('앱이 뒤로 갔다 돌아와도 프레임 미룸이 다시 걸리지 않습니다', (tester) async {
      tester.binding.resetFirstFrameSent();
      final launch = await _start(tester);
      expect(tester.binding.sendFramesToEngine, isTrue);
      launch.entry.complete(_ready);
      await tester.pumpAndSettle();
      expect(launch.overlay, findsNothing);

      // OS 설정 화면으로 나갔다 돌아옵니다.
      [
        AppLifecycleState.inactive,
        AppLifecycleState.hidden,
        AppLifecycleState.paused,
        AppLifecycleState.hidden,
        AppLifecycleState.inactive,
        AppLifecycleState.resumed,
      ].forEach(tester.binding.handleAppLifecycleStateChanged);
      await tester.pump();
      expect(tester.binding.sendFramesToEngine, isTrue);
      expect(launch.overlay, findsNothing);
    });

    testWidgets('덮개는 스크린리더가 읽지 않고 launch의 불러오는 중은 남습니다', (tester) async {
      final handle = tester.ensureSemantics();
      final launch = await _start(tester);

      expect(
        find.descendant(
          of: launch.overlay,
          matching: find.bySemanticsLabel(RegExp('.+')),
        ),
        findsNothing,
      );
      // skeleton은 300ms 뒤에 알립니다(V66).
      await launch.advance(const Duration(milliseconds: 400));
      expect(find.bySemanticsLabel(RegExp('불러오는 중')), findsOneWidget);
      launch.entry.complete(_ready);
      await tester.pumpAndSettle();
      handle.dispose();
    });
  });

  test('덮개가 없으면 창을 미루지 않습니다', () async {
    final container = ProviderContainer.test();
    await container.read(splashOpenGateProvider.notifier).clearForWindow();
    expect(container.read(splashOpenGateProvider), isFalse);
  });
}
