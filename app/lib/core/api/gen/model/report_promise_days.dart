//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/report_text.dart';
import 'package:myungli_diary/core/api/gen/model/report_day_note.dart';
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
  ReportPromiseDays({required this.dates, required this.text, this.note});

  @JsonKey(name: r'dates', required: true, includeIfNull: false)
  final List<String> dates;

  @JsonKey(name: r'text', required: true, includeIfNull: false)
  final ReportText text;

  @JsonKey(name: r'note', required: false, includeIfNull: false)
  final ReportDayNote? note;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportPromiseDays &&
          other.dates == dates &&
          other.text == text &&
          other.note == note;

  @override
  int get hashCode => dates.hashCode + text.hashCode + note.hashCode;

  factory ReportPromiseDays.fromJson(Map<String, dynamic> json) =>
      _$ReportPromiseDaysFromJson(json);

  Map<String, dynamic> toJson() => _$ReportPromiseDaysToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
