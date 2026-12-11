// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'recommended_version.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$RecommendedVersionCWProxy {
  RecommendedVersion ios(String ios);

  RecommendedVersion android(String android);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `RecommendedVersion(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// RecommendedVersion(...).copyWith(id: 12, name: "My name")
  /// ```
  RecommendedVersion call({String ios, String android});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfRecommendedVersion.copyWith(...)` or call `instanceOfRecommendedVersion.copyWith.fieldName(value)` for a single field.
class _$RecommendedVersionCWProxyImpl implements _$RecommendedVersionCWProxy {
  const _$RecommendedVersionCWProxyImpl(this._value);

  final RecommendedVersion _value;

  @override
  RecommendedVersion ios(String ios) => call(ios: ios);

  @override
  RecommendedVersion android(String android) => call(android: android);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `RecommendedVersion(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// RecommendedVersion(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  RecommendedVersion call({
    Object? ios = const $CopyWithPlaceholder(),
    Object? android = const $CopyWithPlaceholder(),
  }) {
    return RecommendedVersion(
      ios: ios == const $CopyWithPlaceholder() || ios == null
          ? _value.ios
          // ignore: cast_nullable_to_non_nullable
          : ios as String,
      android: android == const $CopyWithPlaceholder() || android == null
          ? _value.android
          // ignore: cast_nullable_to_non_nullable
          : android as String,
    );
  }
}

extension $RecommendedVersionCopyWith on RecommendedVersion {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfRecommendedVersion.copyWith(...)` or `instanceOfRecommendedVersion.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$RecommendedVersionCWProxy get copyWith =>
      _$RecommendedVersionCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RecommendedVersion _$RecommendedVersionFromJson(Map<String, dynamic> json) =>
    $checkedCreate('RecommendedVersion', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['ios', 'android']);
      final val = RecommendedVersion(
        ios: $checkedConvert('ios', (v) => v as String),
        android: $checkedConvert('android', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$RecommendedVersionToJson(RecommendedVersion instance) =>
    <String, dynamic>{'ios': instance.ios, 'android': instance.android};
