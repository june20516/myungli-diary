// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'quiz_result_count.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$QuizResultCountCWProxy {
  QuizResultCount id(String id);

  QuizResultCount count(int count);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `QuizResultCount(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// QuizResultCount(...).copyWith(id: 12, name: "My name")
  /// ```
  QuizResultCount call({String id, int count});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfQuizResultCount.copyWith(...)` or call `instanceOfQuizResultCount.copyWith.fieldName(value)` for a single field.
class _$QuizResultCountCWProxyImpl implements _$QuizResultCountCWProxy {
  const _$QuizResultCountCWProxyImpl(this._value);

  final QuizResultCount _value;

  @override
  QuizResultCount id(String id) => call(id: id);

  @override
  QuizResultCount count(int count) => call(count: count);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `QuizResultCount(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// QuizResultCount(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  QuizResultCount call({
    Object? id = const $CopyWithPlaceholder(),
    Object? count = const $CopyWithPlaceholder(),
  }) {
    return QuizResultCount(
      id: id == const $CopyWithPlaceholder() || id == null
          ? _value.id
          // ignore: cast_nullable_to_non_nullable
          : id as String,
      count: count == const $CopyWithPlaceholder() || count == null
          ? _value.count
          // ignore: cast_nullable_to_non_nullable
          : count as int,
    );
  }
}

extension $QuizResultCountCopyWith on QuizResultCount {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfQuizResultCount.copyWith(...)` or `instanceOfQuizResultCount.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$QuizResultCountCWProxy get copyWith => _$QuizResultCountCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

QuizResultCount _$QuizResultCountFromJson(Map<String, dynamic> json) =>
    $checkedCreate('QuizResultCount', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['id', 'count']);
      final val = QuizResultCount(
        id: $checkedConvert('id', (v) => v as String),
        count: $checkedConvert('count', (v) => (v as num).toInt()),
      );
      return val;
    });

Map<String, dynamic> _$QuizResultCountToJson(QuizResultCount instance) =>
    <String, dynamic>{'id': instance.id, 'count': instance.count};
