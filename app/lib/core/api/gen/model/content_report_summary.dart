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

    this.solarBirthDate,

    required this.createdAt,

    required this.expiresAt,

    this.dayLevels,

    this.title,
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

  /// 태어난 날의 양력 날짜(1.21.0에서 더함). 음력과 양력으로 다르게 넣은 같은 생일을 견주는 값입니다. 음력을 양력으로 바꾸지 못한 때에는 없습니다.
  @JsonKey(name: r'solarBirthDate', required: false, includeIfNull: false)
  final String? solarBirthDate;

  @JsonKey(name: r'createdAt', required: true, includeIfNull: false)
  final DateTime createdAt;

  /// 이 시각에 부를 이름, 사주 정보, 본문을 지웁니다(신년 리포트는 한국 시각 2029-02-04 0시).
  @JsonKey(name: r'expiresAt', required: true, includeIfNull: false)
  final DateTime expiresAt;

  /// 달력 무늬를 그리는 값입니다(1.19.0에서 더함). 해의 첫날(신년 리포트 2027은 2027-02-04)부터 하루에 한 글자이고, 본문의 `calendar.days`와 순서와 수가 같습니다. `v`는 `very_good`, `g`는 `good`, `n`은 `neutral`, `c`는 `caution`입니다. `status`가 `ready`일 때만 있습니다.
  @JsonKey(name: r'dayLevels', required: false, includeIfNull: false)
  final String? dayLevels;

  /// 그해의 제목입니다(1.23.0에서 더함). 본문의 `newYear.theme.title`과 같은 글이고, `status`가 `ready`일 때만 있습니다. 앞서 만든 리포트에도 있습니다.
  @JsonKey(name: r'title', required: false, includeIfNull: false)
  final String? title;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ContentReportSummary &&
          other.number == number &&
          other.contentId == contentId &&
          other.status == status &&
          other.name == name &&
          other.birth == birth &&
          other.solarBirthDate == solarBirthDate &&
          other.createdAt == createdAt &&
          other.expiresAt == expiresAt &&
          other.dayLevels == dayLevels &&
          other.title == title;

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
      dayLevels.hashCode +
      title.hashCode;

  factory ContentReportSummary.fromJson(Map<String, dynamic> json) =>
      _$ContentReportSummaryFromJson(json);

  Map<String, dynamic> toJson() => _$ContentReportSummaryToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
