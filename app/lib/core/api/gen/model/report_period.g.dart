// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_period.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportPeriodCWProxy {
  ReportPeriod start(String start);

  ReportPeriod end(String end);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportPeriod(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportPeriod(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportPeriod call({String start, String end});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportPeriod.copyWith(...)` or call `instanceOfReportPeriod.copyWith.fieldName(value)` for a single field.
class _$ReportPeriodCWProxyImpl implements _$ReportPeriodCWProxy {
  const _$ReportPeriodCWProxyImpl(this._value);

  final ReportPeriod _value;

  @override
  ReportPeriod start(String start) => call(start: start);

  @override
  ReportPeriod end(String end) => call(end: end);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportPeriod(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportPeriod(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportPeriod call({
    Object? start = const $CopyWithPlaceholder(),
    Object? end = const $CopyWithPlaceholder(),
  }) {
    return ReportPeriod(
      start: start == const $CopyWithPlaceholder() || start == null
          ? _value.start
          // ignore: cast_nullable_to_non_nullable
          : start as String,
      end: end == const $CopyWithPlaceholder() || end == null
          ? _value.end
          // ignore: cast_nullable_to_non_nullable
          : end as String,
    );
  }
}

extension $ReportPeriodCopyWith on ReportPeriod {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportPeriod.copyWith(...)` or `instanceOfReportPeriod.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportPeriodCWProxy get copyWith => _$ReportPeriodCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportPeriod _$ReportPeriodFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportPeriod', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['start', 'end']);
      final val = ReportPeriod(
        start: $checkedConvert('start', (v) => v as String),
        end: $checkedConvert('end', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$ReportPeriodToJson(ReportPeriod instance) =>
    <String, dynamic>{'start': instance.start, 'end': instance.end};
