/** 같은 색의 알파 0. `transparent`는 검정이라 테두리가 어두워집니다. 토큰 색은 `#RRGGBB`나 `rgba()`입니다. */
export const transparent = (color: string): string =>
  color.startsWith('#')
    ? `${color.slice(0, 7)}00`
    : color.replace(/rgba?\(([^,]+,[^,]+,[^,)]+).*\)/, 'rgba($1, 0)');
