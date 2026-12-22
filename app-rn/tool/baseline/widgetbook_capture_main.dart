// Widgetbook 기준 그림 수집용 진입점(계획 3-0-1). prepare_widgetbook.sh가 Widgetbook 사본의
// lib/main_capture.dart로 넣습니다. use case를 한 번에 하나씩 미리보기로 띄우고, 왼쪽 아래 투명 칸을
// 누르면 다음으로 갑니다. 지금 차례는 접근성 식별자 `capture.<차례>`로 알립니다.
import 'package:flutter/material.dart';
import 'package:myungli_diary_widgetbook/capture_catalog.dart';

void main() => runApp(const CaptureApp());

class CaptureApp extends StatefulWidget {
  const CaptureApp({super.key});

  @override
  State<CaptureApp> createState() => _CaptureAppState();
}

class _CaptureAppState extends State<CaptureApp> {
  final List<CaptureCase> _cases = captureCases();
  int _index = 0;

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.ltr,
      child: Stack(
        children: [
          Positioned.fill(
            child: KeyedSubtree(
              key: ValueKey(_index),
              child: captureWidgetbook(_cases[_index]),
            ),
          ),
          Positioned(
            left: 0,
            bottom: 0,
            width: 64,
            height: 64,
            child: Semantics(
              identifier: 'capture.$_index',
              label: 'capture $_index',
              container: true,
              button: true,
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: () =>
                    setState(() => _index = (_index + 1) % _cases.length),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
