//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/pillar.dart';
import 'package:myungli_diary/core/api/gen/model/report_text.dart';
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

    this.past,

    this.daysLeft,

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

  /// 리포트를 만든 날에 이미 끝난 달이면 true입니다(1.22.0에서 더함). 화면은 \"지나온 달\"로 표시하고 남은 달 뒤에 둡니다. `months`의 순서는 그대로입니다. 끝난 달의 `text`는 그달을 돌아보는 짧은 글이고 `meeting`은 없습니다. 1.22.2 전에 만든 리포트에는 남은 달과 같은 모양의 글과 `meeting`이 들어 있을 수 있습니다. 이 기능 전에 만든 리포트에는 없습니다. 없으면 표시하지 않습니다.
  @JsonKey(name: r'past', required: false, includeIfNull: false)
  final bool? past;

  /// 리포트를 만든 날보다 먼저 시작해 아직 끝나지 않은 달의 남은 날 수입니다(1.23.0에서 더함). 만든 날을 넣어 셉니다. 많아야 한 달에만 있습니다. 7 이하이면 거의 끝난 달입니다. 그달의 `text`는 며칠 남았다고 말하는 짧은 글이고 `meeting`은 없습니다.
  // minimum: 1
  @JsonKey(name: r'daysLeft', required: false, includeIfNull: false)
  final int? daysLeft;

  @JsonKey(name: r'text', required: true, includeIfNull: false)
  final ReportText text;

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
          other.past == past &&
          other.daysLeft == daysLeft &&
          other.text == text &&
          other.meeting == meeting;

  @override
  int get hashCode =>
      pillar.hashCode +
      start.hashCode +
      end.hashCode +
      flow.hashCode +
      past.hashCode +
      daysLeft.hashCode +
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
