//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/device_platform.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'device_input.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DeviceInput {
  /// Returns a new [DeviceInput] instance.
  DeviceInput({this.installationId, this.fcmToken, required this.platform});

  /// app이 설치본마다 처음 실행할 때 만들어 기기 안에만 두는 값입니다(D157 ③). 재설치와 새 기기에서 새 값이고, 백업과 기기 이전으로 옮기지 않습니다. 1.17.0 전 앱은 보내지 않습니다.
  @JsonKey(name: r'installationId', required: false, includeIfNull: false)
  final String? installationId;

  /// FCM 토큰. 알림 권한이 없어 받지 못했으면 생략합니다. `installationId`가 없으면 필수입니다.
  @JsonKey(name: r'fcmToken', required: false, includeIfNull: false)
  final String? fcmToken;

  @JsonKey(name: r'platform', required: true, includeIfNull: false)
  final DevicePlatform platform;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DeviceInput &&
          other.installationId == installationId &&
          other.fcmToken == fcmToken &&
          other.platform == platform;

  @override
  int get hashCode =>
      installationId.hashCode + fcmToken.hashCode + platform.hashCode;

  factory DeviceInput.fromJson(Map<String, dynamic> json) =>
      _$DeviceInputFromJson(json);

  Map<String, dynamic> toJson() => _$DeviceInputToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
