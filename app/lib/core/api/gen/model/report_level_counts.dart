//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_level_counts.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportLevelCounts {
  /// Returns a new [ReportLevelCounts] instance.
  ReportLevelCounts({
    required this.veryGood,

    required this.good,

    required this.neutral,

    required this.caution,
  });

  @JsonKey(name: r'veryGood', required: true, includeIfNull: false)
  final int veryGood;

  @JsonKey(name: r'good', required: true, includeIfNull: false)
  final int good;

  @JsonKey(name: r'neutral', required: true, includeIfNull: false)
  final int neutral;

  @JsonKey(name: r'caution', required: true, includeIfNull: false)
  final int caution;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportLevelCounts &&
          other.veryGood == veryGood &&
          other.good == good &&
          other.neutral == neutral &&
          other.caution == caution;

  @override
  int get hashCode =>
      veryGood.hashCode + good.hashCode + neutral.hashCode + caution.hashCode;

  factory ReportLevelCounts.fromJson(Map<String, dynamic> json) =>
      _$ReportLevelCountsFromJson(json);

  Map<String, dynamic> toJson() => _$ReportLevelCountsToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
