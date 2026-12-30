//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/report_text.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_similar_month.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportSimilarMonth {
  /// Returns a new [ReportSimilarMonth] instance.
  ReportSimilarMonth({
    required this.start,

    required this.end,

    required this.text,
  });

  @JsonKey(name: r'start', required: true, includeIfNull: false)
  final String start;

  /// 마지막 날(포함)
  @JsonKey(name: r'end', required: true, includeIfNull: false)
  final String end;

  @JsonKey(name: r'text', required: true, includeIfNull: false)
  final ReportText text;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportSimilarMonth &&
          other.start == start &&
          other.end == end &&
          other.text == text;

  @override
  int get hashCode => start.hashCode + end.hashCode + text.hashCode;

  factory ReportSimilarMonth.fromJson(Map<String, dynamic> json) =>
      _$ReportSimilarMonthFromJson(json);

  Map<String, dynamic> toJson() => _$ReportSimilarMonthToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
