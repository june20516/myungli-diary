import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:myungli_diary/app/entry/update_recommend.dart';
import 'package:myungli_diary/core/ia/gen/ia.g.dart';
import 'package:myungli_diary/core/l10n/gen/app_localizations_ko.dart';
import 'package:myungli_diary/core/platform/fakes.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/core/storage/device_flags.dart';
import 'package:myungli_diary/design/components/feedback/dialog.dart';

import '../support/app_harness.dart';
import '../support/onboarding_steps.dart';

final _ko = AppLocalizationsKo();
final Finder _dialog = find.byKey(
  const ValueKey(SlotIds.todayUpdateRecommendHead),
);

Future<ProviderContainer> _openToday(
  WidgetTester tester, {
  String scenario = 'update-recommend',
}) async {
  final container = await pumpApp(tester, scenario: scenario);
  await pumpUntilScreen(tester, ScreenIds.today);
  await settleWithIo(tester);
  return container;
}

Future<String?> _dismissed(WidgetTester tester, ProviderContainer container) =>
    tester
        .runAsync(
          () => container
              .read(deviceFlagsStoreProvider)
              .readString(updateRecommendDismissedKey),
        )
        .then((value) => value);

/// 권장 판정을 다시 돌립니다(다음 실행이나 앱 설정을 다시 받은 것처럼).
Future<void> _recheck(WidgetTester tester, ProviderContainer container) async {
  container.invalidate(updateRecommendationProvider);
  await settleWithIo(tester);
}

void main() {
  testWidgets('최소 이상, 권장 미만이면 오늘 화면에 권장 대화창이 한 번 뜹니다(D154)', (tester) async {
    await _openToday(tester);
    expect(_dialog, findsOneWidget);
    expect(find.text(_ko.todayUpdateRecommendHead), findsOneWidget);
    expect(find.text(_ko.todayUpdateRecommendBody), findsOneWidget);
    expect(find.text(_ko.todayUpdateRecommendCtaUpdate), findsOneWidget);
    expect(find.text(_ko.todayUpdateRecommendCtaLater), findsOneWidget);
  });

  testWidgets('"나중에"를 누르면 그 권장 버전을 남기고 다시 계산해도 뜨지 않습니다', (tester) async {
    final container = await _openToday(tester);
    await tester.tap(find.byKey(DialogCard.cancelKey));
    await settleWithIo(tester);
    expect(_dialog, findsNothing);
    expect(await _dismissed(tester, container), '1.0.1');

    await _recheck(tester, container);
    expect(_dialog, findsNothing);
  });

  testWidgets('바깥을 눌러 닫아도 "나중에"와 같습니다', (tester) async {
    final container = await _openToday(tester);
    await tester.tapAt(const Offset(5, 5));
    await settleWithIo(tester);
    expect(_dialog, findsNothing);
    expect(await _dismissed(tester, container), '1.0.1');
  });

  testWidgets('"업데이트"는 스토어로 가고, 같은 실행에서는 다시 뜨지 않습니다', (tester) async {
    final container = await _openToday(tester);
    final store = container.read(storeLauncherProvider) as FakeStoreLauncher;
    await tester.tap(find.byKey(DialogCard.confirmKey));
    await settleWithIo(tester);
    expect(store.opened, 1);
    expect(_dialog, findsNothing);
    // 업데이트하지 않고 돌아오면 다음 실행에 다시 묻도록 기록은 남기지 않습니다.
    expect(await _dismissed(tester, container), isNull);

    await _recheck(tester, container);
    expect(_dialog, findsNothing);
  });

  testWidgets('더 높은 권장 버전을 "나중에"로 남긴 기기는 이 권장 버전으로 묻지 않고, '
      '낮은 버전을 남겼으면 다시 묻습니다', (tester) async {
    final container = await _openToday(tester);
    await tester.tap(find.byKey(DialogCard.cancelKey));
    await settleWithIo(tester);

    await tester.runAsync(
      () => container
          .read(deviceFlagsStoreProvider)
          .writeString(updateRecommendDismissedKey, value: '1.0.0'),
    );
    // 이번 실행에서 이미 띄운 버전은 다시 띄우지 않으므로 새 실행처럼 표시를 지웁니다.
    container.invalidate(updateRecommendControllerProvider);
    await _recheck(tester, container);
    expect(_dialog, findsOneWidget);
  });

  testWidgets('권장 필드가 없으면 뜨지 않습니다', (tester) async {
    await _openToday(tester, scenario: 'member');
    expect(_dialog, findsNothing);
  });

  testWidgets('최소 미만이면 강제 업데이트 화면만 보이고 권장 대화창은 없습니다', (tester) async {
    await pumpApp(tester, scenario: 'force-update');
    await pumpUntilScreen(tester, ScreenIds.forceUpdate);
    await settleWithIo(tester);
    expect(_dialog, findsNothing);
  });
}
