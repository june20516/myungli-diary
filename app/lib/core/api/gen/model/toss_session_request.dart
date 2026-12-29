//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'toss_session_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class TossSessionRequest {
  /// Returns a new [TossSessionRequest] instance.
  TossSessionRequest({required this.code});

  /// 토스 SDK가 준 인증 코드. 식별키는 받지 않습니다.
  @JsonKey(name: r'code', required: true, includeIfNull: false)
  final String code;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TossSessionRequest && other.code == code;

  @override
  int get hashCode => code.hashCode;

  factory TossSessionRequest.fromJson(Map<String, dynamic> json) =>
      _$TossSessionRequestFromJson(json);

  Map<String, dynamic> toJson() => _$TossSessionRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
