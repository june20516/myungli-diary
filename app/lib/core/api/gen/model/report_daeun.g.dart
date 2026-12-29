// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_daeun.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportDaeunCWProxy {
  ReportDaeun period(ReportDaeunPeriod? period);

  ReportDaeun paragraphs(List<RenderedText> paragraphs);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportDaeun(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportDaeun(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportDaeun call({ReportDaeunPeriod? period, List<RenderedText> paragraphs});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportDaeun.copyWith(...)` or call `instanceOfReportDaeun.copyWith.fieldName(value)` for a single field.
class _$ReportDaeunCWProxyImpl implements _$ReportDaeunCWProxy {
  const _$ReportDaeunCWProxyImpl(this._value);

  final ReportDaeun _value;

  @override
  ReportDaeun period(ReportDaeunPeriod? period) => call(period: period);

  @override
  ReportDaeun paragraphs(List<RenderedText> paragraphs) =>
      call(paragraphs: paragraphs);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportDaeun(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportDaeun(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportDaeun call({
    Object? period = const $CopyWithPlaceholder(),
    Object? paragraphs = const $CopyWithPlaceholder(),
  }) {
    return ReportDaeun(
      period: period == const $CopyWithPlaceholder()
          ? _value.period
          // ignore: cast_nullable_to_non_nullable
          : period as ReportDaeunPeriod?,
      paragraphs:
          paragraphs == const $CopyWithPlaceholder() || paragraphs == null
          ? _value.paragraphs
          // ignore: cast_nullable_to_non_nullable
          : paragraphs as List<RenderedText>,
    );
  }
}

extension $ReportDaeunCopyWith on ReportDaeun {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportDaeun.copyWith(...)` or `instanceOfReportDaeun.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportDaeunCWProxy get copyWith => _$ReportDaeunCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportDaeun _$ReportDaeunFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportDaeun', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['paragraphs']);
      final val = ReportDaeun(
        period: $checkedConvert(
          'period',
          (v) => v == null
              ? null
              : ReportDaeunPeriod.fromJson(v as Map<String, dynamic>),
        ),
        paragraphs: $checkedConvert(
          'paragraphs',
          (v) => (v as List<dynamic>)
              .map((e) => RenderedText.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ReportDaeunToJson(ReportDaeun instance) =>
    <String, dynamic>{
      'period': ?instance.period?.toJson(),
      'paragraphs': instance.paragraphs.map((e) => e.toJson()).toList(),
    };
