//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'quiz_result_count.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class QuizResultCount {
  /// Returns a new [QuizResultCount] instance.
  QuizResultCount({required this.id, required this.count});

  @JsonKey(name: r'id', required: true, includeIfNull: false)
  final String id;

  // minimum: 0
  @JsonKey(name: r'count', required: true, includeIfNull: false)
  final int count;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is QuizResultCount && other.id == id && other.count == count;

  @override
  int get hashCode => id.hashCode + count.hashCode;

  factory QuizResultCount.fromJson(Map<String, dynamic> json) =>
      _$QuizResultCountFromJson(json);

  Map<String, dynamic> toJson() => _$QuizResultCountToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
