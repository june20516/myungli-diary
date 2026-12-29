//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/rendered_text.dart';
import 'package:myungli_diary/core/api/gen/model/luck_level.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_same_name_day.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportSameNameDay {
  /// Returns a new [ReportSameNameDay] instance.
  ReportSameNameDay({
    required this.date,

    required this.luckLevel,

    required this.text,
  });

  @JsonKey(name: r'date', required: true, includeIfNull: false)
  final String date;

  @JsonKey(name: r'luckLevel', required: true, includeIfNull: false)
  final LuckLevel luckLevel;

  @JsonKey(name: r'text', required: true, includeIfNull: false)
  final RenderedText text;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportSameNameDay &&
          other.date == date &&
          other.luckLevel == luckLevel &&
          other.text == text;

  @override
  int get hashCode => date.hashCode + luckLevel.hashCode + text.hashCode;

  factory ReportSameNameDay.fromJson(Map<String, dynamic> json) =>
      _$ReportSameNameDayFromJson(json);

  Map<String, dynamic> toJson() => _$ReportSameNameDayToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
