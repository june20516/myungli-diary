//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/strength_level.dart';
import 'package:myungli_diary/core/api/gen/model/five_element.dart';
import 'package:myungli_diary/core/api/gen/model/chart_pillars.dart';
import 'package:myungli_diary/core/api/gen/model/rendered_text.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_natal.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportNatal {
  /// Returns a new [ReportNatal] instance.
  ReportNatal({
    required this.pillars,

    required this.strength,

    required this.yongsin,

    required this.paragraphs,
  });

  @JsonKey(name: r'pillars', required: true, includeIfNull: false)
  final ChartPillars pillars;

  @JsonKey(name: r'strength', required: true, includeIfNull: false)
  final StrengthLevel strength;

  @JsonKey(name: r'yongsin', required: true, includeIfNull: false)
  final FiveElement yongsin;

  @JsonKey(name: r'paragraphs', required: true, includeIfNull: false)
  final List<RenderedText> paragraphs;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportNatal &&
          other.pillars == pillars &&
          other.strength == strength &&
          other.yongsin == yongsin &&
          other.paragraphs == paragraphs;

  @override
  int get hashCode =>
      pillars.hashCode +
      strength.hashCode +
      yongsin.hashCode +
      paragraphs.hashCode;

  factory ReportNatal.fromJson(Map<String, dynamic> json) =>
      _$ReportNatalFromJson(json);

  Map<String, dynamic> toJson() => _$ReportNatalToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
