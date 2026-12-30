//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/report_glance_month.dart';
import 'package:myungli_diary/core/api/gen/model/report_text.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_glance.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportGlance {
  /// Returns a new [ReportGlance] instance.
  ReportGlance({
    required this.good,

    required this.caution,

    required this.remember,
  });

  @JsonKey(name: r'good', required: true, includeIfNull: false)
  final ReportGlanceMonth good;

  @JsonKey(name: r'caution', required: true, includeIfNull: false)
  final ReportGlanceMonth caution;

  @JsonKey(name: r'remember', required: true, includeIfNull: false)
  final ReportText remember;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportGlance &&
          other.good == good &&
          other.caution == caution &&
          other.remember == remember;

  @override
  int get hashCode => good.hashCode + caution.hashCode + remember.hashCode;

  factory ReportGlance.fromJson(Map<String, dynamic> json) =>
      _$ReportGlanceFromJson(json);

  Map<String, dynamic> toJson() => _$ReportGlanceToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
