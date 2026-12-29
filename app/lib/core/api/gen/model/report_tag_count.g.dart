// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_tag_count.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportTagCountCWProxy {
  ReportTagCount value(int value);

  ReportTagCount unit(ReportTagCountUnitEnum unit);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportTagCount(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportTagCount(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportTagCount call({int value, ReportTagCountUnitEnum unit});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportTagCount.copyWith(...)` or call `instanceOfReportTagCount.copyWith.fieldName(value)` for a single field.
class _$ReportTagCountCWProxyImpl implements _$ReportTagCountCWProxy {
  const _$ReportTagCountCWProxyImpl(this._value);

  final ReportTagCount _value;

  @override
  ReportTagCount value(int value) => call(value: value);

  @override
  ReportTagCount unit(ReportTagCountUnitEnum unit) => call(unit: unit);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportTagCount(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportTagCount(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportTagCount call({
    Object? value = const $CopyWithPlaceholder(),
    Object? unit = const $CopyWithPlaceholder(),
  }) {
    return ReportTagCount(
      value: value == const $CopyWithPlaceholder() || value == null
          ? _value.value
          // ignore: cast_nullable_to_non_nullable
          : value as int,
      unit: unit == const $CopyWithPlaceholder() || unit == null
          ? _value.unit
          // ignore: cast_nullable_to_non_nullable
          : unit as ReportTagCountUnitEnum,
    );
  }
}

extension $ReportTagCountCopyWith on ReportTagCount {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportTagCount.copyWith(...)` or `instanceOfReportTagCount.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportTagCountCWProxy get copyWith => _$ReportTagCountCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportTagCount _$ReportTagCountFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportTagCount', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['value', 'unit']);
      final val = ReportTagCount(
        value: $checkedConvert('value', (v) => (v as num).toInt()),
        unit: $checkedConvert(
          'unit',
          (v) => $enumDecode(_$ReportTagCountUnitEnumEnumMap, v),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ReportTagCountToJson(ReportTagCount instance) =>
    <String, dynamic>{
      'value': instance.value,
      'unit': _$ReportTagCountUnitEnumEnumMap[instance.unit]!,
    };

const _$ReportTagCountUnitEnumEnumMap = {
  ReportTagCountUnitEnum.day: 'day',
  ReportTagCountUnitEnum.month: 'month',
};
