//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/report_day.dart';
import 'package:myungli_diary/core/api/gen/model/rendered_text.dart';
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

    required this.days,
  });

  @JsonKey(name: r'text', required: true, includeIfNull: false)
  final RenderedText text;

  @JsonKey(name: r'counts', required: true, includeIfNull: false)
  final ReportLevelCounts counts;

  /// `start`부터 `end`까지 하루도 빠짐없이
  @JsonKey(name: r'days', required: true, includeIfNull: false)
  final List<ReportDay> days;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportCalendar &&
          other.text == text &&
          other.counts == counts &&
          other.days == days;

  @override
  int get hashCode => text.hashCode + counts.hashCode + days.hashCode;

  factory ReportCalendar.fromJson(Map<String, dynamic> json) =>
      _$ReportCalendarFromJson(json);

  Map<String, dynamic> toJson() => _$ReportCalendarToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
