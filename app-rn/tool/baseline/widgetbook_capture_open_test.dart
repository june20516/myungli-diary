// 눌러야 펼쳐지는 use case가 수집 앱에서 오류 없이 열리는지 봅니다(빌드하기 전 확인용).
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:myungli_diary_widgetbook/capture_catalog.dart';

void main() {
  final openers = captureCases().where(
    (c) => RegExp('(/sheet/|/dialog/|/toast/눌러서)').hasMatch(c.path),
  );
  for (final target in openers) {
    testWidgets('${target.theme} ${target.path}', (tester) async {
      await tester.pumpWidget(captureWidgetbook(target));
      await tester.pumpAndSettle();
      await tester.tap(find.byType(FilledButton).first);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 600));
      expect(tester.takeException(), isNull);
      expect(find.byType(ErrorWidget), findsNothing);
      // 토스트가 스스로 사라질 때까지 기다립니다.
      await tester.pump(const Duration(seconds: 5));
      await tester.pumpAndSettle();
    });
  }
}
