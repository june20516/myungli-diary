//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// 이름표의 갈래. 그림과 색을 고르는 값입니다. 열린 enum입니다. 모르는 값이면 그 이름표를 건너뜁니다. 돈, 일, 배움, 표현, 사람, 귀인, 이동, 눈길, 몰두, 때, 새출발입니다.
enum ReportTagFamily {
  @JsonValue(r'money')
  money(r'money'),
  @JsonValue(r'work')
  work(r'work'),
  @JsonValue(r'learning')
  learning(r'learning'),
  @JsonValue(r'expression')
  expression(r'expression'),
  @JsonValue(r'people')
  people(r'people'),
  @JsonValue(r'helper')
  helper(r'helper'),
  @JsonValue(r'movement')
  movement(r'movement'),
  @JsonValue(r'attention')
  attention(r'attention'),
  @JsonValue(r'focus')
  focus(r'focus'),
  @JsonValue(r'timing')
  timing(r'timing'),
  @JsonValue(r'fresh_start')
  freshStart(r'fresh_start'),

  /// 계약에 아직 없는 값. 열린 enum이라 모르는 값은 응답 decode를 실패시키지 않고 이 값이 됩니다(결정 A66).
  @JsonValue(r'unknown_default_open_api')
  unknownDefaultOpenApi(r'unknown_default_open_api');

  const ReportTagFamily(this.value);

  final String value;

  /// 계약이 정한 값이면 true, 모르는 값([unknownDefaultOpenApi])이면 false입니다.
  bool get isKnown => this != unknownDefaultOpenApi;

  @override
  String toString() => value;
}
