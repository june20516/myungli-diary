//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'recommended_version.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class RecommendedVersion {
  /// Returns a new [RecommendedVersion] instance.
  RecommendedVersion({required this.ios, required this.android});

  @JsonKey(name: r'ios', required: true, includeIfNull: false)
  final String ios;

  @JsonKey(name: r'android', required: true, includeIfNull: false)
  final String android;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is RecommendedVersion &&
          other.ios == ios &&
          other.android == android;

  @override
  int get hashCode => ios.hashCode + android.hashCode;

  factory RecommendedVersion.fromJson(Map<String, dynamic> json) =>
      _$RecommendedVersionFromJson(json);

  Map<String, dynamic> toJson() => _$RecommendedVersionToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
