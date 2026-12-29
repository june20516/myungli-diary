//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_tag_rarity.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportTagRarity {
  /// Returns a new [ReportTagRarity] instance.
  ReportTagRarity({required this.oneIn});

  // minimum: 2
  @JsonKey(name: r'oneIn', required: true, includeIfNull: false)
  final int oneIn;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportTagRarity && other.oneIn == oneIn;

  @override
  int get hashCode => oneIn.hashCode;

  factory ReportTagRarity.fromJson(Map<String, dynamic> json) =>
      _$ReportTagRarityFromJson(json);

  Map<String, dynamic> toJson() => _$ReportTagRarityToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
