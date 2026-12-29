//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/report_notable_month.dart';
import 'package:myungli_diary/core/api/gen/model/rendered_text.dart';
import 'package:myungli_diary/core/api/gen/model/report_topic_kind.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_topic.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportTopic {
  /// Returns a new [ReportTopic] instance.
  ReportTopic({
    required this.topic,

    required this.paragraphs,

    required this.notableMonths,
  });

  @JsonKey(
    name: r'topic',
    required: true,
    includeIfNull: false,
    unknownEnumValue: ReportTopicKind.unknownDefaultOpenApi,
  )
  final ReportTopicKind topic;

  @JsonKey(name: r'paragraphs', required: true, includeIfNull: false)
  final List<RenderedText> paragraphs;

  /// 눈여겨볼 달. `good`과 `busy` 가운데 많아야 하나, `caution`이 많아야 하나이고 `caution`이 뒤입니다. 없으면 빈 배열입니다.
  @JsonKey(name: r'notableMonths', required: true, includeIfNull: false)
  final List<ReportNotableMonth> notableMonths;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportTopic &&
          other.topic == topic &&
          other.paragraphs == paragraphs &&
          other.notableMonths == notableMonths;

  @override
  int get hashCode =>
      topic.hashCode + paragraphs.hashCode + notableMonths.hashCode;

  factory ReportTopic.fromJson(Map<String, dynamic> json) =>
      _$ReportTopicFromJson(json);

  Map<String, dynamic> toJson() => _$ReportTopicToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
