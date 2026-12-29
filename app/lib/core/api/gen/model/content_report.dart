//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/new_year_report.dart';
import 'package:myungli_diary/core/api/gen/model/birth.dart';
import 'package:myungli_diary/core/api/gen/model/content_report_status.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'content_report.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ContentReport {
  /// Returns a new [ContentReport] instance.
  ContentReport({
    required this.number,

    required this.contentId,

    required this.status,

    required this.name,

    required this.birth,

    this.solarBirthDate,

    required this.createdAt,

    required this.expiresAt,

    this.newYear,
  });

  @JsonKey(name: r'number', required: true, includeIfNull: false)
  final String number;

  @JsonKey(name: r'contentId', required: true, includeIfNull: false)
  final String contentId;

  @JsonKey(
    name: r'status',
    required: true,
    includeIfNull: false,
    unknownEnumValue: ContentReportStatus.unknownDefaultOpenApi,
  )
  final ContentReportStatus status;

  @JsonKey(name: r'name', required: true, includeIfNull: false)
  final String name;

  @JsonKey(name: r'birth', required: true, includeIfNull: false)
  final Birth birth;

  /// 태어난 날의 양력 날짜(1.21.0에서 더함). 음력과 양력으로 다르게 넣은 같은 생일을 견주는 값입니다. 음력을 양력으로 바꾸지 못한 때에는 없습니다.
  @JsonKey(name: r'solarBirthDate', required: false, includeIfNull: false)
  final String? solarBirthDate;

  @JsonKey(name: r'createdAt', required: true, includeIfNull: false)
  final DateTime createdAt;

  @JsonKey(name: r'expiresAt', required: true, includeIfNull: false)
  final DateTime expiresAt;

  @JsonKey(name: r'newYear', required: false, includeIfNull: false)
  final NewYearReport? newYear;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ContentReport &&
          other.number == number &&
          other.contentId == contentId &&
          other.status == status &&
          other.name == name &&
          other.birth == birth &&
          other.solarBirthDate == solarBirthDate &&
          other.createdAt == createdAt &&
          other.expiresAt == expiresAt &&
          other.newYear == newYear;

  @override
  int get hashCode =>
      number.hashCode +
      contentId.hashCode +
      status.hashCode +
      name.hashCode +
      birth.hashCode +
      solarBirthDate.hashCode +
      createdAt.hashCode +
      expiresAt.hashCode +
      newYear.hashCode;

  factory ContentReport.fromJson(Map<String, dynamic> json) =>
      _$ContentReportFromJson(json);

  Map<String, dynamic> toJson() => _$ContentReportToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
