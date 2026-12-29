// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'content_report_subject.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ContentReportSubjectCWProxy {
  ContentReportSubject name(String name);

  ContentReportSubject birth(Birth birth);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ContentReportSubject(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ContentReportSubject(...).copyWith(id: 12, name: "My name")
  /// ```
  ContentReportSubject call({String name, Birth birth});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfContentReportSubject.copyWith(...)` or call `instanceOfContentReportSubject.copyWith.fieldName(value)` for a single field.
class _$ContentReportSubjectCWProxyImpl
    implements _$ContentReportSubjectCWProxy {
  const _$ContentReportSubjectCWProxyImpl(this._value);

  final ContentReportSubject _value;

  @override
  ContentReportSubject name(String name) => call(name: name);

  @override
  ContentReportSubject birth(Birth birth) => call(birth: birth);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ContentReportSubject(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ContentReportSubject(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ContentReportSubject call({
    Object? name = const $CopyWithPlaceholder(),
    Object? birth = const $CopyWithPlaceholder(),
  }) {
    return ContentReportSubject(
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

extension $ContentReportSubjectCopyWith on ContentReportSubject {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfContentReportSubject.copyWith(...)` or `instanceOfContentReportSubject.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ContentReportSubjectCWProxy get copyWith =>
      _$ContentReportSubjectCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ContentReportSubject _$ContentReportSubjectFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ContentReportSubject', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['name', 'birth']);
  final val = ContentReportSubject(
    name: $checkedConvert('name', (v) => v as String),
    birth: $checkedConvert(
      'birth',
      (v) => Birth.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$ContentReportSubjectToJson(
  ContentReportSubject instance,
) => <String, dynamic>{'name': instance.name, 'birth': instance.birth.toJson()};
