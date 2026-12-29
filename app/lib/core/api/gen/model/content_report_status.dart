//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// 만드는 중, 완성, 실패, 환불. 열린 enum입니다. 모르는 값이면 열 수 없는 리포트로 다룹니다.
enum ContentReportStatus {
  @JsonValue(r'making')
  making(r'making'),
  @JsonValue(r'ready')
  ready(r'ready'),
  @JsonValue(r'failed')
  failed(r'failed'),
  @JsonValue(r'refunded')
  refunded(r'refunded'),

  /// 계약에 아직 없는 값. 열린 enum이라 모르는 값은 응답 decode를 실패시키지 않고 이 값이 됩니다(결정 A66).
  @JsonValue(r'unknown_default_open_api')
  unknownDefaultOpenApi(r'unknown_default_open_api');

  const ContentReportStatus(this.value);

  final String value;

  /// 계약이 정한 값이면 true, 모르는 값([unknownDefaultOpenApi])이면 false입니다.
  bool get isKnown => this != unknownDefaultOpenApi;

  @override
  String toString() => value;
}
