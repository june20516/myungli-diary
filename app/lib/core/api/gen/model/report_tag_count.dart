//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_tag_count.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportTagCount {
  /// Returns a new [ReportTagCount] instance.
  ReportTagCount({required this.value, required this.unit});

  // minimum: 1
  @JsonKey(name: r'value', required: true, includeIfNull: false)
  final int value;

  @JsonKey(name: r'unit', required: true, includeIfNull: false)
  final ReportTagCountUnitEnum unit;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportTagCount && other.value == value && other.unit == unit;

  @override
  int get hashCode => value.hashCode + unit.hashCode;

  factory ReportTagCount.fromJson(Map<String, dynamic> json) =>
      _$ReportTagCountFromJson(json);

  Map<String, dynamic> toJson() => _$ReportTagCountToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum ReportTagCountUnitEnum {
  @JsonValue(r'day')
  day(r'day'),
  @JsonValue(r'month')
  month(r'month');

  const ReportTagCountUnitEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
