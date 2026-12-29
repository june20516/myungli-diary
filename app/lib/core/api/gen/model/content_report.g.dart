// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'content_report.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ContentReportCWProxy {
  ContentReport number(String number);

  ContentReport contentId(String contentId);

  ContentReport status(ContentReportStatus status);

  ContentReport name(String name);

  ContentReport birth(Birth birth);

  ContentReport solarBirthDate(String? solarBirthDate);

  ContentReport createdAt(DateTime createdAt);

  ContentReport expiresAt(DateTime expiresAt);

  ContentReport newYear(NewYearReport? newYear);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ContentReport(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ContentReport(...).copyWith(id: 12, name: "My name")
  /// ```
  ContentReport call({
    String number,
    String contentId,
    ContentReportStatus status,
    String name,
    Birth birth,
    String? solarBirthDate,
    DateTime createdAt,
    DateTime expiresAt,
    NewYearReport? newYear,
  });
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfContentReport.copyWith(...)` or call `instanceOfContentReport.copyWith.fieldName(value)` for a single field.
class _$ContentReportCWProxyImpl implements _$ContentReportCWProxy {
  const _$ContentReportCWProxyImpl(this._value);

  final ContentReport _value;

  @override
  ContentReport number(String number) => call(number: number);

  @override
  ContentReport contentId(String contentId) => call(contentId: contentId);

  @override
  ContentReport status(ContentReportStatus status) => call(status: status);

  @override
  ContentReport name(String name) => call(name: name);

  @override
  ContentReport birth(Birth birth) => call(birth: birth);

  @override
  ContentReport solarBirthDate(String? solarBirthDate) =>
      call(solarBirthDate: solarBirthDate);

  @override
  ContentReport createdAt(DateTime createdAt) => call(createdAt: createdAt);

  @override
  ContentReport expiresAt(DateTime expiresAt) => call(expiresAt: expiresAt);

  @override
  ContentReport newYear(NewYearReport? newYear) => call(newYear: newYear);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ContentReport(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ContentReport(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ContentReport call({
    Object? number = const $CopyWithPlaceholder(),
    Object? contentId = const $CopyWithPlaceholder(),
    Object? status = const $CopyWithPlaceholder(),
    Object? name = const $CopyWithPlaceholder(),
    Object? birth = const $CopyWithPlaceholder(),
    Object? solarBirthDate = const $CopyWithPlaceholder(),
    Object? createdAt = const $CopyWithPlaceholder(),
    Object? expiresAt = const $CopyWithPlaceholder(),
    Object? newYear = const $CopyWithPlaceholder(),
  }) {
    return ContentReport(
      number: number == const $CopyWithPlaceholder() || number == null
          ? _value.number
          // ignore: cast_nullable_to_non_nullable
          : number as String,
      contentId: contentId == const $CopyWithPlaceholder() || contentId == null
          ? _value.contentId
          // ignore: cast_nullable_to_non_nullable
          : contentId as String,
      status: status == const $CopyWithPlaceholder() || status == null
          ? _value.status
          // ignore: cast_nullable_to_non_nullable
          : status as ContentReportStatus,
      name: name == const $CopyWithPlaceholder() || name == null
          ? _value.name
          // ignore: cast_nullable_to_non_nullable
          : name as String,
      birth: birth == const $CopyWithPlaceholder() || birth == null
          ? _value.birth
          // ignore: cast_nullable_to_non_nullable
          : birth as Birth,
      solarBirthDate: solarBirthDate == const $CopyWithPlaceholder()
          ? _value.solarBirthDate
          // ignore: cast_nullable_to_non_nullable
          : solarBirthDate as String?,
      createdAt: createdAt == const $CopyWithPlaceholder() || createdAt == null
          ? _value.createdAt
          // ignore: cast_nullable_to_non_nullable
          : createdAt as DateTime,
      expiresAt: expiresAt == const $CopyWithPlaceholder() || expiresAt == null
          ? _value.expiresAt
          // ignore: cast_nullable_to_non_nullable
          : expiresAt as DateTime,
      newYear: newYear == const $CopyWithPlaceholder()
          ? _value.newYear
          // ignore: cast_nullable_to_non_nullable
          : newYear as NewYearReport?,
    );
  }
}

extension $ContentReportCopyWith on ContentReport {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfContentReport.copyWith(...)` or `instanceOfContentReport.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ContentReportCWProxy get copyWith => _$ContentReportCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ContentReport _$ContentReportFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ContentReport', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'number',
      'contentId',
      'status',
      'name',
      'birth',
      'createdAt',
      'expiresAt',
    ],
  );
  final val = ContentReport(
    number: $checkedConvert('number', (v) => v as String),
    contentId: $checkedConvert('contentId', (v) => v as String),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$ContentReportStatusEnumMap,
        v,
        unknownValue: ContentReportStatus.unknownDefaultOpenApi,
      ),
    ),
    name: $checkedConvert('name', (v) => v as String),
    birth: $checkedConvert(
      'birth',
      (v) => Birth.fromJson(v as Map<String, dynamic>),
    ),
    solarBirthDate: $checkedConvert('solarBirthDate', (v) => v as String?),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    expiresAt: $checkedConvert('expiresAt', (v) => DateTime.parse(v as String)),
    newYear: $checkedConvert(
      'newYear',
      (v) =>
          v == null ? null : NewYearReport.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$ContentReportToJson(ContentReport instance) =>
    <String, dynamic>{
      'number': instance.number,
      'contentId': instance.contentId,
      'status': _$ContentReportStatusEnumMap[instance.status]!,
      'name': instance.name,
      'birth': instance.birth.toJson(),
      'solarBirthDate': ?instance.solarBirthDate,
      'createdAt': instance.createdAt.toIso8601String(),
      'expiresAt': instance.expiresAt.toIso8601String(),
      'newYear': ?instance.newYear?.toJson(),
    };

const _$ContentReportStatusEnumMap = {
  ContentReportStatus.making: 'making',
  ContentReportStatus.ready: 'ready',
  ContentReportStatus.failed: 'failed',
  ContentReportStatus.refunded: 'refunded',
  ContentReportStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};
