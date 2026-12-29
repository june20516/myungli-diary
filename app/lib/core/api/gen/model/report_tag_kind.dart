//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// 이름표의 종류. 열린 enum입니다. 모르는 값이어도 `family`를 알면 그대로 보입니다. * `jaeseong_day`, `gwanseong_day`, `inseong_day`, `siksang_day`, `bigyeop_day`: 하루의 천간과 지지가 모두 그 십성 묶음이고 나에게 반가운 날 * `siksin_jaeseong`, `jeonggwan_inseong`: 천간의 식신과 지지의 재성, 천간의 정관과 지지의 인성이 만나는 날 * `samhap`, `samhap_with_year`: 원국의 글자(또는 원국과 올해의 글자)에 그날이 더해져 삼합이 차는 날 * `gwiin_virtue`: 천을귀인, 천덕일, 월덕일이 겹치는 날. `gwiin_year`: 올해의 글자가 천을귀인인 해 * `yeokma`, `dohwa`, `hwagae`: 원국에도 있는 그 신살이 드는 좋은 날 * `good_days_run`: 좋은 날이 이어지는 기간. `no_caution_run`: 조심할 날이 없는 기간. `good_months_run`: 좋은 흐름이 이어지는 달 * `cheonsa`: 천사일이면서 나에게도 좋은 날
enum ReportTagKind {
  @JsonValue(r'jaeseong_day')
  jaeseongDay(r'jaeseong_day'),
  @JsonValue(r'siksin_jaeseong')
  siksinJaeseong(r'siksin_jaeseong'),
  @JsonValue(r'gwanseong_day')
  gwanseongDay(r'gwanseong_day'),
  @JsonValue(r'jeonggwan_inseong')
  jeonggwanInseong(r'jeonggwan_inseong'),
  @JsonValue(r'inseong_day')
  inseongDay(r'inseong_day'),
  @JsonValue(r'siksang_day')
  siksangDay(r'siksang_day'),
  @JsonValue(r'bigyeop_day')
  bigyeopDay(r'bigyeop_day'),
  @JsonValue(r'samhap')
  samhap(r'samhap'),
  @JsonValue(r'samhap_with_year')
  samhapWithYear(r'samhap_with_year'),
  @JsonValue(r'gwiin_virtue')
  gwiinVirtue(r'gwiin_virtue'),
  @JsonValue(r'gwiin_year')
  gwiinYear(r'gwiin_year'),
  @JsonValue(r'yeokma')
  yeokma(r'yeokma'),
  @JsonValue(r'dohwa')
  dohwa(r'dohwa'),
  @JsonValue(r'hwagae')
  hwagae(r'hwagae'),
  @JsonValue(r'good_days_run')
  goodDaysRun(r'good_days_run'),
  @JsonValue(r'no_caution_run')
  noCautionRun(r'no_caution_run'),
  @JsonValue(r'good_months_run')
  goodMonthsRun(r'good_months_run'),
  @JsonValue(r'cheonsa')
  cheonsa(r'cheonsa'),

  /// 계약에 아직 없는 값. 열린 enum이라 모르는 값은 응답 decode를 실패시키지 않고 이 값이 됩니다(결정 A66).
  @JsonValue(r'unknown_default_open_api')
  unknownDefaultOpenApi(r'unknown_default_open_api');

  const ReportTagKind(this.value);

  final String value;

  /// 계약이 정한 값이면 true, 모르는 값([unknownDefaultOpenApi])이면 false입니다.
  bool get isKnown => this != unknownDefaultOpenApi;

  @override
  String toString() => value;
}
