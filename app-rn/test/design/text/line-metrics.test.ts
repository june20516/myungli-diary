import { PixelRatio, Platform } from 'react-native';

import { fontOf, type Leading, lineMetricsOf } from '@/design/text/line-metrics';
import { koType, type TypeTokens } from '@/design/tokens/gen/tokens';

const platform = Platform.OS;
afterEach(() => {
  Platform.OS = platform;
});

/** 원래 앱의 글꼴 파일로 Flutter가 실제로 그린 그림에서 잰 값. `baseline`은 줄 위끝에서의 거리입니다. */
test.each<[keyof TypeTokens, Leading, { height: number; baseline: number }]>([
  ['sentenceCard', 'even', { height: 28, baseline: 21 }],
  ['sentenceCard', 'proportional', { height: 28, baseline: 22 }],
  ['labelLg', 'even', { height: 18, baseline: 14 }],
  ['labelLg', 'proportional', { height: 18, baseline: 15 }],
  ['subtitle', 'even', { height: 22, baseline: 17 }],
  ['subtitle', 'proportional', { height: 22, baseline: 18 }],
  ['captionLg', 'even', { height: 19, baseline: 14 }],
  ['numericCalendar', 'even', { height: 17, baseline: 13 }],
  ['bodyUi', 'even', { height: 21, baseline: 15 }],
  ['hanjaPillar', 'even', { height: 17, baseline: 15 }],
])('%s(%s)의 줄 높이와 기준선이 Flutter와 같습니다', (type, leading, { height, baseline }) => {
  const token = koType[type];
  const line = lineMetricsOf(fontOf(token), token, token.fontSize, leading);
  expect(line.height).toBe(height);
  expect(line.height - line.belowBaseline).toBe(baseline);
});

const font = { ascent: 1, descent: 0.25 };

test.each([
  // 글자 25에 줄 30. RN의 기준선은 아래에서 7.5, 원래 앱은 줄 위끝에서 22.5를 반올림한 23입니다.
  ['ios', 'even', 15, 7.5 - 7],
  ['android', 'even', 15, 7.5 - 7],
  ['ios', 'proportional', 15, 7.5 - 6],
  ['android', 'proportional', 15, 7.5 - 6],
  // 줄 20은 글자보다 낮습니다. iOS는 위에서만 줄여 글자 아래 5를 그대로 둡니다.
  ['ios', 'even', 10, 5 - 2],
  ['android', 'even', 10, 2.5 - 2],
] as const)('%s %s: 줄 높이 %d/10에서 글을 내리는 거리', (os, leading, lineHeight, shift) => {
  Platform.OS = os;
  const line = lineMetricsOf(font, { fontSize: 10, lineHeight }, 20, leading);
  expect(line.shift).toBeCloseTo(shift);
});

test.each([
  ['ios', 5 - 7],
  ['android', 7.5 - 7],
] as const)('%s 입력 칸: iOS는 남는 줄 높이를 모두 글자 위에 둡니다', (os, inputShift) => {
  Platform.OS = os;
  const line = lineMetricsOf(font, { fontSize: 10, lineHeight: 15 }, 20);
  expect(line.inputShift).toBeCloseTo(inputShift);
});

test('Android에서는 RN이 올림해도 가장 가까운 px로 그려집니다', () => {
  jest.spyOn(PixelRatio, 'get').mockReturnValue(2.625);
  const drawnPixels = (fontSize: number) =>
    Math.ceil(lineMetricsOf(font, { fontSize, lineHeight: fontSize }, fontSize).fontSize * 2.625);
  Platform.OS = 'android';
  // 13은 34.125px, 15는 39.375px, 16은 42px입니다.
  expect([13, 15, 16].map(drawnPixels)).toEqual([34, 39, 42]);
  Platform.OS = 'ios';
  expect(lineMetricsOf(font, { fontSize: 13, lineHeight: 13 }, 13).fontSize).toBe(13);
});

test.each([
  ['ios', 3, 18],
  ['ios', 3, 21],
  // 47.25px, 39.375px, 52.5px
  ['android', 2.625, 47 / 2.625],
  ['android', 2.625, 39 / 2.625],
] as const)('%s %d배 화면: RN이 화소에 맞춰도 줄이 높아지지 않습니다', (os, ratio, laidOut) => {
  jest.spyOn(PixelRatio, 'get').mockReturnValue(ratio);
  Platform.OS = os;
  const height = Math.round(laidOut);
  const { drawnHeight } = lineMetricsOf(font, { fontSize: 10, lineHeight: height }, 10);
  // RN iOS는 0.001을 더한 뒤 올립니다.
  const slack = os === 'ios' ? 0.001 : 0;
  expect(Math.ceil((drawnHeight + slack) * ratio) / ratio).toBeCloseTo(laidOut);
});
