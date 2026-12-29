//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:myungli_diary/core/api/gen/model/report_best_day.dart';
import 'package:myungli_diary/core/api/gen/model/report_trip.dart';
import 'package:myungli_diary/core/api/gen/model/report_same_name_day.dart';
import 'package:myungli_diary/core/api/gen/model/report_promise_days.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_special_days.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportSpecialDays {
  /// Returns a new [ReportSpecialDays] instance.
  ReportSpecialDays({this.best, this.trip, this.promise, this.sameName});

  @JsonKey(name: r'best', required: false, includeIfNull: false)
  final ReportBestDay? best;

  @JsonKey(name: r'trip', required: false, includeIfNull: false)
  final ReportTrip? trip;

  @JsonKey(name: r'promise', required: false, includeIfNull: false)
  final ReportPromiseDays? promise;

  @JsonKey(name: r'sameName', required: false, includeIfNull: false)
  final ReportSameNameDay? sameName;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReportSpecialDays &&
          other.best == best &&
          other.trip == trip &&
          other.promise == promise &&
          other.sameName == sameName;

  @override
  int get hashCode =>
      best.hashCode + trip.hashCode + promise.hashCode + sameName.hashCode;

  factory ReportSpecialDays.fromJson(Map<String, dynamic> json) =>
      _$ReportSpecialDaysFromJson(json);

  Map<String, dynamic> toJson() => _$ReportSpecialDaysToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
