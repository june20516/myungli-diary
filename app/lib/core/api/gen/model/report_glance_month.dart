//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/report_period.dart';
import 'package:myungli_diary/core/api/gen/model/report_text.dart';
import 'package:myungli_diary/core/api/gen/model/report_glance_similar.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_glance_month.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportGlanceMonth {
  /// Returns a new [ReportGlanceMonth] instance.
  ReportGlanceMonth({
    this.start,

    this.end,

    required this.text,

    this.periods,

    this.similar,

    this.passed,
  });

  /// 그달의 첫날. `months`의 한 달과 같습니다.
  @JsonKey(name: r'start', required: false, includeIfNull: false)
  final String? start;

  /// 그달의 마지막 날(포함)
  @JsonKey(name: r'end', required: false, includeIfNull: false)
  final String? end;

  @JsonKey(name: r'text', required: true, includeIfNull: false)
  final ReportText text;

  /// 함께 보일 때입니다(1.23.0에서 더함). 날짜 순서이고, 잇따르는 달은 한 덩이로 묶습니다. 덩이의 시작과 끝은 `months`의 경계와 같습니다. `good`은 가장 좋은 달과 `similar`의 달이고, `caution`은 고른 달과 점수가 같은 달, 그리고 그 달들과 끊기지 않고 이어진 조심할 달입니다. 고른 달(`start`, `end`)은 늘 들어 있습니다. 그런 달이 없거나 1.23.0 전에 만든 리포트면 필드가 없습니다.
  @JsonKey(name: r'periods', required: false, includeIfNull: false)
  final List<ReportPeriod>? periods;

  @JsonKey(name: r'similar', required: false, includeIfNull: false)
  final ReportGlanceSimilar? similar;

  /// 지나온 달 가운데 가장 좋았던 달입니다(1.23.0에서 더함). `glance.good`에서 남은 달에 좋은 달이 없을 때만 있습니다. 그때 함께 보일 \"남은 날 가운데 가장 좋은 날\"은 `specialDays.best`입니다.
  @JsonKey(name: r'passed', required: false, includeIfNull: false)
  final ReportPeriod? passed;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportGlanceMonth &&
          other.start == start &&
          other.end == end &&
          other.text == text &&
          other.periods == periods &&
          other.similar == similar &&
          other.passed == passed;

  @override
  int get hashCode =>
      start.hashCode +
      end.hashCode +
      text.hashCode +
      periods.hashCode +
      similar.hashCode +
      passed.hashCode;

  factory ReportGlanceMonth.fromJson(Map<String, dynamic> json) =>
      _$ReportGlanceMonthFromJson(json);

  Map<String, dynamic> toJson() => _$ReportGlanceMonthToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
