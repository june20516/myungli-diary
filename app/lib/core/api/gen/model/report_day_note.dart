//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/segment.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_day_note.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportDayNote {
  /// Returns a new [ReportDayNote] instance.
  ReportDayNote({required this.segments, this.leadCount});

  @JsonKey(name: r'segments', required: true, includeIfNull: false)
  final List<Segment> segments;

  // minimum: 1
  @JsonKey(name: r'leadCount', required: false, includeIfNull: false)
  final int? leadCount;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportDayNote &&
          other.segments == segments &&
          other.leadCount == leadCount;

  @override
  int get hashCode => segments.hashCode + leadCount.hashCode;

  factory ReportDayNote.fromJson(Map<String, dynamic> json) =>
      _$ReportDayNoteFromJson(json);

  Map<String, dynamic> toJson() => _$ReportDayNoteToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
