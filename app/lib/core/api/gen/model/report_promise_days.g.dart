// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_promise_days.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportPromiseDaysCWProxy {
  ReportPromiseDays dates(List<String> dates);

  ReportPromiseDays text(ReportText text);

  ReportPromiseDays note(ReportDayNote? note);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportPromiseDays(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportPromiseDays(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportPromiseDays call({
    List<String> dates,
    ReportText text,
    ReportDayNote? note,
  });
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportPromiseDays.copyWith(...)` or call `instanceOfReportPromiseDays.copyWith.fieldName(value)` for a single field.
class _$ReportPromiseDaysCWProxyImpl implements _$ReportPromiseDaysCWProxy {
  const _$ReportPromiseDaysCWProxyImpl(this._value);

  final ReportPromiseDays _value;

  @override
  ReportPromiseDays dates(List<String> dates) => call(dates: dates);

  @override
  ReportPromiseDays text(ReportText text) => call(text: text);

  @override
  ReportPromiseDays note(ReportDayNote? note) => call(note: note);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportPromiseDays(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportPromiseDays(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportPromiseDays call({
    Object? dates = const $CopyWithPlaceholder(),
    Object? text = const $CopyWithPlaceholder(),
    Object? note = const $CopyWithPlaceholder(),
  }) {
    return ReportPromiseDays(
      dates: dates == const $CopyWithPlaceholder() || dates == null
          ? _value.dates
          // ignore: cast_nullable_to_non_nullable
          : dates as List<String>,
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

extension $ReportPromiseDaysCopyWith on ReportPromiseDays {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportPromiseDays.copyWith(...)` or `instanceOfReportPromiseDays.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportPromiseDaysCWProxy get copyWith =>
      _$ReportPromiseDaysCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportPromiseDays _$ReportPromiseDaysFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportPromiseDays', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['dates', 'text']);
      final val = ReportPromiseDays(
        dates: $checkedConvert(
          'dates',
          (v) => (v as List<dynamic>).map((e) => e as String).toList(),
        ),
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

Map<String, dynamic> _$ReportPromiseDaysToJson(ReportPromiseDays instance) =>
    <String, dynamic>{
      'dates': instance.dates,
      'text': instance.text.toJson(),
      'note': ?instance.note?.toJson(),
    };
