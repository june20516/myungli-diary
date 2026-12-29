// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_rarity.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportRarityCWProxy {
  ReportRarity oneIn(int oneIn);

  ReportRarity under(bool under);

  ReportRarity text(RenderedText text);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportRarity(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportRarity(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportRarity call({int oneIn, bool under, RenderedText text});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportRarity.copyWith(...)` or call `instanceOfReportRarity.copyWith.fieldName(value)` for a single field.
class _$ReportRarityCWProxyImpl implements _$ReportRarityCWProxy {
  const _$ReportRarityCWProxyImpl(this._value);

  final ReportRarity _value;

  @override
  ReportRarity oneIn(int oneIn) => call(oneIn: oneIn);

  @override
  ReportRarity under(bool under) => call(under: under);

  @override
  ReportRarity text(RenderedText text) => call(text: text);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportRarity(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportRarity(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportRarity call({
    Object? oneIn = const $CopyWithPlaceholder(),
    Object? under = const $CopyWithPlaceholder(),
    Object? text = const $CopyWithPlaceholder(),
  }) {
    return ReportRarity(
      oneIn: oneIn == const $CopyWithPlaceholder() || oneIn == null
          ? _value.oneIn
          // ignore: cast_nullable_to_non_nullable
          : oneIn as int,
      under: under == const $CopyWithPlaceholder() || under == null
          ? _value.under
          // ignore: cast_nullable_to_non_nullable
          : under as bool,
      text: text == const $CopyWithPlaceholder() || text == null
          ? _value.text
          // ignore: cast_nullable_to_non_nullable
          : text as RenderedText,
    );
  }
}

extension $ReportRarityCopyWith on ReportRarity {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportRarity.copyWith(...)` or `instanceOfReportRarity.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportRarityCWProxy get copyWith => _$ReportRarityCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportRarity _$ReportRarityFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportRarity', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['oneIn', 'under', 'text']);
      final val = ReportRarity(
        oneIn: $checkedConvert('oneIn', (v) => (v as num).toInt()),
        under: $checkedConvert('under', (v) => v as bool),
        text: $checkedConvert(
          'text',
          (v) => RenderedText.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ReportRarityToJson(ReportRarity instance) =>
    <String, dynamic>{
      'oneIn': instance.oneIn,
      'under': instance.under,
      'text': instance.text.toJson(),
    };
