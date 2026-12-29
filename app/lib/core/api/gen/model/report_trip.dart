//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/rendered_text.dart';
import 'package:myungli_diary/core/api/gen/model/direction.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_trip.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportTrip {
  /// Returns a new [ReportTrip] instance.
  ReportTrip({
    required this.start,

    required this.end,

    required this.direction,

    required this.text,
  });

  @JsonKey(name: r'start', required: true, includeIfNull: false)
  final String start;

  /// 마지막 날(포함)
  @JsonKey(name: r'end', required: true, includeIfNull: false)
  final String end;

  @JsonKey(name: r'direction', required: true, includeIfNull: false)
  final Direction direction;

  @JsonKey(name: r'text', required: true, includeIfNull: false)
  final RenderedText text;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportTrip &&
          other.start == start &&
          other.end == end &&
          other.direction == direction &&
          other.text == text;

  @override
  int get hashCode =>
      start.hashCode + end.hashCode + direction.hashCode + text.hashCode;

  factory ReportTrip.fromJson(Map<String, dynamic> json) =>
      _$ReportTripFromJson(json);

  Map<String, dynamic> toJson() => _$ReportTripToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
