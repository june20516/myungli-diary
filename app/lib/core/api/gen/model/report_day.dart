//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/luck_level.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_day.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportDay {
  /// Returns a new [ReportDay] instance.
  ReportDay({required this.date, required this.luckLevel});

  @JsonKey(name: r'date', required: true, includeIfNull: false)
  final String date;

  @JsonKey(name: r'luckLevel', required: true, includeIfNull: false)
  final LuckLevel luckLevel;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportDay && other.date == date && other.luckLevel == luckLevel;

  @override
  int get hashCode => date.hashCode + luckLevel.hashCode;

  factory ReportDay.fromJson(Map<String, dynamic> json) =>
      _$ReportDayFromJson(json);

  Map<String, dynamic> toJson() => _$ReportDayToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
