// Widgetbook 기준 그림 수집용 진입점(계획 3-0-1). prepare_widgetbook.sh가 Widgetbook 사본의
// lib/main_capture.dart로 넣습니다. use case를 한 번에 하나씩 미리보기로 띄우고, 왼쪽 아래 투명 칸을
// 누르면 다음으로 갑니다. 지금 차례는 접근성 식별자 `capture.<차례>`로 알립니다.
import 'package:flutter/material.dart';
import 'package:myungli_diary_widgetbook/capture_catalog.dart';

/// 찍을 차례만 쉼표로(`--dart-define=CAPTURE_ONLY=33,88`). 비우면 전부입니다.
const _only = String.fromEnvironment('CAPTURE_ONLY');

void main() => runApp(const CaptureApp());

class CaptureApp extends StatefulWidget {
  const CaptureApp({super.key});

  @override
  State<CaptureApp> createState() => _CaptureAppState();
}

class _CaptureAppState extends State<CaptureApp> {
  final List<CaptureCase> _cases = captureCases();
  late final List<int> _shots = _only.isEmpty
      ? List.generate(_cases.length, (index) => index)
      : _only.split(',').map(int.parse).toList();
  int _shot = 0;

  int get _index => _shots[_shot];

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.ltr,
      child: Stack(
        children: [
          // 미리보기는 화면 맨 위부터 그리므로 상태 줄과 겹치지 않게 내립니다.
          Positioned.fill(
            child: SafeArea(
              bottom: false,
              child: KeyedSubtree(
                key: ValueKey(_index),
                child: captureWidgetbook(_cases[_index]),
              ),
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
                    setState(() => _shot = (_shot + 1) % _shots.length),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
