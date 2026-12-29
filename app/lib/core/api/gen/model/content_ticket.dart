//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'content_ticket.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ContentTicket {
  /// Returns a new [ContentTicket] instance.
  ContentTicket({
    required this.id,

    required this.contentId,

    required this.createdAt,

    this.reportNumber,
  });

  @JsonKey(name: r'id', required: true, includeIfNull: false)
  final String id;

  /// 콘텐츠 id(예 `new-year-2027`)
  @JsonKey(name: r'contentId', required: true, includeIfNull: false)
  final String contentId;

  @JsonKey(name: r'createdAt', required: true, includeIfNull: false)
  final DateTime createdAt;

  @JsonKey(name: r'reportNumber', required: false, includeIfNull: false)
  final String? reportNumber;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ContentTicket &&
          other.id == id &&
          other.contentId == contentId &&
          other.createdAt == createdAt &&
          other.reportNumber == reportNumber;

  @override
  int get hashCode =>
      id.hashCode +
      contentId.hashCode +
      createdAt.hashCode +
      reportNumber.hashCode;

  factory ContentTicket.fromJson(Map<String, dynamic> json) =>
      _$ContentTicketFromJson(json);

  Map<String, dynamic> toJson() => _$ContentTicketToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
