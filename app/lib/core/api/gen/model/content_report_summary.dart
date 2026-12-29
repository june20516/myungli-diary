//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/birth.dart';
import 'package:myungli_diary/core/api/gen/model/content_report_status.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'content_report_summary.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ContentReportSummary {
  /// Returns a new [ContentReportSummary] instance.
  ContentReportSummary({
    required this.number,

    required this.contentId,

    required this.status,

    required this.name,

    required this.birth,

    required this.createdAt,

    required this.expiresAt,
  });

  /// 리포트 번호. 숫자와 영어 대문자 12자이고, 문의와 환불 때 씁니다. 번호만으로는 리포트를 열 수 없습니다.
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

  @JsonKey(name: r'createdAt', required: true, includeIfNull: false)
  final DateTime createdAt;

  /// 이 시각에 부를 이름, 사주 정보, 본문을 지웁니다(신년 리포트는 한국 시각 2029-02-04 0시).
  @JsonKey(name: r'expiresAt', required: true, includeIfNull: false)
  final DateTime expiresAt;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ContentReportSummary &&
          other.number == number &&
          other.contentId == contentId &&
          other.status == status &&
          other.name == name &&
          other.birth == birth &&
          other.createdAt == createdAt &&
          other.expiresAt == expiresAt;

  @override
  int get hashCode =>
      number.hashCode +
      contentId.hashCode +
      status.hashCode +
      name.hashCode +
      birth.hashCode +
      createdAt.hashCode +
      expiresAt.hashCode;

  factory ContentReportSummary.fromJson(Map<String, dynamic> json) =>
      _$ContentReportSummaryFromJson(json);

  Map<String, dynamic> toJson() => _$ContentReportSummaryToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
