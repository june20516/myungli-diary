// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'quiz_participation_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$QuizParticipationRequestCWProxy {
  QuizParticipationRequest resultId(String resultId);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `QuizParticipationRequest(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// QuizParticipationRequest(...).copyWith(id: 12, name: "My name")
  /// ```
  QuizParticipationRequest call({String resultId});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfQuizParticipationRequest.copyWith(...)` or call `instanceOfQuizParticipationRequest.copyWith.fieldName(value)` for a single field.
class _$QuizParticipationRequestCWProxyImpl
    implements _$QuizParticipationRequestCWProxy {
  const _$QuizParticipationRequestCWProxyImpl(this._value);

  final QuizParticipationRequest _value;

  @override
  QuizParticipationRequest resultId(String resultId) =>
      call(resultId: resultId);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `QuizParticipationRequest(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// QuizParticipationRequest(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  QuizParticipationRequest call({
    Object? resultId = const $CopyWithPlaceholder(),
  }) {
    return QuizParticipationRequest(
      resultId: resultId == const $CopyWithPlaceholder() || resultId == null
          ? _value.resultId
          // ignore: cast_nullable_to_non_nullable
          : resultId as String,
    );
  }
}

extension $QuizParticipationRequestCopyWith on QuizParticipationRequest {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfQuizParticipationRequest.copyWith(...)` or `instanceOfQuizParticipationRequest.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$QuizParticipationRequestCWProxy get copyWith =>
      _$QuizParticipationRequestCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

QuizParticipationRequest _$QuizParticipationRequestFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('QuizParticipationRequest', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['resultId']);
  final val = QuizParticipationRequest(
    resultId: $checkedConvert('resultId', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$QuizParticipationRequestToJson(
  QuizParticipationRequest instance,
) => <String, dynamic>{'resultId': instance.resultId};
