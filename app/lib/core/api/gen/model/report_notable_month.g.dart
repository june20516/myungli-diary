// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_notable_month.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportNotableMonthCWProxy {
  ReportNotableMonth kind(ReportNotableMonthKindEnum kind);

  ReportNotableMonth start(String start);

  ReportNotableMonth end(String end);

  ReportNotableMonth text(RenderedText? text);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportNotableMonth(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportNotableMonth(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportNotableMonth call({
    ReportNotableMonthKindEnum kind,
    String start,
    String end,
    RenderedText? text,
  });
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportNotableMonth.copyWith(...)` or call `instanceOfReportNotableMonth.copyWith.fieldName(value)` for a single field.
class _$ReportNotableMonthCWProxyImpl implements _$ReportNotableMonthCWProxy {
  const _$ReportNotableMonthCWProxyImpl(this._value);

  final ReportNotableMonth _value;

  @override
  ReportNotableMonth kind(ReportNotableMonthKindEnum kind) => call(kind: kind);

  @override
  ReportNotableMonth start(String start) => call(start: start);

  @override
  ReportNotableMonth end(String end) => call(end: end);

  @override
  ReportNotableMonth text(RenderedText? text) => call(text: text);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportNotableMonth(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportNotableMonth(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportNotableMonth call({
    Object? kind = const $CopyWithPlaceholder(),
    Object? start = const $CopyWithPlaceholder(),
    Object? end = const $CopyWithPlaceholder(),
    Object? text = const $CopyWithPlaceholder(),
  }) {
    return ReportNotableMonth(
      kind: kind == const $CopyWithPlaceholder() || kind == null
          ? _value.kind
          // ignore: cast_nullable_to_non_nullable
          : kind as ReportNotableMonthKindEnum,
      start: start == const $CopyWithPlaceholder() || start == null
          ? _value.start
          // ignore: cast_nullable_to_non_nullable
          : start as String,
      end: end == const $CopyWithPlaceholder() || end == null
          ? _value.end
          // ignore: cast_nullable_to_non_nullable
          : end as String,
      text: text == const $CopyWithPlaceholder()
          ? _value.text
          // ignore: cast_nullable_to_non_nullable
          : text as RenderedText?,
    );
  }
}

extension $ReportNotableMonthCopyWith on ReportNotableMonth {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportNotableMonth.copyWith(...)` or `instanceOfReportNotableMonth.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportNotableMonthCWProxy get copyWith =>
      _$ReportNotableMonthCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportNotableMonth _$ReportNotableMonthFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportNotableMonth', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['kind', 'start', 'end']);
      final val = ReportNotableMonth(
        kind: $checkedConvert(
          'kind',
          (v) => $enumDecode(_$ReportNotableMonthKindEnumEnumMap, v),
        ),
        start: $checkedConvert('start', (v) => v as String),
        end: $checkedConvert('end', (v) => v as String),
        text: $checkedConvert(
          'text',
          (v) => v == null
              ? null
              : RenderedText.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ReportNotableMonthToJson(ReportNotableMonth instance) =>
    <String, dynamic>{
      'kind': _$ReportNotableMonthKindEnumEnumMap[instance.kind]!,
      'start': instance.start,
      'end': instance.end,
      'text': ?instance.text?.toJson(),
    };

const _$ReportNotableMonthKindEnumEnumMap = {
  ReportNotableMonthKindEnum.good: 'good',
  ReportNotableMonthKindEnum.busy: 'busy',
  ReportNotableMonthKindEnum.caution: 'caution',
};
