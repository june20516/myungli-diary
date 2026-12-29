// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'content_ticket_list.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ContentTicketListCWProxy {
  ContentTicketList items(List<ContentTicket> items);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ContentTicketList(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ContentTicketList(...).copyWith(id: 12, name: "My name")
  /// ```
  ContentTicketList call({List<ContentTicket> items});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfContentTicketList.copyWith(...)` or call `instanceOfContentTicketList.copyWith.fieldName(value)` for a single field.
class _$ContentTicketListCWProxyImpl implements _$ContentTicketListCWProxy {
  const _$ContentTicketListCWProxyImpl(this._value);

  final ContentTicketList _value;

  @override
  ContentTicketList items(List<ContentTicket> items) => call(items: items);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ContentTicketList(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ContentTicketList(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ContentTicketList call({Object? items = const $CopyWithPlaceholder()}) {
    return ContentTicketList(
      items: items == const $CopyWithPlaceholder() || items == null
          ? _value.items
          // ignore: cast_nullable_to_non_nullable
          : items as List<ContentTicket>,
    );
  }
}

extension $ContentTicketListCopyWith on ContentTicketList {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfContentTicketList.copyWith(...)` or `instanceOfContentTicketList.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ContentTicketListCWProxy get copyWith =>
      _$ContentTicketListCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ContentTicketList _$ContentTicketListFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ContentTicketList', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['items']);
      final val = ContentTicketList(
        items: $checkedConvert(
          'items',
          (v) => (v as List<dynamic>)
              .map((e) => ContentTicket.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ContentTicketListToJson(ContentTicketList instance) =>
    <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
