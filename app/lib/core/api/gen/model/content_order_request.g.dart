// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'content_order_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ContentOrderRequestCWProxy {
  ContentOrderRequest orderId(String orderId);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ContentOrderRequest(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ContentOrderRequest(...).copyWith(id: 12, name: "My name")
  /// ```
  ContentOrderRequest call({String orderId});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfContentOrderRequest.copyWith(...)` or call `instanceOfContentOrderRequest.copyWith.fieldName(value)` for a single field.
class _$ContentOrderRequestCWProxyImpl implements _$ContentOrderRequestCWProxy {
  const _$ContentOrderRequestCWProxyImpl(this._value);

  final ContentOrderRequest _value;

  @override
  ContentOrderRequest orderId(String orderId) => call(orderId: orderId);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ContentOrderRequest(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ContentOrderRequest(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ContentOrderRequest call({Object? orderId = const $CopyWithPlaceholder()}) {
    return ContentOrderRequest(
      orderId: orderId == const $CopyWithPlaceholder() || orderId == null
          ? _value.orderId
          // ignore: cast_nullable_to_non_nullable
          : orderId as String,
    );
  }
}

extension $ContentOrderRequestCopyWith on ContentOrderRequest {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfContentOrderRequest.copyWith(...)` or `instanceOfContentOrderRequest.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ContentOrderRequestCWProxy get copyWith =>
      _$ContentOrderRequestCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ContentOrderRequest _$ContentOrderRequestFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ContentOrderRequest', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['orderId']);
      final val = ContentOrderRequest(
        orderId: $checkedConvert('orderId', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$ContentOrderRequestToJson(
  ContentOrderRequest instance,
) => <String, dynamic>{'orderId': instance.orderId};
