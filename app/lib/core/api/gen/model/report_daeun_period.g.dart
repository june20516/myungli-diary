// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_daeun_period.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportDaeunPeriodCWProxy {
  ReportDaeunPeriod pillar(Pillar pillar);

  ReportDaeunPeriod startYear(int startYear);

  ReportDaeunPeriod endYear(int endYear);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportDaeunPeriod(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportDaeunPeriod(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportDaeunPeriod call({Pillar pillar, int startYear, int endYear});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportDaeunPeriod.copyWith(...)` or call `instanceOfReportDaeunPeriod.copyWith.fieldName(value)` for a single field.
class _$ReportDaeunPeriodCWProxyImpl implements _$ReportDaeunPeriodCWProxy {
  const _$ReportDaeunPeriodCWProxyImpl(this._value);

  final ReportDaeunPeriod _value;

  @override
  ReportDaeunPeriod pillar(Pillar pillar) => call(pillar: pillar);

  @override
  ReportDaeunPeriod startYear(int startYear) => call(startYear: startYear);

  @override
  ReportDaeunPeriod endYear(int endYear) => call(endYear: endYear);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportDaeunPeriod(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportDaeunPeriod(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportDaeunPeriod call({
    Object? pillar = const $CopyWithPlaceholder(),
    Object? startYear = const $CopyWithPlaceholder(),
    Object? endYear = const $CopyWithPlaceholder(),
  }) {
    return ReportDaeunPeriod(
      pillar: pillar == const $CopyWithPlaceholder() || pillar == null
          ? _value.pillar
          // ignore: cast_nullable_to_non_nullable
          : pillar as Pillar,
      startYear: startYear == const $CopyWithPlaceholder() || startYear == null
          ? _value.startYear
          // ignore: cast_nullable_to_non_nullable
          : startYear as int,
      endYear: endYear == const $CopyWithPlaceholder() || endYear == null
          ? _value.endYear
          // ignore: cast_nullable_to_non_nullable
          : endYear as int,
    );
  }
}

extension $ReportDaeunPeriodCopyWith on ReportDaeunPeriod {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportDaeunPeriod.copyWith(...)` or `instanceOfReportDaeunPeriod.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportDaeunPeriodCWProxy get copyWith =>
      _$ReportDaeunPeriodCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportDaeunPeriod _$ReportDaeunPeriodFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportDaeunPeriod', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['pillar', 'startYear', 'endYear']);
      final val = ReportDaeunPeriod(
        pillar: $checkedConvert(
          'pillar',
          (v) => Pillar.fromJson(v as Map<String, dynamic>),
        ),
        startYear: $checkedConvert('startYear', (v) => (v as num).toInt()),
        endYear: $checkedConvert('endYear', (v) => (v as num).toInt()),
      );
      return val;
    });

Map<String, dynamic> _$ReportDaeunPeriodToJson(ReportDaeunPeriod instance) =>
    <String, dynamic>{
      'pillar': instance.pillar.toJson(),
      'startYear': instance.startYear,
      'endYear': instance.endYear,
    };
