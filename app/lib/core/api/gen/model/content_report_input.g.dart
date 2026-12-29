// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'content_report_input.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ContentReportInputCWProxy {
  ContentReportInput ticketId(String ticketId);

  ContentReportInput name(String name);

  ContentReportInput birth(Birth birth);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ContentReportInput(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ContentReportInput(...).copyWith(id: 12, name: "My name")
  /// ```
  ContentReportInput call({String ticketId, String name, Birth birth});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfContentReportInput.copyWith(...)` or call `instanceOfContentReportInput.copyWith.fieldName(value)` for a single field.
class _$ContentReportInputCWProxyImpl implements _$ContentReportInputCWProxy {
  const _$ContentReportInputCWProxyImpl(this._value);

  final ContentReportInput _value;

  @override
  ContentReportInput ticketId(String ticketId) => call(ticketId: ticketId);

  @override
  ContentReportInput name(String name) => call(name: name);

  @override
  ContentReportInput birth(Birth birth) => call(birth: birth);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ContentReportInput(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ContentReportInput(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ContentReportInput call({
    Object? ticketId = const $CopyWithPlaceholder(),
    Object? name = const $CopyWithPlaceholder(),
    Object? birth = const $CopyWithPlaceholder(),
  }) {
    return ContentReportInput(
      ticketId: ticketId == const $CopyWithPlaceholder() || ticketId == null
          ? _value.ticketId
          // ignore: cast_nullable_to_non_nullable
          : ticketId as String,
      name: name == const $CopyWithPlaceholder() || name == null
          ? _value.name
          // ignore: cast_nullable_to_non_nullable
          : name as String,
      birth: birth == const $CopyWithPlaceholder() || birth == null
          ? _value.birth
          // ignore: cast_nullable_to_non_nullable
          : birth as Birth,
    );
  }
}

extension $ContentReportInputCopyWith on ContentReportInput {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfContentReportInput.copyWith(...)` or `instanceOfContentReportInput.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ContentReportInputCWProxy get copyWith =>
      _$ContentReportInputCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ContentReportInput _$ContentReportInputFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ContentReportInput', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['ticketId', 'name', 'birth']);
      final val = ContentReportInput(
        ticketId: $checkedConvert('ticketId', (v) => v as String),
        name: $checkedConvert('name', (v) => v as String),
        birth: $checkedConvert(
          'birth',
          (v) => Birth.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ContentReportInputToJson(ContentReportInput instance) =>
    <String, dynamic>{
      'ticketId': instance.ticketId,
      'name': instance.name,
      'birth': instance.birth.toJson(),
    };
