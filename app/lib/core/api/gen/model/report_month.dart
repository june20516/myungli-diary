//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/pillar.dart';
import 'package:myungli_diary/core/api/gen/model/rendered_text.dart';
import 'package:myungli_diary/core/api/gen/model/report_meeting.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_month.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportMonth {
  /// Returns a new [ReportMonth] instance.
  ReportMonth({
    required this.pillar,

    required this.start,

    required this.end,

    required this.flow,

    required this.text,

    this.meeting,
  });

  @JsonKey(name: r'pillar', required: true, includeIfNull: false)
  final Pillar pillar;

  @JsonKey(name: r'start', required: true, includeIfNull: false)
  final String start;

  /// 마지막 날(포함)
  @JsonKey(name: r'end', required: true, includeIfNull: false)
  final String end;

  /// 그 달의 흐름. 날의 등급(`LuckLevel`)과 다른 값입니다.
  @JsonKey(name: r'flow', required: true, includeIfNull: false)
  final ReportMonthFlowEnum flow;

  @JsonKey(name: r'text', required: true, includeIfNull: false)
  final RenderedText text;

  @JsonKey(name: r'meeting', required: false, includeIfNull: false)
  final ReportMeeting? meeting;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportMonth &&
          other.pillar == pillar &&
          other.start == start &&
          other.end == end &&
          other.flow == flow &&
          other.text == text &&
          other.meeting == meeting;

  @override
  int get hashCode =>
      pillar.hashCode +
      start.hashCode +
      end.hashCode +
      flow.hashCode +
      text.hashCode +
      meeting.hashCode;

  factory ReportMonth.fromJson(Map<String, dynamic> json) =>
      _$ReportMonthFromJson(json);

  Map<String, dynamic> toJson() => _$ReportMonthToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

/// 그 달의 흐름. 날의 등급(`LuckLevel`)과 다른 값입니다.
enum ReportMonthFlowEnum {
  @JsonValue(r'good')
  good(r'good'),
  @JsonValue(r'neutral')
  neutral(r'neutral'),
  @JsonValue(r'caution')
  caution(r'caution');

  const ReportMonthFlowEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
