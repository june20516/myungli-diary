//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/pillar.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_daeun_period.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportDaeunPeriod {
  /// Returns a new [ReportDaeunPeriod] instance.
  ReportDaeunPeriod({
    required this.pillar,

    required this.startYear,

    required this.endYear,
  });

  @JsonKey(name: r'pillar', required: true, includeIfNull: false)
  final Pillar pillar;

  @JsonKey(name: r'startYear', required: true, includeIfNull: false)
  final int startYear;

  /// 마지막 해(포함). `startYear`의 9년 뒤입니다.
  @JsonKey(name: r'endYear', required: true, includeIfNull: false)
  final int endYear;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportDaeunPeriod &&
          other.pillar == pillar &&
          other.startYear == startYear &&
          other.endYear == endYear;

  @override
  int get hashCode => pillar.hashCode + startYear.hashCode + endYear.hashCode;

  factory ReportDaeunPeriod.fromJson(Map<String, dynamic> json) =>
      _$ReportDaeunPeriodFromJson(json);

  Map<String, dynamic> toJson() => _$ReportDaeunPeriodToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
