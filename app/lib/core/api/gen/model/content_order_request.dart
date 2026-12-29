//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'content_order_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ContentOrderRequest {
  /// Returns a new [ContentOrderRequest] instance.
  ContentOrderRequest({required this.orderId});

  /// 토스 주문 id
  @JsonKey(name: r'orderId', required: true, includeIfNull: false)
  final String orderId;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ContentOrderRequest && other.orderId == orderId;

  @override
  int get hashCode => orderId.hashCode;

  factory ContentOrderRequest.fromJson(Map<String, dynamic> json) =>
      _$ContentOrderRequestFromJson(json);

  Map<String, dynamic> toJson() => _$ContentOrderRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
