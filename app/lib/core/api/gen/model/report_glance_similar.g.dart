// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_glance_similar.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportGlanceSimilarCWProxy {
  ReportGlanceSimilar text(ReportText text);

  ReportGlanceSimilar months(List<ReportSimilarMonth> months);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportGlanceSimilar(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportGlanceSimilar(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportGlanceSimilar call({ReportText text, List<ReportSimilarMonth> months});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportGlanceSimilar.copyWith(...)` or call `instanceOfReportGlanceSimilar.copyWith.fieldName(value)` for a single field.
class _$ReportGlanceSimilarCWProxyImpl implements _$ReportGlanceSimilarCWProxy {
  const _$ReportGlanceSimilarCWProxyImpl(this._value);

  final ReportGlanceSimilar _value;

  @override
  ReportGlanceSimilar text(ReportText text) => call(text: text);

  @override
  ReportGlanceSimilar months(List<ReportSimilarMonth> months) =>
      call(months: months);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportGlanceSimilar(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportGlanceSimilar(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportGlanceSimilar call({
    Object? text = const $CopyWithPlaceholder(),
    Object? months = const $CopyWithPlaceholder(),
  }) {
    return ReportGlanceSimilar(
      text: text == const $CopyWithPlaceholder() || text == null
          ? _value.text
          // ignore: cast_nullable_to_non_nullable
          : text as ReportText,
      months: months == const $CopyWithPlaceholder() || months == null
          ? _value.months
          // ignore: cast_nullable_to_non_nullable
          : months as List<ReportSimilarMonth>,
    );
  }
}

extension $ReportGlanceSimilarCopyWith on ReportGlanceSimilar {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportGlanceSimilar.copyWith(...)` or `instanceOfReportGlanceSimilar.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportGlanceSimilarCWProxy get copyWith =>
      _$ReportGlanceSimilarCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportGlanceSimilar _$ReportGlanceSimilarFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportGlanceSimilar', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['text', 'months']);
      final val = ReportGlanceSimilar(
        text: $checkedConvert(
          'text',
          (v) => ReportText.fromJson(v as Map<String, dynamic>),
        ),
        months: $checkedConvert(
          'months',
          (v) => (v as List<dynamic>)
              .map(
                (e) => ReportSimilarMonth.fromJson(e as Map<String, dynamic>),
              )
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ReportGlanceSimilarToJson(
  ReportGlanceSimilar instance,
) => <String, dynamic>{
  'text': instance.text.toJson(),
  'months': instance.months.map((e) => e.toJson()).toList(),
};
