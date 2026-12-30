//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/report_text.dart';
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
  ReportGlanceMonth({this.start, this.end, required this.text});

  /// 그달의 첫날. `months`의 한 달과 같습니다.
  @JsonKey(name: r'start', required: false, includeIfNull: false)
  final String? start;

  /// 그달의 마지막 날(포함)
  @JsonKey(name: r'end', required: false, includeIfNull: false)
  final String? end;

  @JsonKey(name: r'text', required: true, includeIfNull: false)
  final ReportText text;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportGlanceMonth &&
          other.start == start &&
          other.end == end &&
          other.text == text;

  @override
  int get hashCode => start.hashCode + end.hashCode + text.hashCode;

  factory ReportGlanceMonth.fromJson(Map<String, dynamic> json) =>
      _$ReportGlanceMonthFromJson(json);

  Map<String, dynamic> toJson() => _$ReportGlanceMonthToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
