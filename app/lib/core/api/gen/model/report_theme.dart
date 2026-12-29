//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/rendered_text.dart';
import 'package:myungli_diary/core/api/gen/model/report_meeting.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_theme.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportTheme {
  /// Returns a new [ReportTheme] instance.
  ReportTheme({
    required this.title,

    required this.paragraphs,

    required this.meetings,
  });

  @JsonKey(name: r'title', required: true, includeIfNull: false)
  final RenderedText title;

  @JsonKey(name: r'paragraphs', required: true, includeIfNull: false)
  final List<RenderedText> paragraphs;

  @JsonKey(name: r'meetings', required: true, includeIfNull: false)
  final List<ReportMeeting> meetings;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportTheme &&
          other.title == title &&
          other.paragraphs == paragraphs &&
          other.meetings == meetings;

  @override
  int get hashCode => title.hashCode + paragraphs.hashCode + meetings.hashCode;

  factory ReportTheme.fromJson(Map<String, dynamic> json) =>
      _$ReportThemeFromJson(json);

  Map<String, dynamic> toJson() => _$ReportThemeToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
