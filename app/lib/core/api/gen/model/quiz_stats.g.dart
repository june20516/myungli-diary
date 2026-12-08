// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'quiz_stats.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$QuizStatsCWProxy {
  QuizStats total(int total);

  QuizStats displayThreshold(int displayThreshold);

  QuizStats results(List<QuizResultCount> results);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `QuizStats(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// QuizStats(...).copyWith(id: 12, name: "My name")
  /// ```
  QuizStats call({
    int total,
    int displayThreshold,
    List<QuizResultCount> results,
  });
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfQuizStats.copyWith(...)` or call `instanceOfQuizStats.copyWith.fieldName(value)` for a single field.
class _$QuizStatsCWProxyImpl implements _$QuizStatsCWProxy {
  const _$QuizStatsCWProxyImpl(this._value);

  final QuizStats _value;

  @override
  QuizStats total(int total) => call(total: total);

  @override
  QuizStats displayThreshold(int displayThreshold) =>
      call(displayThreshold: displayThreshold);

  @override
  QuizStats results(List<QuizResultCount> results) => call(results: results);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `QuizStats(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// QuizStats(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  QuizStats call({
    Object? total = const $CopyWithPlaceholder(),
    Object? displayThreshold = const $CopyWithPlaceholder(),
    Object? results = const $CopyWithPlaceholder(),
  }) {
    return QuizStats(
      total: total == const $CopyWithPlaceholder() || total == null
          ? _value.total
          // ignore: cast_nullable_to_non_nullable
          : total as int,
      displayThreshold:
          displayThreshold == const $CopyWithPlaceholder() ||
              displayThreshold == null
          ? _value.displayThreshold
          // ignore: cast_nullable_to_non_nullable
          : displayThreshold as int,
      results: results == const $CopyWithPlaceholder() || results == null
          ? _value.results
          // ignore: cast_nullable_to_non_nullable
          : results as List<QuizResultCount>,
    );
  }
}

extension $QuizStatsCopyWith on QuizStats {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfQuizStats.copyWith(...)` or `instanceOfQuizStats.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$QuizStatsCWProxy get copyWith => _$QuizStatsCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

QuizStats _$QuizStatsFromJson(Map<String, dynamic> json) =>
    $checkedCreate('QuizStats', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const ['total', 'displayThreshold', 'results'],
      );
      final val = QuizStats(
        total: $checkedConvert('total', (v) => (v as num).toInt()),
        displayThreshold: $checkedConvert(
          'displayThreshold',
          (v) => (v as num).toInt(),
        ),
        results: $checkedConvert(
          'results',
          (v) => (v as List<dynamic>)
              .map((e) => QuizResultCount.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$QuizStatsToJson(QuizStats instance) => <String, dynamic>{
  'total': instance.total,
  'displayThreshold': instance.displayThreshold,
  'results': instance.results.map((e) => e.toJson()).toList(),
};
