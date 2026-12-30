// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_month.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportMonthCWProxy {
  ReportMonth pillar(Pillar pillar);

  ReportMonth start(String start);

  ReportMonth end(String end);

  ReportMonth flow(ReportMonthFlowEnum flow);

  ReportMonth past(bool? past);

  ReportMonth daysLeft(int? daysLeft);

  ReportMonth text(ReportText text);

  ReportMonth meeting(ReportMeeting? meeting);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportMonth(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportMonth(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportMonth call({
    Pillar pillar,
    String start,
    String end,
    ReportMonthFlowEnum flow,
    bool? past,
    int? daysLeft,
    ReportText text,
    ReportMeeting? meeting,
  });
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportMonth.copyWith(...)` or call `instanceOfReportMonth.copyWith.fieldName(value)` for a single field.
class _$ReportMonthCWProxyImpl implements _$ReportMonthCWProxy {
  const _$ReportMonthCWProxyImpl(this._value);

  final ReportMonth _value;

  @override
  ReportMonth pillar(Pillar pillar) => call(pillar: pillar);

  @override
  ReportMonth start(String start) => call(start: start);

  @override
  ReportMonth end(String end) => call(end: end);

  @override
  ReportMonth flow(ReportMonthFlowEnum flow) => call(flow: flow);

  @override
  ReportMonth past(bool? past) => call(past: past);

  @override
  ReportMonth daysLeft(int? daysLeft) => call(daysLeft: daysLeft);

  @override
  ReportMonth text(ReportText text) => call(text: text);

  @override
  ReportMonth meeting(ReportMeeting? meeting) => call(meeting: meeting);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportMonth(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportMonth(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportMonth call({
    Object? pillar = const $CopyWithPlaceholder(),
    Object? start = const $CopyWithPlaceholder(),
    Object? end = const $CopyWithPlaceholder(),
    Object? flow = const $CopyWithPlaceholder(),
    Object? past = const $CopyWithPlaceholder(),
    Object? daysLeft = const $CopyWithPlaceholder(),
    Object? text = const $CopyWithPlaceholder(),
    Object? meeting = const $CopyWithPlaceholder(),
  }) {
    return ReportMonth(
      pillar: pillar == const $CopyWithPlaceholder() || pillar == null
          ? _value.pillar
          // ignore: cast_nullable_to_non_nullable
          : pillar as Pillar,
      start: start == const $CopyWithPlaceholder() || start == null
          ? _value.start
          // ignore: cast_nullable_to_non_nullable
          : start as String,
      end: end == const $CopyWithPlaceholder() || end == null
          ? _value.end
          // ignore: cast_nullable_to_non_nullable
          : end as String,
      flow: flow == const $CopyWithPlaceholder() || flow == null
          ? _value.flow
          // ignore: cast_nullable_to_non_nullable
          : flow as ReportMonthFlowEnum,
      past: past == const $CopyWithPlaceholder()
          ? _value.past
          // ignore: cast_nullable_to_non_nullable
          : past as bool?,
      daysLeft: daysLeft == const $CopyWithPlaceholder()
          ? _value.daysLeft
          // ignore: cast_nullable_to_non_nullable
          : daysLeft as int?,
      text: text == const $CopyWithPlaceholder() || text == null
          ? _value.text
          // ignore: cast_nullable_to_non_nullable
          : text as ReportText,
      meeting: meeting == const $CopyWithPlaceholder()
          ? _value.meeting
          // ignore: cast_nullable_to_non_nullable
          : meeting as ReportMeeting?,
    );
  }
}

extension $ReportMonthCopyWith on ReportMonth {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportMonth.copyWith(...)` or `instanceOfReportMonth.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportMonthCWProxy get copyWith => _$ReportMonthCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportMonth _$ReportMonthFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportMonth', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const ['pillar', 'start', 'end', 'flow', 'text'],
      );
      final val = ReportMonth(
        pillar: $checkedConvert(
          'pillar',
          (v) => Pillar.fromJson(v as Map<String, dynamic>),
        ),
        start: $checkedConvert('start', (v) => v as String),
        end: $checkedConvert('end', (v) => v as String),
        flow: $checkedConvert(
          'flow',
          (v) => $enumDecode(_$ReportMonthFlowEnumEnumMap, v),
        ),
        past: $checkedConvert('past', (v) => v as bool?),
        daysLeft: $checkedConvert('daysLeft', (v) => (v as num?)?.toInt()),
        text: $checkedConvert(
          'text',
          (v) => ReportText.fromJson(v as Map<String, dynamic>),
        ),
        meeting: $checkedConvert(
          'meeting',
          (v) => v == null
              ? null
              : ReportMeeting.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ReportMonthToJson(ReportMonth instance) =>
    <String, dynamic>{
      'pillar': instance.pillar.toJson(),
      'start': instance.start,
      'end': instance.end,
      'flow': _$ReportMonthFlowEnumEnumMap[instance.flow]!,
      'past': ?instance.past,
      'daysLeft': ?instance.daysLeft,
      'text': instance.text.toJson(),
      'meeting': ?instance.meeting?.toJson(),
    };

const _$ReportMonthFlowEnumEnumMap = {
  ReportMonthFlowEnum.good: 'good',
  ReportMonthFlowEnum.neutral: 'neutral',
  ReportMonthFlowEnum.caution: 'caution',
};
