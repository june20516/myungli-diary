// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_same_name_day.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportSameNameDayCWProxy {
  ReportSameNameDay date(String date);

  ReportSameNameDay luckLevel(LuckLevel luckLevel);

  ReportSameNameDay text(RenderedText text);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportSameNameDay(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportSameNameDay(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportSameNameDay call({String date, LuckLevel luckLevel, RenderedText text});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportSameNameDay.copyWith(...)` or call `instanceOfReportSameNameDay.copyWith.fieldName(value)` for a single field.
class _$ReportSameNameDayCWProxyImpl implements _$ReportSameNameDayCWProxy {
  const _$ReportSameNameDayCWProxyImpl(this._value);

  final ReportSameNameDay _value;

  @override
  ReportSameNameDay date(String date) => call(date: date);

  @override
  ReportSameNameDay luckLevel(LuckLevel luckLevel) =>
      call(luckLevel: luckLevel);

  @override
  ReportSameNameDay text(RenderedText text) => call(text: text);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportSameNameDay(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportSameNameDay(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportSameNameDay call({
    Object? date = const $CopyWithPlaceholder(),
    Object? luckLevel = const $CopyWithPlaceholder(),
    Object? text = const $CopyWithPlaceholder(),
  }) {
    return ReportSameNameDay(
      date: date == const $CopyWithPlaceholder() || date == null
          ? _value.date
          // ignore: cast_nullable_to_non_nullable
          : date as String,
      luckLevel: luckLevel == const $CopyWithPlaceholder() || luckLevel == null
          ? _value.luckLevel
          // ignore: cast_nullable_to_non_nullable
          : luckLevel as LuckLevel,
      text: text == const $CopyWithPlaceholder() || text == null
          ? _value.text
          // ignore: cast_nullable_to_non_nullable
          : text as RenderedText,
    );
  }
}

extension $ReportSameNameDayCopyWith on ReportSameNameDay {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportSameNameDay.copyWith(...)` or `instanceOfReportSameNameDay.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportSameNameDayCWProxy get copyWith =>
      _$ReportSameNameDayCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportSameNameDay _$ReportSameNameDayFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportSameNameDay', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['date', 'luckLevel', 'text']);
      final val = ReportSameNameDay(
        date: $checkedConvert('date', (v) => v as String),
        luckLevel: $checkedConvert(
          'luckLevel',
          (v) => $enumDecode(_$LuckLevelEnumMap, v),
        ),
        text: $checkedConvert(
          'text',
          (v) => RenderedText.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ReportSameNameDayToJson(ReportSameNameDay instance) =>
    <String, dynamic>{
      'date': instance.date,
      'luckLevel': _$LuckLevelEnumMap[instance.luckLevel]!,
      'text': instance.text.toJson(),
    };

const _$LuckLevelEnumMap = {
  LuckLevel.veryGood: 'very_good',
  LuckLevel.good: 'good',
  LuckLevel.neutral: 'neutral',
  LuckLevel.caution: 'caution',
};
