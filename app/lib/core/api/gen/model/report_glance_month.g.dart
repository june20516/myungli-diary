// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_glance_month.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportGlanceMonthCWProxy {
  ReportGlanceMonth start(String? start);

  ReportGlanceMonth end(String? end);

  ReportGlanceMonth text(ReportText text);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportGlanceMonth(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportGlanceMonth(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportGlanceMonth call({String? start, String? end, ReportText text});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportGlanceMonth.copyWith(...)` or call `instanceOfReportGlanceMonth.copyWith.fieldName(value)` for a single field.
class _$ReportGlanceMonthCWProxyImpl implements _$ReportGlanceMonthCWProxy {
  const _$ReportGlanceMonthCWProxyImpl(this._value);

  final ReportGlanceMonth _value;

  @override
  ReportGlanceMonth start(String? start) => call(start: start);

  @override
  ReportGlanceMonth end(String? end) => call(end: end);

  @override
  ReportGlanceMonth text(ReportText text) => call(text: text);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportGlanceMonth(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportGlanceMonth(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportGlanceMonth call({
    Object? start = const $CopyWithPlaceholder(),
    Object? end = const $CopyWithPlaceholder(),
    Object? text = const $CopyWithPlaceholder(),
  }) {
    return ReportGlanceMonth(
      start: start == const $CopyWithPlaceholder()
          ? _value.start
          // ignore: cast_nullable_to_non_nullable
          : start as String?,
      end: end == const $CopyWithPlaceholder()
          ? _value.end
          // ignore: cast_nullable_to_non_nullable
          : end as String?,
      text: text == const $CopyWithPlaceholder() || text == null
          ? _value.text
          // ignore: cast_nullable_to_non_nullable
          : text as ReportText,
    );
  }
}

extension $ReportGlanceMonthCopyWith on ReportGlanceMonth {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportGlanceMonth.copyWith(...)` or `instanceOfReportGlanceMonth.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportGlanceMonthCWProxy get copyWith =>
      _$ReportGlanceMonthCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportGlanceMonth _$ReportGlanceMonthFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportGlanceMonth', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['text']);
      final val = ReportGlanceMonth(
        start: $checkedConvert('start', (v) => v as String?),
        end: $checkedConvert('end', (v) => v as String?),
        text: $checkedConvert(
          'text',
          (v) => ReportText.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ReportGlanceMonthToJson(ReportGlanceMonth instance) =>
    <String, dynamic>{
      'start': ?instance.start,
      'end': ?instance.end,
      'text': instance.text.toJson(),
    };
