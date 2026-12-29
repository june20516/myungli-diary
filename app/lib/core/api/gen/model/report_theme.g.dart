// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_theme.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportThemeCWProxy {
  ReportTheme title(RenderedText title);

  ReportTheme paragraphs(List<RenderedText> paragraphs);

  ReportTheme meetings(List<ReportMeeting> meetings);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportTheme(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportTheme(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportTheme call({
    RenderedText title,
    List<RenderedText> paragraphs,
    List<ReportMeeting> meetings,
  });
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportTheme.copyWith(...)` or call `instanceOfReportTheme.copyWith.fieldName(value)` for a single field.
class _$ReportThemeCWProxyImpl implements _$ReportThemeCWProxy {
  const _$ReportThemeCWProxyImpl(this._value);

  final ReportTheme _value;

  @override
  ReportTheme title(RenderedText title) => call(title: title);

  @override
  ReportTheme paragraphs(List<RenderedText> paragraphs) =>
      call(paragraphs: paragraphs);

  @override
  ReportTheme meetings(List<ReportMeeting> meetings) =>
      call(meetings: meetings);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportTheme(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportTheme(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportTheme call({
    Object? title = const $CopyWithPlaceholder(),
    Object? paragraphs = const $CopyWithPlaceholder(),
    Object? meetings = const $CopyWithPlaceholder(),
  }) {
    return ReportTheme(
      title: title == const $CopyWithPlaceholder() || title == null
          ? _value.title
          // ignore: cast_nullable_to_non_nullable
          : title as RenderedText,
      paragraphs:
          paragraphs == const $CopyWithPlaceholder() || paragraphs == null
          ? _value.paragraphs
          // ignore: cast_nullable_to_non_nullable
          : paragraphs as List<RenderedText>,
      meetings: meetings == const $CopyWithPlaceholder() || meetings == null
          ? _value.meetings
          // ignore: cast_nullable_to_non_nullable
          : meetings as List<ReportMeeting>,
    );
  }
}

extension $ReportThemeCopyWith on ReportTheme {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportTheme.copyWith(...)` or `instanceOfReportTheme.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportThemeCWProxy get copyWith => _$ReportThemeCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportTheme _$ReportThemeFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportTheme', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['title', 'paragraphs', 'meetings']);
      final val = ReportTheme(
        title: $checkedConvert(
          'title',
          (v) => RenderedText.fromJson(v as Map<String, dynamic>),
        ),
        paragraphs: $checkedConvert(
          'paragraphs',
          (v) => (v as List<dynamic>)
              .map((e) => RenderedText.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
        meetings: $checkedConvert(
          'meetings',
          (v) => (v as List<dynamic>)
              .map((e) => ReportMeeting.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ReportThemeToJson(ReportTheme instance) =>
    <String, dynamic>{
      'title': instance.title.toJson(),
      'paragraphs': instance.paragraphs.map((e) => e.toJson()).toList(),
      'meetings': instance.meetings.map((e) => e.toJson()).toList(),
    };
