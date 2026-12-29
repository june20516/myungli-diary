//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/position.dart';
import 'package:myungli_diary/core/api/gen/model/relation_kind.dart';
import 'package:myungli_diary/core/api/gen/model/rendered_text.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_meeting.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportMeeting {
  /// Returns a new [ReportMeeting] instance.
  ReportMeeting({
    required this.kind,

    required this.natalPosition,

    required this.text,
  });

  @JsonKey(
    name: r'kind',
    required: true,
    includeIfNull: false,
    unknownEnumValue: RelationKind.unknownDefaultOpenApi,
  )
  final RelationKind kind;

  @JsonKey(name: r'natalPosition', required: true, includeIfNull: false)
  final Position natalPosition;

  @JsonKey(name: r'text', required: true, includeIfNull: false)
  final RenderedText text;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportMeeting &&
          other.kind == kind &&
          other.natalPosition == natalPosition &&
          other.text == text;

  @override
  int get hashCode => kind.hashCode + natalPosition.hashCode + text.hashCode;

  factory ReportMeeting.fromJson(Map<String, dynamic> json) =>
      _$ReportMeetingFromJson(json);

  Map<String, dynamic> toJson() => _$ReportMeetingToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
