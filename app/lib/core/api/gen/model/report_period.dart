//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_period.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportPeriod {
  /// Returns a new [ReportPeriod] instance.
  ReportPeriod({required this.start, required this.end});

  @JsonKey(name: r'start', required: true, includeIfNull: false)
  final String start;

  /// 마지막 날(포함)
  @JsonKey(name: r'end', required: true, includeIfNull: false)
  final String end;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportPeriod && other.start == start && other.end == end;

  @override
  int get hashCode => start.hashCode + end.hashCode;

  factory ReportPeriod.fromJson(Map<String, dynamic> json) =>
      _$ReportPeriodFromJson(json);

  Map<String, dynamic> toJson() => _$ReportPeriodToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
