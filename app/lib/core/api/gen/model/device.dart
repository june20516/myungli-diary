//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/device_platform.dart';
import 'package:myungli_diary/core/api/gen/model/notification_setting.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'device.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class Device {
  /// Returns a new [Device] instance.
  Device({
    required this.id,

    this.installationId,

    required this.platform,

    required this.notification,
  });

  @JsonKey(name: r'id', required: true, includeIfNull: false)
  final String id;

  /// 등록한 설치 id. 1.17.0 전 앱이 등록해 아직 설치 id가 없는 기기는 생략합니다.
  @JsonKey(name: r'installationId', required: false, includeIfNull: false)
  final String? installationId;

  @JsonKey(name: r'platform', required: true, includeIfNull: false)
  final DevicePlatform platform;

  @JsonKey(name: r'notification', required: true, includeIfNull: false)
  final NotificationSetting notification;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Device &&
          other.id == id &&
          other.installationId == installationId &&
          other.platform == platform &&
          other.notification == notification;

  @override
  int get hashCode =>
      id.hashCode +
      installationId.hashCode +
      platform.hashCode +
      notification.hashCode;

  factory Device.fromJson(Map<String, dynamic> json) => _$DeviceFromJson(json);

  Map<String, dynamic> toJson() => _$DeviceToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
