// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_meeting.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportMeetingCWProxy {
  ReportMeeting kind(RelationKind kind);

  ReportMeeting natalPosition(Position natalPosition);

  ReportMeeting text(RenderedText text);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportMeeting(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportMeeting(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportMeeting call({
    RelationKind kind,
    Position natalPosition,
    RenderedText text,
  });
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportMeeting.copyWith(...)` or call `instanceOfReportMeeting.copyWith.fieldName(value)` for a single field.
class _$ReportMeetingCWProxyImpl implements _$ReportMeetingCWProxy {
  const _$ReportMeetingCWProxyImpl(this._value);

  final ReportMeeting _value;

  @override
  ReportMeeting kind(RelationKind kind) => call(kind: kind);

  @override
  ReportMeeting natalPosition(Position natalPosition) =>
      call(natalPosition: natalPosition);

  @override
  ReportMeeting text(RenderedText text) => call(text: text);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportMeeting(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportMeeting(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportMeeting call({
    Object? kind = const $CopyWithPlaceholder(),
    Object? natalPosition = const $CopyWithPlaceholder(),
    Object? text = const $CopyWithPlaceholder(),
  }) {
    return ReportMeeting(
      kind: kind == const $CopyWithPlaceholder() || kind == null
          ? _value.kind
          // ignore: cast_nullable_to_non_nullable
          : kind as RelationKind,
      natalPosition:
          natalPosition == const $CopyWithPlaceholder() || natalPosition == null
          ? _value.natalPosition
          // ignore: cast_nullable_to_non_nullable
          : natalPosition as Position,
      text: text == const $CopyWithPlaceholder() || text == null
          ? _value.text
          // ignore: cast_nullable_to_non_nullable
          : text as RenderedText,
    );
  }
}

extension $ReportMeetingCopyWith on ReportMeeting {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportMeeting.copyWith(...)` or `instanceOfReportMeeting.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportMeetingCWProxy get copyWith => _$ReportMeetingCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportMeeting _$ReportMeetingFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportMeeting', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['kind', 'natalPosition', 'text']);
      final val = ReportMeeting(
        kind: $checkedConvert(
          'kind',
          (v) => $enumDecode(
            _$RelationKindEnumMap,
            v,
            unknownValue: RelationKind.unknownDefaultOpenApi,
          ),
        ),
        natalPosition: $checkedConvert(
          'natalPosition',
          (v) => $enumDecode(_$PositionEnumMap, v),
        ),
        text: $checkedConvert(
          'text',
          (v) => RenderedText.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ReportMeetingToJson(ReportMeeting instance) =>
    <String, dynamic>{
      'kind': _$RelationKindEnumMap[instance.kind]!,
      'natalPosition': _$PositionEnumMap[instance.natalPosition]!,
      'text': instance.text.toJson(),
    };

const _$RelationKindEnumMap = {
  RelationKind.stemHap: 'stem_hap',
  RelationKind.branchHap: 'branch_hap',
  RelationKind.chung: 'chung',
  RelationKind.hyeong: 'hyeong',
  RelationKind.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$PositionEnumMap = {
  Position.yearStem: 'year_stem',
  Position.yearBranch: 'year_branch',
  Position.monthStem: 'month_stem',
  Position.monthBranch: 'month_branch',
  Position.dayStem: 'day_stem',
  Position.dayBranch: 'day_branch',
  Position.hourStem: 'hour_stem',
  Position.hourBranch: 'hour_branch',
};
