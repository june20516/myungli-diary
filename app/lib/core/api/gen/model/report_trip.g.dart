// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_trip.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportTripCWProxy {
  ReportTrip start(String start);

  ReportTrip end(String end);

  ReportTrip direction(Direction direction);

  ReportTrip text(ReportText text);

  ReportTrip note(ReportDayNote? note);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportTrip(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportTrip(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportTrip call({
    String start,
    String end,
    Direction direction,
    ReportText text,
    ReportDayNote? note,
  });
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportTrip.copyWith(...)` or call `instanceOfReportTrip.copyWith.fieldName(value)` for a single field.
class _$ReportTripCWProxyImpl implements _$ReportTripCWProxy {
  const _$ReportTripCWProxyImpl(this._value);

  final ReportTrip _value;

  @override
  ReportTrip start(String start) => call(start: start);

  @override
  ReportTrip end(String end) => call(end: end);

  @override
  ReportTrip direction(Direction direction) => call(direction: direction);

  @override
  ReportTrip text(ReportText text) => call(text: text);

  @override
  ReportTrip note(ReportDayNote? note) => call(note: note);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportTrip(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportTrip(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportTrip call({
    Object? start = const $CopyWithPlaceholder(),
    Object? end = const $CopyWithPlaceholder(),
    Object? direction = const $CopyWithPlaceholder(),
    Object? text = const $CopyWithPlaceholder(),
    Object? note = const $CopyWithPlaceholder(),
  }) {
    return ReportTrip(
      start: start == const $CopyWithPlaceholder() || start == null
          ? _value.start
          // ignore: cast_nullable_to_non_nullable
          : start as String,
      end: end == const $CopyWithPlaceholder() || end == null
          ? _value.end
          // ignore: cast_nullable_to_non_nullable
          : end as String,
      direction: direction == const $CopyWithPlaceholder() || direction == null
          ? _value.direction
          // ignore: cast_nullable_to_non_nullable
          : direction as Direction,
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

extension $ReportTripCopyWith on ReportTrip {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportTrip.copyWith(...)` or `instanceOfReportTrip.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportTripCWProxy get copyWith => _$ReportTripCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportTrip _$ReportTripFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ReportTrip', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['start', 'end', 'direction', 'text']);
  final val = ReportTrip(
    start: $checkedConvert('start', (v) => v as String),
    end: $checkedConvert('end', (v) => v as String),
    direction: $checkedConvert(
      'direction',
      (v) => $enumDecode(_$DirectionEnumMap, v),
    ),
    text: $checkedConvert(
      'text',
      (v) => ReportText.fromJson(v as Map<String, dynamic>),
    ),
    note: $checkedConvert(
      'note',
      (v) =>
          v == null ? null : ReportDayNote.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$ReportTripToJson(ReportTrip instance) =>
    <String, dynamic>{
      'start': instance.start,
      'end': instance.end,
      'direction': _$DirectionEnumMap[instance.direction]!,
      'text': instance.text.toJson(),
      'note': ?instance.note?.toJson(),
    };

const _$DirectionEnumMap = {
  Direction.n: 'n',
  Direction.ne: 'ne',
  Direction.e: 'e',
  Direction.se: 'se',
  Direction.s: 's',
  Direction.sw: 'sw',
  Direction.w: 'w',
  Direction.nw: 'nw',
};
