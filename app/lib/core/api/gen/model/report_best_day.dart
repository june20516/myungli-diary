//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/report_text.dart';
import 'package:myungli_diary/core/api/gen/model/report_day_note.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_best_day.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportBestDay {
  /// Returns a new [ReportBestDay] instance.
  ReportBestDay({required this.date, required this.text, this.note});

  @JsonKey(name: r'date', required: true, includeIfNull: false)
  final String date;

  @JsonKey(name: r'text', required: true, includeIfNull: false)
  final ReportText text;

  @JsonKey(name: r'note', required: false, includeIfNull: false)
  final ReportDayNote? note;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportBestDay &&
          other.date == date &&
          other.text == text &&
          other.note == note;

  @override
  int get hashCode => date.hashCode + text.hashCode + note.hashCode;

  factory ReportBestDay.fromJson(Map<String, dynamic> json) =>
      _$ReportBestDayFromJson(json);

  Map<String, dynamic> toJson() => _$ReportBestDayToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
