/** 오행 도장 값: 소수 한 자리 반올림(4.85는 4.9, 0.45는 0.5). 오행 값은 소수 6자리 값이라 이진 오차만 덜어 냅니다. */
export const stampValue = (weight: number): string => (Math.round(weight * 10 + 1e-9) / 10).toFixed(1);
