// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'toss_session_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$TossSessionRequestCWProxy {
  TossSessionRequest code(String code);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `TossSessionRequest(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// TossSessionRequest(...).copyWith(id: 12, name: "My name")
  /// ```
  TossSessionRequest call({String code});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfTossSessionRequest.copyWith(...)` or call `instanceOfTossSessionRequest.copyWith.fieldName(value)` for a single field.
class _$TossSessionRequestCWProxyImpl implements _$TossSessionRequestCWProxy {
  const _$TossSessionRequestCWProxyImpl(this._value);

  final TossSessionRequest _value;

  @override
  TossSessionRequest code(String code) => call(code: code);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `TossSessionRequest(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// TossSessionRequest(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  TossSessionRequest call({Object? code = const $CopyWithPlaceholder()}) {
    return TossSessionRequest(
      code: code == const $CopyWithPlaceholder() || code == null
          ? _value.code
          // ignore: cast_nullable_to_non_nullable
          : code as String,
    );
  }
}

extension $TossSessionRequestCopyWith on TossSessionRequest {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfTossSessionRequest.copyWith(...)` or `instanceOfTossSessionRequest.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$TossSessionRequestCWProxy get copyWith =>
      _$TossSessionRequestCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

TossSessionRequest _$TossSessionRequestFromJson(Map<String, dynamic> json) =>
    $checkedCreate('TossSessionRequest', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['code']);
      final val = TossSessionRequest(
        code: $checkedConvert('code', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$TossSessionRequestToJson(TossSessionRequest instance) =>
    <String, dynamic>{'code': instance.code};
