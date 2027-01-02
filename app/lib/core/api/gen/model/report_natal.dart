//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/strength_level.dart';
import 'package:myungli_diary/core/api/gen/model/five_element.dart';
import 'package:myungli_diary/core/api/gen/model/chart_pillars.dart';
import 'package:myungli_diary/core/api/gen/model/report_text.dart';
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

    this.yearNote,
  });

  @JsonKey(name: r'pillars', required: true, includeIfNull: false)
  final ChartPillars pillars;

  @JsonKey(name: r'strength', required: true, includeIfNull: false)
  final StrengthLevel strength;

  @JsonKey(name: r'yongsin', required: true, includeIfNull: false)
  final FiveElement yongsin;

  @JsonKey(name: r'paragraphs', required: true, includeIfNull: false)
  final List<ReportText> paragraphs;

  /// 사주에서 보는 태어난 해가 평소 아는 띠와 다를 수 있는 까닭입니다(1.25.0에서 더함). 1월 1일부터, 그해 입춘과 설 가운데 늦은 날의 전날까지 태어난 사람에게만 있습니다. 앞서 만든 리포트에는 없습니다.
  @JsonKey(name: r'yearNote', required: false, includeIfNull: false)
  final ReportText? yearNote;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportNatal &&
          other.pillars == pillars &&
          other.strength == strength &&
          other.yongsin == yongsin &&
          other.paragraphs == paragraphs &&
          other.yearNote == yearNote;

  @override
  int get hashCode =>
      pillars.hashCode +
      strength.hashCode +
      yongsin.hashCode +
      paragraphs.hashCode +
      yearNote.hashCode;

  factory ReportNatal.fromJson(Map<String, dynamic> json) =>
      _$ReportNatalFromJson(json);

  Map<String, dynamic> toJson() => _$ReportNatalToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
