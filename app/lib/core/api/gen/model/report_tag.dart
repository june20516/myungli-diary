//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/report_tag_kind.dart';
import 'package:myungli_diary/core/api/gen/model/report_tag_rarity.dart';
import 'package:myungli_diary/core/api/gen/model/report_tag_period.dart';
import 'package:myungli_diary/core/api/gen/model/report_tag_count.dart';
import 'package:myungli_diary/core/api/gen/model/report_tag_family.dart';
import 'package:myungli_diary/core/api/gen/model/report_text.dart';
import 'package:myungli_diary/core/api/gen/model/report_day_note.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_tag.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportTag {
  /// Returns a new [ReportTag] instance.
  ReportTag({
    required this.kind,

    required this.family,

    required this.title,

    required this.text,

    this.note,

    this.count,

    required this.dates,

    this.allDates,

    this.period,

    this.allPeriods,

    this.rarity,
  });

  @JsonKey(
    name: r'kind',
    required: true,
    includeIfNull: false,
    unknownEnumValue: ReportTagKind.unknownDefaultOpenApi,
  )
  final ReportTagKind kind;

  @JsonKey(
    name: r'family',
    required: true,
    includeIfNull: false,
    unknownEnumValue: ReportTagFamily.unknownDefaultOpenApi,
  )
  final ReportTagFamily family;

  @JsonKey(name: r'title', required: true, includeIfNull: false)
  final ReportText title;

  @JsonKey(name: r'text', required: true, includeIfNull: false)
  final ReportText text;

  @JsonKey(name: r'note', required: false, includeIfNull: false)
  final ReportDayNote? note;

  @JsonKey(name: r'count', required: false, includeIfNull: false)
  final ReportTagCount? count;

  /// 드는 날 가운데 가장 좋은 날 셋까지. 날짜 순서입니다. 드는 날의 수는 `count`입니다.
  @JsonKey(name: r'dates', required: true, includeIfNull: false)
  final List<String> dates;

  /// 드는 날 전부. 날짜 순서이고 달력에 표시할 때 씁니다. 날을 말하는 이름표에만 있습니다. 만든 날부터 풀이의 끝(이듬해 입춘)까지입니다(1.24.3 전에 만든 리포트는 그해 12월 31일까지).
  @JsonKey(name: r'allDates', required: false, includeIfNull: false)
  final List<String>? allDates;

  @JsonKey(name: r'period', required: false, includeIfNull: false)
  final ReportTagPeriod? period;

  /// `period`와 같은 길이로 이어지는 때 전부입니다(1.23.0에서 더함). 날짜 순서이고 `period`는 그 첫째입니다. 이어지는 기간의 이름표에만 있고, 앞서 만든 리포트에는 없습니다.
  @JsonKey(name: r'allPeriods', required: false, includeIfNull: false)
  final List<ReportTagPeriod>? allPeriods;

  @JsonKey(name: r'rarity', required: false, includeIfNull: false)
  final ReportTagRarity? rarity;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportTag &&
          other.kind == kind &&
          other.family == family &&
          other.title == title &&
          other.text == text &&
          other.note == note &&
          other.count == count &&
          other.dates == dates &&
          other.allDates == allDates &&
          other.period == period &&
          other.allPeriods == allPeriods &&
          other.rarity == rarity;

  @override
  int get hashCode =>
      kind.hashCode +
      family.hashCode +
      title.hashCode +
      text.hashCode +
      note.hashCode +
      count.hashCode +
      dates.hashCode +
      allDates.hashCode +
      period.hashCode +
      allPeriods.hashCode +
      rarity.hashCode;

  factory ReportTag.fromJson(Map<String, dynamic> json) =>
      _$ReportTagFromJson(json);

  Map<String, dynamic> toJson() => _$ReportTagToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
