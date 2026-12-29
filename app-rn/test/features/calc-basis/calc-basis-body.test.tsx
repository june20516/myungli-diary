import { render, screen } from '@testing-library/react-native';

import { advanceTime, DesignHarness, setFontScale } from '../../support/design-harness';

import { messagesByLanguage } from '@/core/l10n/messages';
import type { TimeBasis } from '@/features/calc-basis/model/time-basis';
import { CalcBasisBody, longitudeText } from '@/features/calc-basis/presentation/calc-basis-body';

const { ko } = messagesByLanguage;
const seoul: TimeBasis = { longitude: 127.5, correctionMinutes: -30, daylightSavingMinutes: 0 };

beforeEach(() => {
  jest.useFakeTimers();
  setFontScale(1);
});
afterEach(() => {
  jest.useRealTimers();
});

const body = (timeBasis: TimeBasis | undefined, isLoading = false) => (
  <DesignHarness language="ko">
    <CalcBasisBody timeBasis={timeBasis} isLoading={isLoading} />
  </DesignHarness>
);
const paragraphs = () =>
  screen.getAllByTestId(/^calc-basis\..*\.body$/).map(({ props }) => props.testID as string);

test('문단은 해석 기준, 다른 유파, 경도, 음력 순서입니다(A30)', async () => {
  await render(body(seoul));
  expect(paragraphs()).toEqual([
    'calc-basis.convention.body',
    'calc-basis.schools.body',
    'calc-basis.longitude.body',
    'calc-basis.lunar.body',
  ]);
});

test('기준을 모르거나 구하지 못하면 경도 문단이 없습니다(A29)', async () => {
  await render(body(undefined));
  expect(paragraphs()).toHaveLength(3);
});

test('기다리는 동안 그 자리에만 뼈를 두고, 받으면 문단으로 바뀝니다', async () => {
  await render(body(undefined, true));
  await advanceTime(400);
  expect(screen.getByRole('progressbar')).toBeTruthy();
  expect(paragraphs()).toHaveLength(3);
  await screen.rerender(body(seoul));
  await advanceTime(1000);
  expect(screen.queryByRole('progressbar')).toBeNull();
  expect(paragraphs()).toHaveLength(4);
});

const east = ko.calcBasisLongitudeBodyEast({ degrees: '127.5' });
const west = ko.calcBasisLongitudeBodyWest({ degrees: '74.01' });
test.each([
  [seoul, ko.calcBasisLongitudeBodySubtract({ longitude: east, minutes: 30 })],
  [
    { longitude: -74.006, correctionMinutes: 4, daylightSavingMinutes: 0 },
    ko.calcBasisLongitudeBodyAdd({ longitude: west, minutes: 4 }),
  ],
  [{ ...seoul, correctionMinutes: 0 }, ko.calcBasisLongitudeBodyNone({ longitude: east })],
  [
    { ...seoul, daylightSavingMinutes: 60 },
    ko.calcBasisLongitudeBodyDstSubtract({ longitude: east, minutes: 30, dstMinutes: 60 }),
  ],
  [
    { ...seoul, correctionMinutes: 5, daylightSavingMinutes: 60 },
    ko.calcBasisLongitudeBodyDstAdd({ longitude: east, minutes: 5, dstMinutes: 60 }),
  ],
  [
    { ...seoul, correctionMinutes: 0, daylightSavingMinutes: 60 },
    ko.calcBasisLongitudeBodyDstNone({ longitude: east, dstMinutes: 60 }),
  ],
])('보정과 서머타임으로 문구를 고릅니다(#214): %p', (timeBasis, text) => {
  expect(longitudeText(ko, timeBasis)).toBe(text);
});
