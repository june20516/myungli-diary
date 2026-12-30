// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_tag.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportTagCWProxy {
  ReportTag kind(ReportTagKind kind);

  ReportTag family(ReportTagFamily family);

  ReportTag title(ReportText title);

  ReportTag text(ReportText text);

  ReportTag note(ReportDayNote? note);

  ReportTag count(ReportTagCount? count);

  ReportTag dates(List<String> dates);

  ReportTag allDates(List<String>? allDates);

  ReportTag period(ReportTagPeriod? period);

  ReportTag allPeriods(List<ReportTagPeriod>? allPeriods);

  ReportTag rarity(ReportTagRarity? rarity);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportTag(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportTag(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportTag call({
    ReportTagKind kind,
    ReportTagFamily family,
    ReportText title,
    ReportText text,
    ReportDayNote? note,
    ReportTagCount? count,
    List<String> dates,
    List<String>? allDates,
    ReportTagPeriod? period,
    List<ReportTagPeriod>? allPeriods,
    ReportTagRarity? rarity,
  });
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportTag.copyWith(...)` or call `instanceOfReportTag.copyWith.fieldName(value)` for a single field.
class _$ReportTagCWProxyImpl implements _$ReportTagCWProxy {
  const _$ReportTagCWProxyImpl(this._value);

  final ReportTag _value;

  @override
  ReportTag kind(ReportTagKind kind) => call(kind: kind);

  @override
  ReportTag family(ReportTagFamily family) => call(family: family);

  @override
  ReportTag title(ReportText title) => call(title: title);

  @override
  ReportTag text(ReportText text) => call(text: text);

  @override
  ReportTag note(ReportDayNote? note) => call(note: note);

  @override
  ReportTag count(ReportTagCount? count) => call(count: count);

  @override
  ReportTag dates(List<String> dates) => call(dates: dates);

  @override
  ReportTag allDates(List<String>? allDates) => call(allDates: allDates);

  @override
  ReportTag period(ReportTagPeriod? period) => call(period: period);

  @override
  ReportTag allPeriods(List<ReportTagPeriod>? allPeriods) =>
      call(allPeriods: allPeriods);

  @override
  ReportTag rarity(ReportTagRarity? rarity) => call(rarity: rarity);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportTag(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportTag(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportTag call({
    Object? kind = const $CopyWithPlaceholder(),
    Object? family = const $CopyWithPlaceholder(),
    Object? title = const $CopyWithPlaceholder(),
    Object? text = const $CopyWithPlaceholder(),
    Object? note = const $CopyWithPlaceholder(),
    Object? count = const $CopyWithPlaceholder(),
    Object? dates = const $CopyWithPlaceholder(),
    Object? allDates = const $CopyWithPlaceholder(),
    Object? period = const $CopyWithPlaceholder(),
    Object? allPeriods = const $CopyWithPlaceholder(),
    Object? rarity = const $CopyWithPlaceholder(),
  }) {
    return ReportTag(
      kind: kind == const $CopyWithPlaceholder() || kind == null
          ? _value.kind
          // ignore: cast_nullable_to_non_nullable
          : kind as ReportTagKind,
      family: family == const $CopyWithPlaceholder() || family == null
          ? _value.family
          // ignore: cast_nullable_to_non_nullable
          : family as ReportTagFamily,
      title: title == const $CopyWithPlaceholder() || title == null
          ? _value.title
          // ignore: cast_nullable_to_non_nullable
          : title as ReportText,
      text: text == const $CopyWithPlaceholder() || text == null
          ? _value.text
          // ignore: cast_nullable_to_non_nullable
          : text as ReportText,
      note: note == const $CopyWithPlaceholder()
          ? _value.note
          // ignore: cast_nullable_to_non_nullable
          : note as ReportDayNote?,
      count: count == const $CopyWithPlaceholder()
          ? _value.count
          // ignore: cast_nullable_to_non_nullable
          : count as ReportTagCount?,
      dates: dates == const $CopyWithPlaceholder() || dates == null
          ? _value.dates
          // ignore: cast_nullable_to_non_nullable
          : dates as List<String>,
      allDates: allDates == const $CopyWithPlaceholder()
          ? _value.allDates
          // ignore: cast_nullable_to_non_nullable
          : allDates as List<String>?,
      period: period == const $CopyWithPlaceholder()
          ? _value.period
          // ignore: cast_nullable_to_non_nullable
          : period as ReportTagPeriod?,
      allPeriods: allPeriods == const $CopyWithPlaceholder()
          ? _value.allPeriods
          // ignore: cast_nullable_to_non_nullable
          : allPeriods as List<ReportTagPeriod>?,
      rarity: rarity == const $CopyWithPlaceholder()
          ? _value.rarity
          // ignore: cast_nullable_to_non_nullable
          : rarity as ReportTagRarity?,
    );
  }
}

extension $ReportTagCopyWith on ReportTag {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportTag.copyWith(...)` or `instanceOfReportTag.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportTagCWProxy get copyWith => _$ReportTagCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportTag _$ReportTagFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ReportTag', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['kind', 'family', 'title', 'text', 'dates'],
  );
  final val = ReportTag(
    kind: $checkedConvert(
      'kind',
      (v) => $enumDecode(
        _$ReportTagKindEnumMap,
        v,
        unknownValue: ReportTagKind.unknownDefaultOpenApi,
      ),
    ),
    family: $checkedConvert(
      'family',
      (v) => $enumDecode(
        _$ReportTagFamilyEnumMap,
        v,
        unknownValue: ReportTagFamily.unknownDefaultOpenApi,
      ),
    ),
    title: $checkedConvert(
      'title',
      (v) => ReportText.fromJson(v as Map<String, dynamic>),
    ),
    text: $checkedConvert(
      'text',
      (v) => ReportText.fromJson(v as Map<String, dynamic>),
    ),
    note: $checkedConvert(
      'note',
      (v) =>
          v == null ? null : ReportDayNote.fromJson(v as Map<String, dynamic>),
    ),
    count: $checkedConvert(
      'count',
      (v) =>
          v == null ? null : ReportTagCount.fromJson(v as Map<String, dynamic>),
    ),
    dates: $checkedConvert(
      'dates',
      (v) => (v as List<dynamic>).map((e) => e as String).toList(),
    ),
    allDates: $checkedConvert(
      'allDates',
      (v) => (v as List<dynamic>?)?.map((e) => e as String).toList(),
    ),
    period: $checkedConvert(
      'period',
      (v) => v == null
          ? null
          : ReportTagPeriod.fromJson(v as Map<String, dynamic>),
    ),
    allPeriods: $checkedConvert(
      'allPeriods',
      (v) => (v as List<dynamic>?)
          ?.map((e) => ReportTagPeriod.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    rarity: $checkedConvert(
      'rarity',
      (v) => v == null
          ? null
          : ReportTagRarity.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$ReportTagToJson(ReportTag instance) => <String, dynamic>{
  'kind': _$ReportTagKindEnumMap[instance.kind]!,
  'family': _$ReportTagFamilyEnumMap[instance.family]!,
  'title': instance.title.toJson(),
  'text': instance.text.toJson(),
  'note': ?instance.note?.toJson(),
  'count': ?instance.count?.toJson(),
  'dates': instance.dates,
  'allDates': ?instance.allDates,
  'period': ?instance.period?.toJson(),
  'allPeriods': ?instance.allPeriods?.map((e) => e.toJson()).toList(),
  'rarity': ?instance.rarity?.toJson(),
};

const _$ReportTagKindEnumMap = {
  ReportTagKind.jaeseongDay: 'jaeseong_day',
  ReportTagKind.siksinJaeseong: 'siksin_jaeseong',
  ReportTagKind.gwanseongDay: 'gwanseong_day',
  ReportTagKind.jeonggwanInseong: 'jeonggwan_inseong',
  ReportTagKind.inseongDay: 'inseong_day',
  ReportTagKind.siksangDay: 'siksang_day',
  ReportTagKind.bigyeopDay: 'bigyeop_day',
  ReportTagKind.samhap: 'samhap',
  ReportTagKind.samhapWithYear: 'samhap_with_year',
  ReportTagKind.gwiinVirtue: 'gwiin_virtue',
  ReportTagKind.gwiinYear: 'gwiin_year',
  ReportTagKind.yeokma: 'yeokma',
  ReportTagKind.dohwa: 'dohwa',
  ReportTagKind.hwagae: 'hwagae',
  ReportTagKind.goodDaysRun: 'good_days_run',
  ReportTagKind.noCautionRun: 'no_caution_run',
  ReportTagKind.goodMonthsRun: 'good_months_run',
  ReportTagKind.cheonsa: 'cheonsa',
  ReportTagKind.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$ReportTagFamilyEnumMap = {
  ReportTagFamily.money: 'money',
  ReportTagFamily.work: 'work',
  ReportTagFamily.learning: 'learning',
  ReportTagFamily.expression: 'expression',
  ReportTagFamily.people: 'people',
  ReportTagFamily.helper: 'helper',
  ReportTagFamily.movement: 'movement',
  ReportTagFamily.attention: 'attention',
  ReportTagFamily.focus: 'focus',
  ReportTagFamily.timing: 'timing',
  ReportTagFamily.freshStart: 'fresh_start',
  ReportTagFamily.unknownDefaultOpenApi: 'unknown_default_open_api',
};
