// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_text.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportTextCWProxy {
  ReportText segments(List<Segment> segments);

  ReportText leadCount(int? leadCount);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportText(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportText(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportText call({List<Segment> segments, int? leadCount});
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportText.copyWith(...)` or call `instanceOfReportText.copyWith.fieldName(value)` for a single field.
class _$ReportTextCWProxyImpl implements _$ReportTextCWProxy {
  const _$ReportTextCWProxyImpl(this._value);

  final ReportText _value;

  @override
  ReportText segments(List<Segment> segments) => call(segments: segments);

  @override
  ReportText leadCount(int? leadCount) => call(leadCount: leadCount);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportText(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportText(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportText call({
    Object? segments = const $CopyWithPlaceholder(),
    Object? leadCount = const $CopyWithPlaceholder(),
  }) {
    return ReportText(
      segments: segments == const $CopyWithPlaceholder() || segments == null
          ? _value.segments
          // ignore: cast_nullable_to_non_nullable
          : segments as List<Segment>,
      leadCount: leadCount == const $CopyWithPlaceholder()
          ? _value.leadCount
          // ignore: cast_nullable_to_non_nullable
          : leadCount as int?,
    );
  }
}

extension $ReportTextCopyWith on ReportText {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportText.copyWith(...)` or `instanceOfReportText.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportTextCWProxy get copyWith => _$ReportTextCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportText _$ReportTextFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportText', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['segments']);
      final val = ReportText(
        segments: $checkedConvert(
          'segments',
          (v) => (v as List<dynamic>)
              .map((e) => Segment.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
        leadCount: $checkedConvert('leadCount', (v) => (v as num?)?.toInt()),
      );
      return val;
    });

Map<String, dynamic> _$ReportTextToJson(ReportText instance) =>
    <String, dynamic>{
      'segments': instance.segments.map((e) => e.toJson()).toList(),
      'leadCount': ?instance.leadCount,
    };
