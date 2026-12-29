// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_tag_period.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportTagPeriodCWProxy {
  ReportTagPeriod start(String start);

  ReportTagPeriod end(String end);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportTagPeriod(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportTagPeriod(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportTagPeriod call({String start, String end});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportTagPeriod.copyWith(...)` or call `instanceOfReportTagPeriod.copyWith.fieldName(value)` for a single field.
class _$ReportTagPeriodCWProxyImpl implements _$ReportTagPeriodCWProxy {
  const _$ReportTagPeriodCWProxyImpl(this._value);

  final ReportTagPeriod _value;

  @override
  ReportTagPeriod start(String start) => call(start: start);

  @override
  ReportTagPeriod end(String end) => call(end: end);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportTagPeriod(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportTagPeriod(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportTagPeriod call({
    Object? start = const $CopyWithPlaceholder(),
    Object? end = const $CopyWithPlaceholder(),
  }) {
    return ReportTagPeriod(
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

extension $ReportTagPeriodCopyWith on ReportTagPeriod {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportTagPeriod.copyWith(...)` or `instanceOfReportTagPeriod.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportTagPeriodCWProxy get copyWith => _$ReportTagPeriodCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportTagPeriod _$ReportTagPeriodFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportTagPeriod', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['start', 'end']);
      final val = ReportTagPeriod(
        start: $checkedConvert('start', (v) => v as String),
        end: $checkedConvert('end', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$ReportTagPeriodToJson(ReportTagPeriod instance) =>
    <String, dynamic>{'start': instance.start, 'end': instance.end};
