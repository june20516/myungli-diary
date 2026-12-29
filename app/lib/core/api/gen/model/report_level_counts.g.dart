// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_level_counts.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportLevelCountsCWProxy {
  ReportLevelCounts veryGood(int veryGood);

  ReportLevelCounts good(int good);

  ReportLevelCounts neutral(int neutral);

  ReportLevelCounts caution(int caution);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportLevelCounts(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportLevelCounts(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportLevelCounts call({int veryGood, int good, int neutral, int caution});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportLevelCounts.copyWith(...)` or call `instanceOfReportLevelCounts.copyWith.fieldName(value)` for a single field.
class _$ReportLevelCountsCWProxyImpl implements _$ReportLevelCountsCWProxy {
  const _$ReportLevelCountsCWProxyImpl(this._value);

  final ReportLevelCounts _value;

  @override
  ReportLevelCounts veryGood(int veryGood) => call(veryGood: veryGood);

  @override
  ReportLevelCounts good(int good) => call(good: good);

  @override
  ReportLevelCounts neutral(int neutral) => call(neutral: neutral);

  @override
  ReportLevelCounts caution(int caution) => call(caution: caution);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportLevelCounts(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportLevelCounts(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportLevelCounts call({
    Object? veryGood = const $CopyWithPlaceholder(),
    Object? good = const $CopyWithPlaceholder(),
    Object? neutral = const $CopyWithPlaceholder(),
    Object? caution = const $CopyWithPlaceholder(),
  }) {
    return ReportLevelCounts(
      veryGood: veryGood == const $CopyWithPlaceholder() || veryGood == null
          ? _value.veryGood
          // ignore: cast_nullable_to_non_nullable
          : veryGood as int,
      good: good == const $CopyWithPlaceholder() || good == null
          ? _value.good
          // ignore: cast_nullable_to_non_nullable
          : good as int,
      neutral: neutral == const $CopyWithPlaceholder() || neutral == null
          ? _value.neutral
          // ignore: cast_nullable_to_non_nullable
          : neutral as int,
      caution: caution == const $CopyWithPlaceholder() || caution == null
          ? _value.caution
          // ignore: cast_nullable_to_non_nullable
          : caution as int,
    );
  }
}

extension $ReportLevelCountsCopyWith on ReportLevelCounts {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportLevelCounts.copyWith(...)` or `instanceOfReportLevelCounts.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportLevelCountsCWProxy get copyWith =>
      _$ReportLevelCountsCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportLevelCounts _$ReportLevelCountsFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportLevelCounts', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const ['veryGood', 'good', 'neutral', 'caution'],
      );
      final val = ReportLevelCounts(
        veryGood: $checkedConvert('veryGood', (v) => (v as num).toInt()),
        good: $checkedConvert('good', (v) => (v as num).toInt()),
        neutral: $checkedConvert('neutral', (v) => (v as num).toInt()),
        caution: $checkedConvert('caution', (v) => (v as num).toInt()),
      );
      return val;
    });

Map<String, dynamic> _$ReportLevelCountsToJson(ReportLevelCounts instance) =>
    <String, dynamic>{
      'veryGood': instance.veryGood,
      'good': instance.good,
      'neutral': instance.neutral,
      'caution': instance.caution,
    };
