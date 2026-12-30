//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/report_calendar.dart';
import 'package:myungli_diary/core/api/gen/model/report_natal.dart';
import 'package:myungli_diary/core/api/gen/model/report_special_days.dart';
import 'package:myungli_diary/core/api/gen/model/report_daeun.dart';
import 'package:myungli_diary/core/api/gen/model/report_glance.dart';
import 'package:myungli_diary/core/api/gen/model/report_topic.dart';
import 'package:myungli_diary/core/api/gen/model/pillar.dart';
import 'package:myungli_diary/core/api/gen/model/report_theme.dart';
import 'package:myungli_diary/core/api/gen/model/report_rarity.dart';
import 'package:myungli_diary/core/api/gen/model/report_tag.dart';
import 'package:myungli_diary/core/api/gen/model/report_text.dart';
import 'package:myungli_diary/core/api/gen/model/report_month.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'new_year_report.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class NewYearReport {
  /// Returns a new [NewYearReport] instance.
  NewYearReport({
    required this.year,

    required this.pillar,

    required this.start,

    required this.end,

    required this.headline,

    this.glance,

    required this.natal,

    required this.daeun,

    required this.theme,

    required this.topics,

    required this.months,

    this.monthsAhead,

    this.monthsPast,

    required this.calendar,

    required this.specialDays,

    this.tags,

    this.rarity,

    required this.wrap,
  });

  @JsonKey(name: r'year', required: true, includeIfNull: false)
  final int year;

  @JsonKey(name: r'pillar', required: true, includeIfNull: false)
  final Pillar pillar;

  /// 이 해의 첫날(입춘 기준, 포함)
  @JsonKey(name: r'start', required: true, includeIfNull: false)
  final String start;

  /// 이 해의 마지막 날(포함)
  @JsonKey(name: r'end', required: true, includeIfNull: false)
  final String end;

  @JsonKey(name: r'headline', required: true, includeIfNull: false)
  final ReportText headline;

  @JsonKey(name: r'glance', required: false, includeIfNull: false)
  final ReportGlance? glance;

  @JsonKey(name: r'natal', required: true, includeIfNull: false)
  final ReportNatal natal;

  @JsonKey(name: r'daeun', required: true, includeIfNull: false)
  final ReportDaeun daeun;

  @JsonKey(name: r'theme', required: true, includeIfNull: false)
  final ReportTheme theme;

  /// 일, 돈, 관계, 몸과 마음 순서로 네 개
  @JsonKey(name: r'topics', required: true, includeIfNull: false)
  final List<ReportTopic> topics;

  /// 寅월부터 열두 달. 날짜가 빈틈없이 이어집니다.
  @JsonKey(name: r'months', required: true, includeIfNull: false)
  final List<ReportMonth> months;

  /// 남은 달의 머리글입니다(1.23.0에서 더함). 끝난 달이 하나라도 있고 이레가 넘게 남은 달이 있을 때만 있습니다.
  @JsonKey(name: r'monthsAhead', required: false, includeIfNull: false)
  final ReportText? monthsAhead;

  /// 지나온 달의 끝에 묶는 글입니다(1.23.0에서 더함). 끝난 달이 셋 이상일 때만 있습니다.
  @JsonKey(name: r'monthsPast', required: false, includeIfNull: false)
  final ReportText? monthsPast;

  @JsonKey(name: r'calendar', required: true, includeIfNull: false)
  final ReportCalendar calendar;

  @JsonKey(name: r'specialDays', required: true, includeIfNull: false)
  final ReportSpecialDays specialDays;

  /// 그 사람에게 유난한 특별한 날의 이름표입니다(1.21.0에서 더함). 유난한 차례이고, 이 순서대로 보여 줍니다. 같은 `family`는 하나뿐입니다. 해당하는 것이 없으면 빈 배열이고, 이 기능 전에 만든 리포트에는 필드가 없습니다.
  @JsonKey(name: r'tags', required: false, includeIfNull: false)
  final List<ReportTag>? tags;

  @JsonKey(name: r'rarity', required: false, includeIfNull: false)
  final ReportRarity? rarity;

  @JsonKey(name: r'wrap', required: true, includeIfNull: false)
  final ReportText wrap;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is NewYearReport &&
          other.year == year &&
          other.pillar == pillar &&
          other.start == start &&
          other.end == end &&
          other.headline == headline &&
          other.glance == glance &&
          other.natal == natal &&
          other.daeun == daeun &&
          other.theme == theme &&
          other.topics == topics &&
          other.months == months &&
          other.monthsAhead == monthsAhead &&
          other.monthsPast == monthsPast &&
          other.calendar == calendar &&
          other.specialDays == specialDays &&
          other.tags == tags &&
          other.rarity == rarity &&
          other.wrap == wrap;

  @override
  int get hashCode =>
      year.hashCode +
      pillar.hashCode +
      start.hashCode +
      end.hashCode +
      headline.hashCode +
      glance.hashCode +
      natal.hashCode +
      daeun.hashCode +
      theme.hashCode +
      topics.hashCode +
      months.hashCode +
      monthsAhead.hashCode +
      monthsPast.hashCode +
      calendar.hashCode +
      specialDays.hashCode +
      tags.hashCode +
      rarity.hashCode +
      wrap.hashCode;

  factory NewYearReport.fromJson(Map<String, dynamic> json) =>
      _$NewYearReportFromJson(json);

  Map<String, dynamic> toJson() => _$NewYearReportToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
