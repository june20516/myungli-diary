// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'buyer_session.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$BuyerSessionCWProxy {
  BuyerSession accessToken(String accessToken);

  BuyerSession expiresAt(DateTime expiresAt);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `BuyerSession(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// BuyerSession(...).copyWith(id: 12, name: "My name")
  /// ```
  BuyerSession call({String accessToken, DateTime expiresAt});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfBuyerSession.copyWith(...)` or call `instanceOfBuyerSession.copyWith.fieldName(value)` for a single field.
class _$BuyerSessionCWProxyImpl implements _$BuyerSessionCWProxy {
  const _$BuyerSessionCWProxyImpl(this._value);

  final BuyerSession _value;

  @override
  BuyerSession accessToken(String accessToken) =>
      call(accessToken: accessToken);

  @override
  BuyerSession expiresAt(DateTime expiresAt) => call(expiresAt: expiresAt);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `BuyerSession(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// BuyerSession(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  BuyerSession call({
    Object? accessToken = const $CopyWithPlaceholder(),
    Object? expiresAt = const $CopyWithPlaceholder(),
  }) {
    return BuyerSession(
      accessToken:
          accessToken == const $CopyWithPlaceholder() || accessToken == null
          ? _value.accessToken
          // ignore: cast_nullable_to_non_nullable
          : accessToken as String,
      expiresAt: expiresAt == const $CopyWithPlaceholder() || expiresAt == null
          ? _value.expiresAt
          // ignore: cast_nullable_to_non_nullable
          : expiresAt as DateTime,
    );
  }
}

extension $BuyerSessionCopyWith on BuyerSession {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfBuyerSession.copyWith(...)` or `instanceOfBuyerSession.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$BuyerSessionCWProxy get copyWith => _$BuyerSessionCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

BuyerSession _$BuyerSessionFromJson(Map<String, dynamic> json) =>
    $checkedCreate('BuyerSession', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['accessToken', 'expiresAt']);
      final val = BuyerSession(
        accessToken: $checkedConvert('accessToken', (v) => v as String),
        expiresAt: $checkedConvert(
          'expiresAt',
          (v) => DateTime.parse(v as String),
        ),
      );
      return val;
    });

Map<String, dynamic> _$BuyerSessionToJson(BuyerSession instance) =>
    <String, dynamic>{
      'accessToken': instance.accessToken,
      'expiresAt': instance.expiresAt.toIso8601String(),
    };
