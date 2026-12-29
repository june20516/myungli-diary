//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/rendered_text.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_notable_month.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportNotableMonth {
  /// Returns a new [ReportNotableMonth] instance.
  ReportNotableMonth({
    required this.kind,

    required this.start,

    required this.end,

    this.text,
  });

  @JsonKey(name: r'kind', required: true, includeIfNull: false)
  final ReportNotableMonthKindEnum kind;

  @JsonKey(name: r'start', required: true, includeIfNull: false)
  final String start;

  @JsonKey(name: r'end', required: true, includeIfNull: false)
  final String end;

  @JsonKey(name: r'text', required: false, includeIfNull: false)
  final RenderedText? text;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportNotableMonth &&
          other.kind == kind &&
          other.start == start &&
          other.end == end &&
          other.text == text;

  @override
  int get hashCode =>
      kind.hashCode + start.hashCode + end.hashCode + text.hashCode;

  factory ReportNotableMonth.fromJson(Map<String, dynamic> json) =>
      _$ReportNotableMonthFromJson(json);

  Map<String, dynamic> toJson() => _$ReportNotableMonthToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum ReportNotableMonthKindEnum {
  @JsonValue(r'good')
  good(r'good'),
  @JsonValue(r'busy')
  busy(r'busy'),
  @JsonValue(r'caution')
  caution(r'caution');

  const ReportNotableMonthKindEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
