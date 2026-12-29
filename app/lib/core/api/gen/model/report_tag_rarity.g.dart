// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_tag_rarity.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportTagRarityCWProxy {
  ReportTagRarity oneIn(int oneIn);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportTagRarity(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportTagRarity(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportTagRarity call({int oneIn});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportTagRarity.copyWith(...)` or call `instanceOfReportTagRarity.copyWith.fieldName(value)` for a single field.
class _$ReportTagRarityCWProxyImpl implements _$ReportTagRarityCWProxy {
  const _$ReportTagRarityCWProxyImpl(this._value);

  final ReportTagRarity _value;

  @override
  ReportTagRarity oneIn(int oneIn) => call(oneIn: oneIn);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportTagRarity(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportTagRarity(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportTagRarity call({Object? oneIn = const $CopyWithPlaceholder()}) {
    return ReportTagRarity(
      oneIn: oneIn == const $CopyWithPlaceholder() || oneIn == null
          ? _value.oneIn
          // ignore: cast_nullable_to_non_nullable
          : oneIn as int,
    );
  }
}

extension $ReportTagRarityCopyWith on ReportTagRarity {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportTagRarity.copyWith(...)` or `instanceOfReportTagRarity.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportTagRarityCWProxy get copyWith => _$ReportTagRarityCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportTagRarity _$ReportTagRarityFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportTagRarity', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['oneIn']);
      final val = ReportTagRarity(
        oneIn: $checkedConvert('oneIn', (v) => (v as num).toInt()),
      );
      return val;
    });

Map<String, dynamic> _$ReportTagRarityToJson(ReportTagRarity instance) =>
    <String, dynamic>{'oneIn': instance.oneIn};
