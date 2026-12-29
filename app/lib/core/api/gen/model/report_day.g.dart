// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_day.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportDayCWProxy {
  ReportDay date(String date);

  ReportDay luckLevel(LuckLevel luckLevel);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportDay(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportDay(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportDay call({String date, LuckLevel luckLevel});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportDay.copyWith(...)` or call `instanceOfReportDay.copyWith.fieldName(value)` for a single field.
class _$ReportDayCWProxyImpl implements _$ReportDayCWProxy {
  const _$ReportDayCWProxyImpl(this._value);

  final ReportDay _value;

  @override
  ReportDay date(String date) => call(date: date);

  @override
  ReportDay luckLevel(LuckLevel luckLevel) => call(luckLevel: luckLevel);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportDay(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportDay(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportDay call({
    Object? date = const $CopyWithPlaceholder(),
    Object? luckLevel = const $CopyWithPlaceholder(),
  }) {
    return ReportDay(
      date: date == const $CopyWithPlaceholder() || date == null
          ? _value.date
          // ignore: cast_nullable_to_non_nullable
          : date as String,
      luckLevel: luckLevel == const $CopyWithPlaceholder() || luckLevel == null
          ? _value.luckLevel
          // ignore: cast_nullable_to_non_nullable
          : luckLevel as LuckLevel,
    );
  }
}

extension $ReportDayCopyWith on ReportDay {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportDay.copyWith(...)` or `instanceOfReportDay.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportDayCWProxy get copyWith => _$ReportDayCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportDay _$ReportDayFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportDay', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['date', 'luckLevel']);
      final val = ReportDay(
        date: $checkedConvert('date', (v) => v as String),
        luckLevel: $checkedConvert(
          'luckLevel',
          (v) => $enumDecode(_$LuckLevelEnumMap, v),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ReportDayToJson(ReportDay instance) => <String, dynamic>{
  'date': instance.date,
  'luckLevel': _$LuckLevelEnumMap[instance.luckLevel]!,
};

const _$LuckLevelEnumMap = {
  LuckLevel.veryGood: 'very_good',
  LuckLevel.good: 'good',
  LuckLevel.neutral: 'neutral',
  LuckLevel.caution: 'caution',
};
