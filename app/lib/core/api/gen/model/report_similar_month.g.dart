// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_similar_month.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportSimilarMonthCWProxy {
  ReportSimilarMonth start(String start);

  ReportSimilarMonth end(String end);

  ReportSimilarMonth text(ReportText text);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportSimilarMonth(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportSimilarMonth(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportSimilarMonth call({String start, String end, ReportText text});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportSimilarMonth.copyWith(...)` or call `instanceOfReportSimilarMonth.copyWith.fieldName(value)` for a single field.
class _$ReportSimilarMonthCWProxyImpl implements _$ReportSimilarMonthCWProxy {
  const _$ReportSimilarMonthCWProxyImpl(this._value);

  final ReportSimilarMonth _value;

  @override
  ReportSimilarMonth start(String start) => call(start: start);

  @override
  ReportSimilarMonth end(String end) => call(end: end);

  @override
  ReportSimilarMonth text(ReportText text) => call(text: text);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportSimilarMonth(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportSimilarMonth(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportSimilarMonth call({
    Object? start = const $CopyWithPlaceholder(),
    Object? end = const $CopyWithPlaceholder(),
    Object? text = const $CopyWithPlaceholder(),
  }) {
    return ReportSimilarMonth(
      start: start == const $CopyWithPlaceholder() || start == null
          ? _value.start
          // ignore: cast_nullable_to_non_nullable
          : start as String,
      end: end == const $CopyWithPlaceholder() || end == null
          ? _value.end
          // ignore: cast_nullable_to_non_nullable
          : end as String,
      text: text == const $CopyWithPlaceholder() || text == null
          ? _value.text
          // ignore: cast_nullable_to_non_nullable
          : text as ReportText,
    );
  }
}

extension $ReportSimilarMonthCopyWith on ReportSimilarMonth {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportSimilarMonth.copyWith(...)` or `instanceOfReportSimilarMonth.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportSimilarMonthCWProxy get copyWith =>
      _$ReportSimilarMonthCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportSimilarMonth _$ReportSimilarMonthFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportSimilarMonth', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['start', 'end', 'text']);
      final val = ReportSimilarMonth(
        start: $checkedConvert('start', (v) => v as String),
        end: $checkedConvert('end', (v) => v as String),
        text: $checkedConvert(
          'text',
          (v) => ReportText.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ReportSimilarMonthToJson(ReportSimilarMonth instance) =>
    <String, dynamic>{
      'start': instance.start,
      'end': instance.end,
      'text': instance.text.toJson(),
    };
