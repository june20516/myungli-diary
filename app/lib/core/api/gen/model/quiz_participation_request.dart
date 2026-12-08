//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'quiz_participation_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class QuizParticipationRequest {
  /// Returns a new [QuizParticipationRequest] instance.
  QuizParticipationRequest({required this.resultId});

  /// 참여한 결과 id. 그 테스트의 결과 목록에 있어야 합니다.
  @JsonKey(name: r'resultId', required: true, includeIfNull: false)
  final String resultId;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is QuizParticipationRequest && other.resultId == resultId;

  @override
  int get hashCode => resultId.hashCode;

  factory QuizParticipationRequest.fromJson(Map<String, dynamic> json) =>
      _$QuizParticipationRequestFromJson(json);

  Map<String, dynamic> toJson() => _$QuizParticipationRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
