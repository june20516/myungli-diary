// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_best_day.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportBestDayCWProxy {
  ReportBestDay date(String date);

  ReportBestDay text(RenderedText text);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportBestDay(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportBestDay(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportBestDay call({String date, RenderedText text});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportBestDay.copyWith(...)` or call `instanceOfReportBestDay.copyWith.fieldName(value)` for a single field.
class _$ReportBestDayCWProxyImpl implements _$ReportBestDayCWProxy {
  const _$ReportBestDayCWProxyImpl(this._value);

  final ReportBestDay _value;

  @override
  ReportBestDay date(String date) => call(date: date);

  @override
  ReportBestDay text(RenderedText text) => call(text: text);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportBestDay(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportBestDay(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportBestDay call({
    Object? date = const $CopyWithPlaceholder(),
    Object? text = const $CopyWithPlaceholder(),
  }) {
    return ReportBestDay(
      date: date == const $CopyWithPlaceholder() || date == null
          ? _value.date
          // ignore: cast_nullable_to_non_nullable
          : date as String,
      text: text == const $CopyWithPlaceholder() || text == null
          ? _value.text
          // ignore: cast_nullable_to_non_nullable
          : text as RenderedText,
    );
  }
}

extension $ReportBestDayCopyWith on ReportBestDay {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportBestDay.copyWith(...)` or `instanceOfReportBestDay.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportBestDayCWProxy get copyWith => _$ReportBestDayCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportBestDay _$ReportBestDayFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportBestDay', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['date', 'text']);
      final val = ReportBestDay(
        date: $checkedConvert('date', (v) => v as String),
        text: $checkedConvert(
          'text',
          (v) => RenderedText.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ReportBestDayToJson(ReportBestDay instance) =>
    <String, dynamic>{'date': instance.date, 'text': instance.text.toJson()};
