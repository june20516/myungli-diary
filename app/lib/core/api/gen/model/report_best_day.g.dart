// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_best_day.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportBestDayCWProxy {
  ReportBestDay date(String date);

  ReportBestDay text(ReportText text);

  ReportBestDay note(ReportDayNote? note);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportBestDay(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportBestDay(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportBestDay call({String date, ReportText text, ReportDayNote? note});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportBestDay.copyWith(...)` or call `instanceOfReportBestDay.copyWith.fieldName(value)` for a single field.
class _$ReportBestDayCWProxyImpl implements _$ReportBestDayCWProxy {
  const _$ReportBestDayCWProxyImpl(this._value);

  final ReportBestDay _value;

  @override
  ReportBestDay date(String date) => call(date: date);

  @override
  ReportBestDay text(ReportText text) => call(text: text);

  @override
  ReportBestDay note(ReportDayNote? note) => call(note: note);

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
    Object? note = const $CopyWithPlaceholder(),
  }) {
    return ReportBestDay(
      date: date == const $CopyWithPlaceholder() || date == null
          ? _value.date
          // ignore: cast_nullable_to_non_nullable
          : date as String,
      text: text == const $CopyWithPlaceholder() || text == null
          ? _value.text
          // ignore: cast_nullable_to_non_nullable
          : text as ReportText,
      note: note == const $CopyWithPlaceholder()
          ? _value.note
          // ignore: cast_nullable_to_non_nullable
          : note as ReportDayNote?,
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
          (v) => ReportText.fromJson(v as Map<String, dynamic>),
        ),
        note: $checkedConvert(
          'note',
          (v) => v == null
              ? null
              : ReportDayNote.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ReportBestDayToJson(ReportBestDay instance) =>
    <String, dynamic>{
      'date': instance.date,
      'text': instance.text.toJson(),
      'note': ?instance.note?.toJson(),
    };
