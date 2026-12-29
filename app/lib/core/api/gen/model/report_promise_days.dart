//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/rendered_text.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_promise_days.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportPromiseDays {
  /// Returns a new [ReportPromiseDays] instance.
  ReportPromiseDays({required this.dates, required this.text});

  @JsonKey(name: r'dates', required: true, includeIfNull: false)
  final List<String> dates;

  @JsonKey(name: r'text', required: true, includeIfNull: false)
  final RenderedText text;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportPromiseDays && other.dates == dates && other.text == text;

  @override
  int get hashCode => dates.hashCode + text.hashCode;

  factory ReportPromiseDays.fromJson(Map<String, dynamic> json) =>
      _$ReportPromiseDaysFromJson(json);

  Map<String, dynamic> toJson() => _$ReportPromiseDaysToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
