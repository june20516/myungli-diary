// 수집 목록을 CAPTURE_LIST 파일에 `차례<TAB>테마<TAB>경로`로 씁니다(make_widgetbook_flow.py 입력).
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:myungli_diary_widgetbook/capture_catalog.dart';

void main() {
  test('수집 목록을 씁니다', () {
    final cases = captureCases();
    expect(cases, isNotEmpty);
    expect({for (final c in cases) '${c.theme}/${c.path}'}, hasLength(cases.length));
    File(Platform.environment['CAPTURE_LIST']!).writeAsStringSync([
      for (final (index, c) in cases.indexed) '$index\t${c.theme}\t${c.path}\n',
    ].join());
  });
}
