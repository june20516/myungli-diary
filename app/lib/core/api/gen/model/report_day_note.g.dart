// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_day_note.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportDayNoteCWProxy {
  ReportDayNote segments(List<Segment> segments);

  ReportDayNote leadCount(int? leadCount);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportDayNote(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportDayNote(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportDayNote call({List<Segment> segments, int? leadCount});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportDayNote.copyWith(...)` or call `instanceOfReportDayNote.copyWith.fieldName(value)` for a single field.
class _$ReportDayNoteCWProxyImpl implements _$ReportDayNoteCWProxy {
  const _$ReportDayNoteCWProxyImpl(this._value);

  final ReportDayNote _value;

  @override
  ReportDayNote segments(List<Segment> segments) => call(segments: segments);

  @override
  ReportDayNote leadCount(int? leadCount) => call(leadCount: leadCount);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportDayNote(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportDayNote(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportDayNote call({
    Object? segments = const $CopyWithPlaceholder(),
    Object? leadCount = const $CopyWithPlaceholder(),
  }) {
    return ReportDayNote(
      segments: segments == const $CopyWithPlaceholder() || segments == null
          ? _value.segments
          // ignore: cast_nullable_to_non_nullable
          : segments as List<Segment>,
      leadCount: leadCount == const $CopyWithPlaceholder()
          ? _value.leadCount
          // ignore: cast_nullable_to_non_nullable
          : leadCount as int?,
    );
  }
}

extension $ReportDayNoteCopyWith on ReportDayNote {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportDayNote.copyWith(...)` or `instanceOfReportDayNote.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportDayNoteCWProxy get copyWith => _$ReportDayNoteCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportDayNote _$ReportDayNoteFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportDayNote', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['segments']);
      final val = ReportDayNote(
        segments: $checkedConvert(
          'segments',
          (v) => (v as List<dynamic>)
              .map((e) => Segment.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
        leadCount: $checkedConvert('leadCount', (v) => (v as num?)?.toInt()),
      );
      return val;
    });

Map<String, dynamic> _$ReportDayNoteToJson(ReportDayNote instance) =>
    <String, dynamic>{
      'segments': instance.segments.map((e) => e.toJson()).toList(),
      'leadCount': ?instance.leadCount,
    };
