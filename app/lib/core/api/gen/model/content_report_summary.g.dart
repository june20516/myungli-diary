// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'content_report_summary.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ContentReportSummaryCWProxy {
  ContentReportSummary number(String number);

  ContentReportSummary contentId(String contentId);

  ContentReportSummary status(ContentReportStatus status);

  ContentReportSummary name(String name);

  ContentReportSummary birth(Birth birth);

  ContentReportSummary solarBirthDate(String? solarBirthDate);

  ContentReportSummary createdAt(DateTime createdAt);

  ContentReportSummary expiresAt(DateTime expiresAt);

  ContentReportSummary dayLevels(String? dayLevels);

  ContentReportSummary title(String? title);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ContentReportSummary(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ContentReportSummary(...).copyWith(id: 12, name: "My name")
  /// ```
  ContentReportSummary call({
    String number,
    String contentId,
    ContentReportStatus status,
    String name,
    Birth birth,
    String? solarBirthDate,
    DateTime createdAt,
    DateTime expiresAt,
    String? dayLevels,
    String? title,
  });
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfContentReportSummary.copyWith(...)` or call `instanceOfContentReportSummary.copyWith.fieldName(value)` for a single field.
class _$ContentReportSummaryCWProxyImpl
    implements _$ContentReportSummaryCWProxy {
  const _$ContentReportSummaryCWProxyImpl(this._value);

  final ContentReportSummary _value;

  @override
  ContentReportSummary number(String number) => call(number: number);

  @override
  ContentReportSummary contentId(String contentId) =>
      call(contentId: contentId);

  @override
  ContentReportSummary status(ContentReportStatus status) =>
      call(status: status);

  @override
  ContentReportSummary name(String name) => call(name: name);

  @override
  ContentReportSummary birth(Birth birth) => call(birth: birth);

  @override
  ContentReportSummary solarBirthDate(String? solarBirthDate) =>
      call(solarBirthDate: solarBirthDate);

  @override
  ContentReportSummary createdAt(DateTime createdAt) =>
      call(createdAt: createdAt);

  @override
  ContentReportSummary expiresAt(DateTime expiresAt) =>
      call(expiresAt: expiresAt);

  @override
  ContentReportSummary dayLevels(String? dayLevels) =>
      call(dayLevels: dayLevels);

  @override
  ContentReportSummary title(String? title) => call(title: title);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ContentReportSummary(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ContentReportSummary(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ContentReportSummary call({
    Object? number = const $CopyWithPlaceholder(),
    Object? contentId = const $CopyWithPlaceholder(),
    Object? status = const $CopyWithPlaceholder(),
    Object? name = const $CopyWithPlaceholder(),
    Object? birth = const $CopyWithPlaceholder(),
    Object? solarBirthDate = const $CopyWithPlaceholder(),
    Object? createdAt = const $CopyWithPlaceholder(),
    Object? expiresAt = const $CopyWithPlaceholder(),
    Object? dayLevels = const $CopyWithPlaceholder(),
    Object? title = const $CopyWithPlaceholder(),
  }) {
    return ContentReportSummary(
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
      dayLevels: dayLevels == const $CopyWithPlaceholder()
          ? _value.dayLevels
          // ignore: cast_nullable_to_non_nullable
          : dayLevels as String?,
      title: title == const $CopyWithPlaceholder()
          ? _value.title
          // ignore: cast_nullable_to_non_nullable
          : title as String?,
    );
  }
}

extension $ContentReportSummaryCopyWith on ContentReportSummary {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfContentReportSummary.copyWith(...)` or `instanceOfContentReportSummary.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ContentReportSummaryCWProxy get copyWith =>
      _$ContentReportSummaryCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ContentReportSummary _$ContentReportSummaryFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ContentReportSummary', json, ($checkedConvert) {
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
  final val = ContentReportSummary(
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
    dayLevels: $checkedConvert('dayLevels', (v) => v as String?),
    title: $checkedConvert('title', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$ContentReportSummaryToJson(
  ContentReportSummary instance,
) => <String, dynamic>{
  'number': instance.number,
  'contentId': instance.contentId,
  'status': _$ContentReportStatusEnumMap[instance.status]!,
  'name': instance.name,
  'birth': instance.birth.toJson(),
  'solarBirthDate': ?instance.solarBirthDate,
  'createdAt': instance.createdAt.toIso8601String(),
  'expiresAt': instance.expiresAt.toIso8601String(),
  'dayLevels': ?instance.dayLevels,
  'title': ?instance.title,
};

const _$ContentReportStatusEnumMap = {
  ContentReportStatus.making: 'making',
  ContentReportStatus.ready: 'ready',
  ContentReportStatus.failed: 'failed',
  ContentReportStatus.refunded: 'refunded',
  ContentReportStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};
