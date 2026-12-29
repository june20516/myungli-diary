//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/rendered_text.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_rarity.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportRarity {
  /// Returns a new [ReportRarity] instance.
  ReportRarity({required this.oneIn, required this.under, required this.text});

  // minimum: 1
  @JsonKey(name: r'oneIn', required: true, includeIfNull: false)
  final int oneIn;

  @JsonKey(name: r'under', required: true, includeIfNull: false)
  final bool under;

  @JsonKey(name: r'text', required: true, includeIfNull: false)
  final RenderedText text;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportRarity &&
          other.oneIn == oneIn &&
          other.under == under &&
          other.text == text;

  @override
  int get hashCode => oneIn.hashCode + under.hashCode + text.hashCode;

  factory ReportRarity.fromJson(Map<String, dynamic> json) =>
      _$ReportRarityFromJson(json);

  Map<String, dynamic> toJson() => _$ReportRarityToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
