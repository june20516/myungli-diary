// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_special_days.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportSpecialDaysCWProxy {
  ReportSpecialDays best(ReportBestDay? best);

  ReportSpecialDays trip(ReportTrip? trip);

  ReportSpecialDays promise(ReportPromiseDays? promise);

  ReportSpecialDays sameName(ReportSameNameDay? sameName);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportSpecialDays(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportSpecialDays(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportSpecialDays call({
    ReportBestDay? best,
    ReportTrip? trip,
    ReportPromiseDays? promise,
    ReportSameNameDay? sameName,
  });
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportSpecialDays.copyWith(...)` or call `instanceOfReportSpecialDays.copyWith.fieldName(value)` for a single field.
class _$ReportSpecialDaysCWProxyImpl implements _$ReportSpecialDaysCWProxy {
  const _$ReportSpecialDaysCWProxyImpl(this._value);

  final ReportSpecialDays _value;

  @override
  ReportSpecialDays best(ReportBestDay? best) => call(best: best);

  @override
  ReportSpecialDays trip(ReportTrip? trip) => call(trip: trip);

  @override
  ReportSpecialDays promise(ReportPromiseDays? promise) =>
      call(promise: promise);

  @override
  ReportSpecialDays sameName(ReportSameNameDay? sameName) =>
      call(sameName: sameName);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportSpecialDays(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportSpecialDays(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportSpecialDays call({
    Object? best = const $CopyWithPlaceholder(),
    Object? trip = const $CopyWithPlaceholder(),
    Object? promise = const $CopyWithPlaceholder(),
    Object? sameName = const $CopyWithPlaceholder(),
  }) {
    return ReportSpecialDays(
      best: best == const $CopyWithPlaceholder()
          ? _value.best
          // ignore: cast_nullable_to_non_nullable
          : best as ReportBestDay?,
      trip: trip == const $CopyWithPlaceholder()
          ? _value.trip
          // ignore: cast_nullable_to_non_nullable
          : trip as ReportTrip?,
      promise: promise == const $CopyWithPlaceholder()
          ? _value.promise
          // ignore: cast_nullable_to_non_nullable
          : promise as ReportPromiseDays?,
      sameName: sameName == const $CopyWithPlaceholder()
          ? _value.sameName
          // ignore: cast_nullable_to_non_nullable
          : sameName as ReportSameNameDay?,
    );
  }
}

extension $ReportSpecialDaysCopyWith on ReportSpecialDays {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportSpecialDays.copyWith(...)` or `instanceOfReportSpecialDays.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportSpecialDaysCWProxy get copyWith =>
      _$ReportSpecialDaysCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportSpecialDays _$ReportSpecialDaysFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportSpecialDays', json, ($checkedConvert) {
      final val = ReportSpecialDays(
        best: $checkedConvert(
          'best',
          (v) => v == null
              ? null
              : ReportBestDay.fromJson(v as Map<String, dynamic>),
        ),
        trip: $checkedConvert(
          'trip',
          (v) =>
              v == null ? null : ReportTrip.fromJson(v as Map<String, dynamic>),
        ),
        promise: $checkedConvert(
          'promise',
          (v) => v == null
              ? null
              : ReportPromiseDays.fromJson(v as Map<String, dynamic>),
        ),
        sameName: $checkedConvert(
          'sameName',
          (v) => v == null
              ? null
              : ReportSameNameDay.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ReportSpecialDaysToJson(ReportSpecialDays instance) =>
    <String, dynamic>{
      'best': ?instance.best?.toJson(),
      'trip': ?instance.trip?.toJson(),
      'promise': ?instance.promise?.toJson(),
      'sameName': ?instance.sameName?.toJson(),
    };
