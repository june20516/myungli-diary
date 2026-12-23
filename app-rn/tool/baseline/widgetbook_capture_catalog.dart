// Widgetbook의 use case 전체를 라이트와 다크로 펼친 수집 목록(계획 3-0-1).
// 앱(main_capture.dart)과 목록 출력 시험(capture_list_test.dart)이 같은 순서를 씁니다.
import 'package:flutter/material.dart';
import 'package:myungli_diary/core/l10n/gen/app_localizations.dart';
import 'package:myungli_diary/design/theme/app_theme.dart';
import 'package:myungli_diary_widgetbook/main.dart';
import 'package:widgetbook/widgetbook.dart';

/// 수집할 테마 이름(Widgetbook 테마 add-on의 이름).
const captureThemes = ['라이트', '다크'];

/// 찍을 그림 하나: use case 경로와 테마 이름.
class CaptureCase {
  const CaptureCase(this.path, this.theme);

  final String path;
  final String theme;
}

/// `MyungliWidgetbook.build`는 context를 쓰지 않으므로 설정만 읽을 때는 빈 context를 줍니다.
class _UnusedContext implements BuildContext {
  const _UnusedContext();

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

final Widgetbook _catalog =
    const MyungliWidgetbook().build(const _UnusedContext()) as Widgetbook;

/// 라이트 전체 다음에 다크 전체.
List<CaptureCase> captureCases() {
  final paths = WidgetbookRoot(children: _catalog.directories).leaves
      .whereType<WidgetbookUseCase>()
      .map((useCase) => useCase.path)
      .toList();
  return [
    for (final theme in captureThemes)
      for (final path in paths) CaptureCase(path, theme),
  ];
}

/// 기기의 언어. 번역이 없는 언어면 한국어입니다.
Locale _deviceLocale() {
  final device = WidgetsBinding.instance.platformDispatcher.locale;
  return AppLocalizations.supportedLocales.firstWhere(
    (locale) => locale.languageCode == device.languageCode,
    orElse: () => const Locale('ko'),
  );
}

/// [target]만 미리보기로 띄운 Widgetbook. 언어와 글자 크기는 기기 설정을 따릅니다.
Widget captureWidgetbook(CaptureCase target) {
  final locale = _deviceLocale();
  // 글자 크기 add-on은 기기의 배율을 1로 덮습니다.
  final addons = _catalog.addons!.where((a) => a is! TextScaleAddon).toList();
  final themeAddon = addons.whereType<MaterialThemeAddon>().single;
  final localeAddon = addons.whereType<LocalizationAddon>().single;
  final theme = buildTheme(
    brightness: target.theme == '다크' ? Brightness.dark : Brightness.light,
    locale: locale,
  );
  return Widgetbook.material(
    directories: _catalog.directories,
    addons: addons,
    // add-on은 use case 안쪽에만 테마와 번역을 넣습니다. 대화창과 시트는 그 바깥 앱(appBuilder)에,
    // 토스트는 맨 바깥 Widgetbook 앱에 뜨므로 두 곳에도 같은 값을 넣습니다.
    lightTheme: theme,
    darkTheme: theme,
    appBuilder: (context, child) => MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: theme,
      locale: locale,
      supportedLocales: AppLocalizations.supportedLocales,
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      home: Material(child: child),
    ),
    initialRoute: Uri(
      path: '/',
      queryParameters: {
        'path': target.path,
        themeAddon.groupName: '{name:${target.theme}}',
        localeAddon.groupName: '{name:${locale.toLanguageTag()}}',
        'preview': '',
      },
    ).toString(),
  );
}
