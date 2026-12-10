import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:myungli_diary/app/splash/splash_open_host.dart';
import 'package:myungli_diary/app/splash/splash_open_spec.dart';
import 'package:myungli_diary/design/tokens/gen/tokens.g.dart';

import '../support/golden.dart';

/// 전화기 화면 크기(논리 px)와 상태 바, 홈 표시줄 자리. 책이 안전 영역이 아니라 화면
/// 전체의 가운데에 놓이는지 보려고 위아래 여백을 다르게 둡니다.
const Size _phone = Size(390, 844);
const double _gap = 16;

/// 보이는 때: 닫힌 책(네이티브와 같은 첫 프레임), 커짐 끝, 표지가 서는 때, 속지가 넘어가는
/// 때, 펼친 끝 모습.
const List<int> _moments = [0, 420, 770, 960, 1220];

Widget _phoneAt(Color background, int ms) => SizedBox.fromSize(
  size: _phone,
  child: ColoredBox(
    color: background,
    child: Padding(
      padding: const EdgeInsets.only(top: 47, bottom: 34),
      child: OverflowBox(
        maxHeight: _phone.height,
        child: Center(
          child: SplashOpenBook(
            frame: SplashOpenSpec.frameAt(Duration(milliseconds: ms)),
          ),
        ),
      ),
    ),
  ),
);

Widget _row(Color background) => Row(
  mainAxisSize: MainAxisSize.min,
  children: [
    for (final (i, ms) in _moments.indexed) ...[
      if (i > 0) const SizedBox(width: _gap),
      _phoneAt(background, ms),
    ],
  ],
);

void main() {
  goldenTest('스플래시 열림 애니메이션 단계(라이트, 다크, V151, D157 ⑦)', (tester) async {
    tester.view
      ..devicePixelRatio = 1
      ..physicalSize = Size(
        _phone.width * _moments.length + _gap * (_moments.length + 1),
        _phone.height * 2 + _gap * 3,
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
                padding: const EdgeInsets.all(_gap),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    _row(lightColors.bgBase),
                    const SizedBox(height: _gap),
                    _row(darkColors.bgBase),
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
    // 층 그림(WebP)을 줄여 그려 runner CPU마다 화소 몇 개가 다릅니다(CI 41화소, 약 0.001%).
    await expectGoldenWithin(
      find.byKey(key),
      'splash_open.png',
      maxDiffRate: 0.0001,
    );
  });
}
