// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_natal.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ReportNatalCWProxy {
  ReportNatal pillars(ChartPillars pillars);

  ReportNatal strength(StrengthLevel strength);

  ReportNatal yongsin(FiveElement yongsin);

  ReportNatal paragraphs(List<ReportText> paragraphs);

  ReportNatal yearNote(ReportText? yearNote);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportNatal(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportNatal(...).copyWith(id: 12, name: "My name")
  /// ```
  ReportNatal call({
    ChartPillars pillars,
    StrengthLevel strength,
    FiveElement yongsin,
    List<ReportText> paragraphs,
    ReportText? yearNote,
  });
}

/// Callable proxy for `copyWith` functionality.
/// Use as `instanceOfReportNatal.copyWith(...)` or call `instanceOfReportNatal.copyWith.fieldName(value)` for a single field.
class _$ReportNatalCWProxyImpl implements _$ReportNatalCWProxy {
  const _$ReportNatalCWProxyImpl(this._value);

  final ReportNatal _value;

  @override
  ReportNatal pillars(ChartPillars pillars) => call(pillars: pillars);

  @override
  ReportNatal strength(StrengthLevel strength) => call(strength: strength);

  @override
  ReportNatal yongsin(FiveElement yongsin) => call(yongsin: yongsin);

  @override
  ReportNatal paragraphs(List<ReportText> paragraphs) =>
      call(paragraphs: paragraphs);

  @override
  ReportNatal yearNote(ReportText? yearNote) => call(yearNote: yearNote);

  /// Creates a new instance with the provided field values.
  /// Omitted fields keep their values; explicit `null` clears nullable fields.
  /// The public API rejects `null` for non-nullable fields. To update a single field use `ReportNatal(...).copyWith.fieldName(value)`.
  ///
  /// Example:
  /// ```dart
  /// ReportNatal(...).copyWith(id: 12, name: "My name")
  /// ```
  @override
  ReportNatal call({
    Object? pillars = const $CopyWithPlaceholder(),
    Object? strength = const $CopyWithPlaceholder(),
    Object? yongsin = const $CopyWithPlaceholder(),
    Object? paragraphs = const $CopyWithPlaceholder(),
    Object? yearNote = const $CopyWithPlaceholder(),
  }) {
    return ReportNatal(
      pillars: pillars == const $CopyWithPlaceholder() || pillars == null
          ? _value.pillars
          // ignore: cast_nullable_to_non_nullable
          : pillars as ChartPillars,
      strength: strength == const $CopyWithPlaceholder() || strength == null
          ? _value.strength
          // ignore: cast_nullable_to_non_nullable
          : strength as StrengthLevel,
      yongsin: yongsin == const $CopyWithPlaceholder() || yongsin == null
          ? _value.yongsin
          // ignore: cast_nullable_to_non_nullable
          : yongsin as FiveElement,
      paragraphs:
          paragraphs == const $CopyWithPlaceholder() || paragraphs == null
          ? _value.paragraphs
          // ignore: cast_nullable_to_non_nullable
          : paragraphs as List<ReportText>,
      yearNote: yearNote == const $CopyWithPlaceholder()
          ? _value.yearNote
          // ignore: cast_nullable_to_non_nullable
          : yearNote as ReportText?,
    );
  }
}

extension $ReportNatalCopyWith on ReportNatal {
  /// Returns a callable class used to build a new instance with modified fields.
  /// Example: `instanceOfReportNatal.copyWith(...)` or `instanceOfReportNatal.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ReportNatalCWProxy get copyWith => _$ReportNatalCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportNatal _$ReportNatalFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReportNatal', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const ['pillars', 'strength', 'yongsin', 'paragraphs'],
      );
      final val = ReportNatal(
        pillars: $checkedConvert(
          'pillars',
          (v) => ChartPillars.fromJson(v as Map<String, dynamic>),
        ),
        strength: $checkedConvert(
          'strength',
          (v) => $enumDecode(_$StrengthLevelEnumMap, v),
        ),
        yongsin: $checkedConvert(
          'yongsin',
          (v) => $enumDecode(_$FiveElementEnumMap, v),
        ),
        paragraphs: $checkedConvert(
          'paragraphs',
          (v) => (v as List<dynamic>)
              .map((e) => ReportText.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
        yearNote: $checkedConvert(
          'yearNote',
          (v) =>
              v == null ? null : ReportText.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ReportNatalToJson(ReportNatal instance) =>
    <String, dynamic>{
      'pillars': instance.pillars.toJson(),
      'strength': _$StrengthLevelEnumMap[instance.strength]!,
      'yongsin': _$FiveElementEnumMap[instance.yongsin]!,
      'paragraphs': instance.paragraphs.map((e) => e.toJson()).toList(),
      'yearNote': ?instance.yearNote?.toJson(),
    };

const _$StrengthLevelEnumMap = {
  StrengthLevel.veryWeak: 'very_weak',
  StrengthLevel.weak: 'weak',
  StrengthLevel.neutral: 'neutral',
  StrengthLevel.strong: 'strong',
  StrengthLevel.veryStrong: 'very_strong',
};

const _$FiveElementEnumMap = {
  FiveElement.wood: 'wood',
  FiveElement.fire: 'fire',
  FiveElement.earth: 'earth',
  FiveElement.metal: 'metal',
  FiveElement.water: 'water',
};
