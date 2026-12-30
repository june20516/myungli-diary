// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_calendar.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportCalendarCWProxy {
  ReportCalendar text(ReportText text);

  ReportCalendar counts(ReportLevelCounts counts);

  ReportCalendar countsFrom(String? countsFrom);

  ReportCalendar days(List<ReportDay> days);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportCalendar(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportCalendar(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportCalendar call({
    ReportText text,
    ReportLevelCounts counts,
    String? countsFrom,
    List<ReportDay> days,
  });
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportCalendar.copyWith(...)` or call `instanceOfReportCalendar.copyWith.fieldName(value)` for a single field.
class _$ReportCalendarCWProxyImpl implements _$ReportCalendarCWProxy {
  const _$ReportCalendarCWProxyImpl(this._value);

  final ReportCalendar _value;

  @override
  ReportCalendar text(ReportText text) => call(text: text);

  @override
  ReportCalendar counts(ReportLevelCounts counts) => call(counts: counts);

  @override
  ReportCalendar countsFrom(String? countsFrom) => call(countsFrom: countsFrom);

  @override
  ReportCalendar days(List<ReportDay> days) => call(days: days);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportCalendar(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportCalendar(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportCalendar call({
    Object? text = const $CopyWithPlaceholder(),
    Object? counts = const $CopyWithPlaceholder(),
    Object? countsFrom = const $CopyWithPlaceholder(),
    Object? days = const $CopyWithPlaceholder(),
  }) {
    return ReportCalendar(
      text: text == const $CopyWithPlaceholder() || text == null
          ? _value.text
          // ignore: cast_nullable_to_non_nullable
          : text as ReportText,
      counts: counts == const $CopyWithPlaceholder() || counts == null
          ? _value.counts
          // ignore: cast_nullable_to_non_nullable
          : counts as ReportLevelCounts,
      countsFrom: countsFrom == const $CopyWithPlaceholder()
          ? _value.countsFrom
          // ignore: cast_nullable_to_non_nullable
          : countsFrom as String?,
      days: days == const $CopyWithPlaceholder() || days == null
          ? _value.days
          // ignore: cast_nullable_to_non_nullable
          : days as List<ReportDay>,
    );
  }
}

extension $ReportCalendarCopyWith on ReportCalendar {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportCalendar.copyWith(...)` or `instanceOfReportCalendar.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportCalendarCWProxy get copyWith => _$ReportCalendarCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportCalendar _$ReportCalendarFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportCalendar', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['text', 'counts', 'days']);
      final val = ReportCalendar(
        text: $checkedConvert(
          'text',
          (v) => ReportText.fromJson(v as Map<String, dynamic>),
        ),
        counts: $checkedConvert(
          'counts',
          (v) => ReportLevelCounts.fromJson(v as Map<String, dynamic>),
        ),
        countsFrom: $checkedConvert('countsFrom', (v) => v as String?),
        days: $checkedConvert(
          'days',
          (v) => (v as List<dynamic>)
              .map((e) => ReportDay.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ReportCalendarToJson(ReportCalendar instance) =>
    <String, dynamic>{
      'text': instance.text.toJson(),
      'counts': instance.counts.toJson(),
      'countsFrom': ?instance.countsFrom,
      'days': instance.days.map((e) => e.toJson()).toList(),
    };
