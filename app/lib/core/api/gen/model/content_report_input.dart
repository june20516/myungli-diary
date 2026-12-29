//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/birth.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'content_report_input.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ContentReportInput {
  /// Returns a new [ContentReportInput] instance.
  ContentReportInput({
    required this.ticketId,

    required this.name,

    required this.birth,
  });

  @JsonKey(name: r'ticketId', required: true, includeIfNull: false)
  final String ticketId;

  /// 부를 이름. 10자까지이고, 세는 법과 쓸 수 있는 글자는 프로필의 `honorific`과 같습니다.
  @JsonKey(name: r'name', required: true, includeIfNull: false)
  final String name;

  @JsonKey(name: r'birth', required: true, includeIfNull: false)
  final Birth birth;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ContentReportInput &&
          other.ticketId == ticketId &&
          other.name == name &&
          other.birth == birth;

  @override
  int get hashCode => ticketId.hashCode + name.hashCode + birth.hashCode;

  factory ContentReportInput.fromJson(Map<String, dynamic> json) =>
      _$ContentReportInputFromJson(json);

  Map<String, dynamic> toJson() => _$ContentReportInputToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
