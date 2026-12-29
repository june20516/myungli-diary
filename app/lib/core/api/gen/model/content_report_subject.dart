//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/birth.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'content_report_subject.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ContentReportSubject {
  /// Returns a new [ContentReportSubject] instance.
  ContentReportSubject({required this.name, required this.birth});

  /// 부를 이름
  @JsonKey(name: r'name', required: true, includeIfNull: false)
  final String name;

  @JsonKey(name: r'birth', required: true, includeIfNull: false)
  final Birth birth;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ContentReportSubject &&
          other.name == name &&
          other.birth == birth;

  @override
  int get hashCode => name.hashCode + birth.hashCode;

  factory ContentReportSubject.fromJson(Map<String, dynamic> json) =>
      _$ContentReportSubjectFromJson(json);

  Map<String, dynamic> toJson() => _$ContentReportSubjectToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
