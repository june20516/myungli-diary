// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'content_ticket.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ContentTicketCWProxy {
  ContentTicket id(String id);

  ContentTicket contentId(String contentId);

  ContentTicket createdAt(DateTime createdAt);

  ContentTicket reportNumber(String? reportNumber);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ContentTicket(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ContentTicket(...).copyWith(id: 12, name: "My name")
  /// ```
  ContentTicket call({
    String id,
    String contentId,
    DateTime createdAt,
    String? reportNumber,
  });
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfContentTicket.copyWith(...)` or call `instanceOfContentTicket.copyWith.fieldName(value)` for a single field.
class _$ContentTicketCWProxyImpl implements _$ContentTicketCWProxy {
  const _$ContentTicketCWProxyImpl(this._value);

  final ContentTicket _value;

  @override
  ContentTicket id(String id) => call(id: id);

  @override
  ContentTicket contentId(String contentId) => call(contentId: contentId);

  @override
  ContentTicket createdAt(DateTime createdAt) => call(createdAt: createdAt);

  @override
  ContentTicket reportNumber(String? reportNumber) =>
      call(reportNumber: reportNumber);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ContentTicket(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ContentTicket(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ContentTicket call({
    Object? id = const $CopyWithPlaceholder(),
    Object? contentId = const $CopyWithPlaceholder(),
    Object? createdAt = const $CopyWithPlaceholder(),
    Object? reportNumber = const $CopyWithPlaceholder(),
  }) {
    return ContentTicket(
      id: id == const $CopyWithPlaceholder() || id == null
          ? _value.id
          // ignore: cast_nullable_to_non_nullable
          : id as String,
      contentId: contentId == const $CopyWithPlaceholder() || contentId == null
          ? _value.contentId
          // ignore: cast_nullable_to_non_nullable
          : contentId as String,
      createdAt: createdAt == const $CopyWithPlaceholder() || createdAt == null
          ? _value.createdAt
          // ignore: cast_nullable_to_non_nullable
          : createdAt as DateTime,
      reportNumber: reportNumber == const $CopyWithPlaceholder()
          ? _value.reportNumber
          // ignore: cast_nullable_to_non_nullable
          : reportNumber as String?,
    );
  }
}

extension $ContentTicketCopyWith on ContentTicket {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfContentTicket.copyWith(...)` or `instanceOfContentTicket.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ContentTicketCWProxy get copyWith => _$ContentTicketCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ContentTicket _$ContentTicketFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ContentTicket', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['id', 'contentId', 'createdAt']);
      final val = ContentTicket(
        id: $checkedConvert('id', (v) => v as String),
        contentId: $checkedConvert('contentId', (v) => v as String),
        createdAt: $checkedConvert(
          'createdAt',
          (v) => DateTime.parse(v as String),
        ),
        reportNumber: $checkedConvert('reportNumber', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$ContentTicketToJson(ContentTicket instance) =>
    <String, dynamic>{
      'id': instance.id,
      'contentId': instance.contentId,
      'createdAt': instance.createdAt.toIso8601String(),
      'reportNumber': ?instance.reportNumber,
    };
