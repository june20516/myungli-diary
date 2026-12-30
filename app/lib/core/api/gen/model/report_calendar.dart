//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/report_day.dart';
import 'package:myungli_diary/core/api/gen/model/report_text.dart';
import 'package:myungli_diary/core/api/gen/model/report_level_counts.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_calendar.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportCalendar {
  /// Returns a new [ReportCalendar] instance.
  ReportCalendar({
    required this.text,

    required this.counts,

    this.countsFrom,

    required this.days,
  });

  @JsonKey(name: r'text', required: true, includeIfNull: false)
  final ReportText text;

  @JsonKey(name: r'counts', required: true, includeIfNull: false)
  final ReportLevelCounts counts;

  /// 수를 세기 시작한 날입니다(1.22.0에서 더함). 그해의 첫날과 리포트를 만든 날 가운데 늦은 쪽입니다. 이 기능 전에 만든 리포트에는 없고, 그때 `counts`는 `start`부터 센 수입니다.
  @JsonKey(name: r'countsFrom', required: false, includeIfNull: false)
  final String? countsFrom;

  /// `start`부터 `end`까지 하루도 빠짐없이
  @JsonKey(name: r'days', required: true, includeIfNull: false)
  final List<ReportDay> days;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportCalendar &&
          other.text == text &&
          other.counts == counts &&
          other.countsFrom == countsFrom &&
          other.days == days;

  @override
  int get hashCode =>
      text.hashCode + counts.hashCode + countsFrom.hashCode + days.hashCode;

  factory ReportCalendar.fromJson(Map<String, dynamic> json) =>
      _$ReportCalendarFromJson(json);

  Map<String, dynamic> toJson() => _$ReportCalendarToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
