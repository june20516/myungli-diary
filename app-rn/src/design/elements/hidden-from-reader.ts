/** 스크린리더에서 빼는 장식의 속성. 두 플랫폼의 이름이 달라 함께 줍니다. */
export const hiddenFromReader = {
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
} as const;
