// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'content_report_check.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ContentReportCheckCWProxy {
  ContentReportCheck solarBirthDate(String solarBirthDate);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ContentReportCheck(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ContentReportCheck(...).copyWith(id: 12, name: "My name")
  /// ```
  ContentReportCheck call({String solarBirthDate});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfContentReportCheck.copyWith(...)` or call `instanceOfContentReportCheck.copyWith.fieldName(value)` for a single field.
class _$ContentReportCheckCWProxyImpl implements _$ContentReportCheckCWProxy {
  const _$ContentReportCheckCWProxyImpl(this._value);

  final ContentReportCheck _value;

  @override
  ContentReportCheck solarBirthDate(String solarBirthDate) =>
      call(solarBirthDate: solarBirthDate);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ContentReportCheck(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ContentReportCheck(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ContentReportCheck call({
    Object? solarBirthDate = const $CopyWithPlaceholder(),
  }) {
    return ContentReportCheck(
      solarBirthDate:
          solarBirthDate == const $CopyWithPlaceholder() ||
              solarBirthDate == null
          ? _value.solarBirthDate
          // ignore: cast_nullable_to_non_nullable
          : solarBirthDate as String,
    );
  }
}

extension $ContentReportCheckCopyWith on ContentReportCheck {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfContentReportCheck.copyWith(...)` or `instanceOfContentReportCheck.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ContentReportCheckCWProxy get copyWith =>
      _$ContentReportCheckCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ContentReportCheck _$ContentReportCheckFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ContentReportCheck', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['solarBirthDate']);
      final val = ContentReportCheck(
        solarBirthDate: $checkedConvert('solarBirthDate', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$ContentReportCheckToJson(ContentReportCheck instance) =>
    <String, dynamic>{'solarBirthDate': instance.solarBirthDate};
