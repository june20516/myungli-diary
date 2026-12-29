//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'buyer_session.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class BuyerSession {
  /// Returns a new [BuyerSession] instance.
  BuyerSession({required this.accessToken, required this.expiresAt});

  @JsonKey(name: r'accessToken', required: true, includeIfNull: false)
  final String accessToken;

  @JsonKey(name: r'expiresAt', required: true, includeIfNull: false)
  final DateTime expiresAt;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is BuyerSession &&
          other.accessToken == accessToken &&
          other.expiresAt == expiresAt;

  @override
  int get hashCode => accessToken.hashCode + expiresAt.hashCode;

  factory BuyerSession.fromJson(Map<String, dynamic> json) =>
      _$BuyerSessionFromJson(json);

  Map<String, dynamic> toJson() => _$BuyerSessionToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
