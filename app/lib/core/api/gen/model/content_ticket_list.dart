//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/content_ticket.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'content_ticket_list.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ContentTicketList {
  /// Returns a new [ContentTicketList] instance.
  ContentTicketList({required this.items});

  @JsonKey(name: r'items', required: true, includeIfNull: false)
  final List<ContentTicket> items;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ContentTicketList && other.items == items;

  @override
  int get hashCode => items.hashCode;

  factory ContentTicketList.fromJson(Map<String, dynamic> json) =>
      _$ContentTicketListFromJson(json);

  Map<String, dynamic> toJson() => _$ContentTicketListToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
