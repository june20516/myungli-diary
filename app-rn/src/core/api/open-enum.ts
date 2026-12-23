/**
 * 열린 enum에서 이 앱이 모르는 값. 계약은 응답 enum에 값을 더할 수 있습니다(결정 A66).
 * 아는 값과 겹치지 않는 타입이라, 갈래를 나누는 코드가 모르는 값을 빠뜨리면 타입 오류가 납니다.
 * 객체로 표시한 타입은 openapi-fetch가 응답 타입을 바꾸며 풀어 버려 쓰지 않습니다.
 */
export type UnknownEnumValue = `(모르는 값)${string}`;

/** 앱이 아는 값인지. 목록은 생성 코드의 `openEnumValues`입니다. */
export function isKnown<const Known extends string>(
  knownValues: readonly Known[],
  value: Known | UnknownEnumValue,
): value is Known {
  return (knownValues as readonly string[]).includes(value);
}
