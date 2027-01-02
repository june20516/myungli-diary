//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/report_text.dart';
import 'package:myungli_diary/core/api/gen/model/report_similar_month.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_glance_similar.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportGlanceSimilar {
  /// Returns a new [ReportGlanceSimilar] instance.
  ReportGlanceSimilar({required this.text, required this.months});

  @JsonKey(name: r'text', required: true, includeIfNull: false)
  final ReportText text;

  /// 고른 달(`start`, `end`)을 뺀 나머지. 날짜 순서입니다.
  @JsonKey(name: r'months', required: true, includeIfNull: false)
  final List<ReportSimilarMonth> months;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportGlanceSimilar &&
          other.text == text &&
          other.months == months;

  @override
  int get hashCode => text.hashCode + months.hashCode;

  factory ReportGlanceSimilar.fromJson(Map<String, dynamic> json) =>
      _$ReportGlanceSimilarFromJson(json);

  Map<String, dynamic> toJson() => _$ReportGlanceSimilarToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
