//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'content_report_check.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ContentReportCheck {
  /// Returns a new [ContentReportCheck] instance.
  ContentReportCheck({required this.solarBirthDate});

  /// 태어난 날의 양력 날짜. 이미 산 리포트의 `solarBirthDate`와 견줍니다.
  @JsonKey(name: r'solarBirthDate', required: true, includeIfNull: false)
  final String solarBirthDate;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ContentReportCheck && other.solarBirthDate == solarBirthDate;

  @override
  int get hashCode => solarBirthDate.hashCode;

  factory ContentReportCheck.fromJson(Map<String, dynamic> json) =>
      _$ContentReportCheckFromJson(json);

  Map<String, dynamic> toJson() => _$ContentReportCheckToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
