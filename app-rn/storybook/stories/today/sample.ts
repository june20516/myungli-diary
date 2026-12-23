import type { LuckyItem } from '@/design/components/today/lucky-card';

export const line = (text: string) => ({ segments: [{ text }] });

export const guideQuestion = line('오늘 가장 오래 마음에 남은 장면은 무엇인가요?');
export const reason = line('오늘은 기운의 흐름이 나를 도와주는 날이에요.');

const color: LuckyItem = { variant: 'color', name: '행운 색', value: '파랑', element: 'water' };
const others: readonly LuckyItem[] = [
  { variant: 'direction', name: '행운 방향', value: '동' },
  { variant: 'number', name: '행운 숫자', value: '3' },
  // 집중 시간은 낮 칩 하나와 밤 칩 하나입니다(V115, V116).
  { variant: 'time', name: '낮의 길한 시간', value: '15:30~17:30', period: 'day' },
  {
    variant: 'time',
    name: '밤의 길한 시간',
    value: '01:30~03:30',
    period: 'night',
    word: '오늘 밤',
  },
];

export const luckyItems: readonly LuckyItem[] = [color, ...others];

/** 색이 둘인 날(D119 ②). 색 칩 하나가 두 칸 알약입니다(V114). */
export const pairLuckyItems: readonly LuckyItem[] = [
  { ...color, value: '검정', second: { value: '노랑', element: 'earth' } },
  ...others,
];
