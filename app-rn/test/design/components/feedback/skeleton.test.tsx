import { act, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';

import {
  SkeletonBlock,
  SkeletonCard,
  SkeletonChip,
  SkeletonTextLines,
} from '@/design/components/feedback/skeleton';
import { koType, lightColors, radii } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const show = (element: ReactElement) => render(<DesignHarness>{element}</DesignHarness>);
const bones = () => screen.queryAllByTestId('skeleton-bone', HIDDEN);

beforeEach(() => {
  setFontScale(1);
});

describe('SkeletonBlock', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });
  const advance = (ms: number) =>
    act(() => {
      jest.advanceTimersByTime(ms);
    });

  test('300ms 안에는 보이지 않고 그 뒤에 나타나, "불러오는 중"으로 읽습니다', async () => {
    await show(
      <SkeletonBlock>
        <SkeletonTextLines lines={3} />
      </SkeletonBlock>,
    );
    await advance(299);
    expect(bones()).toHaveLength(0);
    await advance(2);
    expect(bones()).toHaveLength(3);
    expect(screen.getByRole('progressbar', { name: '불러오는 중' })).toBeOnTheScreen();
  });

  test('reservesSpace면 기다리는 동안에도 자리를 두되 보이지도 읽히지도 않습니다', async () => {
    await show(
      <SkeletonBlock reservesSpace testID="block">
        <SkeletonTextLines />
      </SkeletonBlock>,
    );
    expect(bones()).toHaveLength(1);
    expect(flatStyle(screen.getByTestId('block', HIDDEN)).opacity).toBe(0);
    expect(screen.queryByLabelText('불러오는 중')).toBeNull();
    await advance(301);
    expect(screen.getByLabelText('불러오는 중')).toBeOnTheScreen();
    expect(flatStyle(screen.getByTestId('block')).opacity).toBeUndefined();
  });
});

describe('뼈', () => {
  test('글줄은 줄 높이의 60%이고 마지막 줄만 폭 60%입니다. 글자 배율을 따릅니다', async () => {
    setFontScale(2);
    await show(<SkeletonTextLines lines={3} type="sentenceBody" />);
    const height = koType.sentenceBody.lineHeight * 2 * 0.6;
    expect(bones().map((bone) => flatStyle(bone).width)).toEqual(['100%', '100%', '60%']);
    for (const bone of bones()) expect(flatStyle(bone).height).toBeCloseTo(height);
  });

  test('폭을 주면 모든 줄이 그 폭입니다', async () => {
    await show(<SkeletonTextLines lines={2} width={0.4} />);
    expect(bones().map((bone) => flatStyle(bone).width)).toEqual(['40%', '40%']);
  });

  test('칩은 알약, 카드는 bg.sheet 바탕과 radius.lg입니다', async () => {
    await show(
      <SkeletonCard padding={16}>
        <SkeletonChip width={56} height={26} />
      </SkeletonCard>,
    );
    expect(flatStyle(screen.getByTestId('skeleton-card'))).toMatchObject({
      padding: 16,
      borderRadius: radii.lg,
      backgroundColor: lightColors.bgSheet,
    });
    expect(bones().map(flatStyle)).toMatchObject([{ width: 56, height: 26 }]);
  });
});
