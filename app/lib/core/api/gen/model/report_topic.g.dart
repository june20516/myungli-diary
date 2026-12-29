// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_topic.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportTopicCWProxy {
  ReportTopic topic(ReportTopicKind topic);

  ReportTopic paragraphs(List<RenderedText> paragraphs);

  ReportTopic notableMonths(List<ReportNotableMonth> notableMonths);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportTopic(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportTopic(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportTopic call({
    ReportTopicKind topic,
    List<RenderedText> paragraphs,
    List<ReportNotableMonth> notableMonths,
  });
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportTopic.copyWith(...)` or call `instanceOfReportTopic.copyWith.fieldName(value)` for a single field.
class _$ReportTopicCWProxyImpl implements _$ReportTopicCWProxy {
  const _$ReportTopicCWProxyImpl(this._value);

  final ReportTopic _value;

  @override
  ReportTopic topic(ReportTopicKind topic) => call(topic: topic);

  @override
  ReportTopic paragraphs(List<RenderedText> paragraphs) =>
      call(paragraphs: paragraphs);

  @override
  ReportTopic notableMonths(List<ReportNotableMonth> notableMonths) =>
      call(notableMonths: notableMonths);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportTopic(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportTopic(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportTopic call({
    Object? topic = const $CopyWithPlaceholder(),
    Object? paragraphs = const $CopyWithPlaceholder(),
    Object? notableMonths = const $CopyWithPlaceholder(),
  }) {
    return ReportTopic(
      topic: topic == const $CopyWithPlaceholder() || topic == null
          ? _value.topic
          // ignore: cast_nullable_to_non_nullable
          : topic as ReportTopicKind,
      paragraphs:
          paragraphs == const $CopyWithPlaceholder() || paragraphs == null
          ? _value.paragraphs
          // ignore: cast_nullable_to_non_nullable
          : paragraphs as List<RenderedText>,
      notableMonths:
          notableMonths == const $CopyWithPlaceholder() || notableMonths == null
          ? _value.notableMonths
          // ignore: cast_nullable_to_non_nullable
          : notableMonths as List<ReportNotableMonth>,
    );
  }
}

extension $ReportTopicCopyWith on ReportTopic {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportTopic.copyWith(...)` or `instanceOfReportTopic.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportTopicCWProxy get copyWith => _$ReportTopicCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportTopic _$ReportTopicFromJson(Map<String, dynamic> json) => $checkedCreate(
  'ReportTopic',
  json,
  ($checkedConvert) {
    $checkKeys(
      json,
      requiredKeys: const ['topic', 'paragraphs', 'notableMonths'],
    );
    final val = ReportTopic(
      topic: $checkedConvert(
        'topic',
        (v) => $enumDecode(
          _$ReportTopicKindEnumMap,
          v,
          unknownValue: ReportTopicKind.unknownDefaultOpenApi,
        ),
      ),
      paragraphs: $checkedConvert(
        'paragraphs',
        (v) => (v as List<dynamic>)
            .map((e) => RenderedText.fromJson(e as Map<String, dynamic>))
            .toList(),
      ),
      notableMonths: $checkedConvert(
        'notableMonths',
        (v) => (v as List<dynamic>)
            .map((e) => ReportNotableMonth.fromJson(e as Map<String, dynamic>))
            .toList(),
      ),
    );
    return val;
  },
);

Map<String, dynamic> _$ReportTopicToJson(ReportTopic instance) =>
    <String, dynamic>{
      'topic': _$ReportTopicKindEnumMap[instance.topic]!,
      'paragraphs': instance.paragraphs.map((e) => e.toJson()).toList(),
      'notableMonths': instance.notableMonths.map((e) => e.toJson()).toList(),
    };

const _$ReportTopicKindEnumMap = {
  ReportTopicKind.work: 'work',
  ReportTopicKind.money: 'money',
  ReportTopicKind.people: 'people',
  ReportTopicKind.rest: 'rest',
  ReportTopicKind.unknownDefaultOpenApi: 'unknown_default_open_api',
};
