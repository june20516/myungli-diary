/** 글자이면서 어떤 글자와도 같지 않은 타입. 객체 표식은 openapi-fetch의 타입 변환이 풀어 버립니다. */
declare enum Unknown {
  Value = '(모르는 값)',
}

/**
 * 열린 enum에서 이 앱이 모르는 값. 계약은 응답 enum에 값을 더할 수 있습니다(결정 A66).
 * 값을 직접 만들 수 없는 타입이라, 갈래를 나누는 코드가 모르는 값을 빠뜨리면 타입 오류가 납니다.
 */
export type UnknownEnumValue = Unknown;

/** 앱이 아는 값인지. 목록은 생성 코드의 `openEnumValues`입니다. */
export function isKnown<const Known extends string>(
  knownValues: readonly Known[],
  value: Known | UnknownEnumValue,
): value is Known {
  return (knownValues as readonly string[]).includes(value);
}
