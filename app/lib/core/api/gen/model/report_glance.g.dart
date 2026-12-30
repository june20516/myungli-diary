// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_glance.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportGlanceCWProxy {
  ReportGlance good(ReportGlanceMonth good);

  ReportGlance caution(ReportGlanceMonth caution);

  ReportGlance remember(ReportText remember);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportGlance(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportGlance(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportGlance call({
    ReportGlanceMonth good,
    ReportGlanceMonth caution,
    ReportText remember,
  });
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportGlance.copyWith(...)` or call `instanceOfReportGlance.copyWith.fieldName(value)` for a single field.
class _$ReportGlanceCWProxyImpl implements _$ReportGlanceCWProxy {
  const _$ReportGlanceCWProxyImpl(this._value);

  final ReportGlance _value;

  @override
  ReportGlance good(ReportGlanceMonth good) => call(good: good);

  @override
  ReportGlance caution(ReportGlanceMonth caution) => call(caution: caution);

  @override
  ReportGlance remember(ReportText remember) => call(remember: remember);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportGlance(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportGlance(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportGlance call({
    Object? good = const $CopyWithPlaceholder(),
    Object? caution = const $CopyWithPlaceholder(),
    Object? remember = const $CopyWithPlaceholder(),
  }) {
    return ReportGlance(
      good: good == const $CopyWithPlaceholder() || good == null
          ? _value.good
          // ignore: cast_nullable_to_non_nullable
          : good as ReportGlanceMonth,
      caution: caution == const $CopyWithPlaceholder() || caution == null
          ? _value.caution
          // ignore: cast_nullable_to_non_nullable
          : caution as ReportGlanceMonth,
      remember: remember == const $CopyWithPlaceholder() || remember == null
          ? _value.remember
          // ignore: cast_nullable_to_non_nullable
          : remember as ReportText,
    );
  }
}

extension $ReportGlanceCopyWith on ReportGlance {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportGlance.copyWith(...)` or `instanceOfReportGlance.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportGlanceCWProxy get copyWith => _$ReportGlanceCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportGlance _$ReportGlanceFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportGlance', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['good', 'caution', 'remember']);
      final val = ReportGlance(
        good: $checkedConvert(
          'good',
          (v) => ReportGlanceMonth.fromJson(v as Map<String, dynamic>),
        ),
        caution: $checkedConvert(
          'caution',
          (v) => ReportGlanceMonth.fromJson(v as Map<String, dynamic>),
        ),
        remember: $checkedConvert(
          'remember',
          (v) => ReportText.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ReportGlanceToJson(ReportGlance instance) =>
    <String, dynamic>{
      'good': instance.good.toJson(),
      'caution': instance.caution.toJson(),
      'remember': instance.remember.toJson(),
    };
