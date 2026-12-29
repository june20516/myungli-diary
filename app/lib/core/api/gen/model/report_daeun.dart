//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/report_daeun_period.dart';
import 'package:myungli_diary/core/api/gen/model/rendered_text.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_daeun.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportDaeun {
  /// Returns a new [ReportDaeun] instance.
  ReportDaeun({this.period, required this.paragraphs});

  @JsonKey(name: r'period', required: false, includeIfNull: false)
  final ReportDaeunPeriod? period;

  @JsonKey(name: r'paragraphs', required: true, includeIfNull: false)
  final List<RenderedText> paragraphs;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportDaeun &&
          other.period == period &&
          other.paragraphs == paragraphs;

  @override
  int get hashCode => period.hashCode + paragraphs.hashCode;

  factory ReportDaeun.fromJson(Map<String, dynamic> json) =>
      _$ReportDaeunFromJson(json);

  Map<String, dynamic> toJson() => _$ReportDaeunToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
