//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/quiz_result_count.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'quiz_stats.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class QuizStats {
  /// Returns a new [QuizStats] instance.
  QuizStats({
    required this.total,

    required this.displayThreshold,

    required this.results,
  });

  /// 모든 결과의 참여 수 합계
  // minimum: 0
  @JsonKey(name: r'total', required: true, includeIfNull: false)
  final int total;

  /// 숫자를 보여 줄 최소 `total`
  // minimum: 0
  @JsonKey(name: r'displayThreshold', required: true, includeIfNull: false)
  final int displayThreshold;

  /// 허용 목록의 결과 전부, 목록 순서(0 포함)
  @JsonKey(name: r'results', required: true, includeIfNull: false)
  final List<QuizResultCount> results;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is QuizStats &&
          other.total == total &&
          other.displayThreshold == displayThreshold &&
          other.results == results;

  @override
  int get hashCode =>
      total.hashCode + displayThreshold.hashCode + results.hashCode;

  factory QuizStats.fromJson(Map<String, dynamic> json) =>
      _$QuizStatsFromJson(json);

  Map<String, dynamic> toJson() => _$QuizStatsToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
