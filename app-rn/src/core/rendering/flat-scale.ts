/**
 * 가로세로 배율. `scale`은 z축까지 줄이는 3차원 변환이 되어, iOS에서 PNG로 만들 때(`renderInContext`) 빠집니다.
 */
export const flatScale = (scale: number) => [{ scaleX: scale }, { scaleY: scale }];
