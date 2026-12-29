import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { type TextStyle, View } from 'react-native';

import {
  advanceTime,
  animatedStyle,
  DesignHarness,
  flatStyle,
  setFontScale,
} from '../../../support/design-harness';
import { measureBoxes } from '../../../support/measure-layout';

import type { AppLanguage } from '@/core/l10n/messages';
import { flatScale } from '@/core/rendering/flat-scale';
import type { LuckyItem } from '@/design/components/today/lucky-card';
import {
  chipsOf,
  minContentScale,
  SETTLE_MS,
  ShareImage,
  ShareImagePreview,
  type ShareImageProps,
  type ShareImageVariant,
} from '@/design/components/today/share-image';
import type { ColorScheme } from '@/design/theme/theme';
import { koType, lightColors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const sentenceText =
  '오늘은 기운의 흐름이 나를 도와주는 날이에요. 먼저 연락해 보세요. 좋은 소식이 올 거예요!';
const textOf = (text: string) => ({ segments: [{ text }] });

const color: LuckyItem = { variant: 'color', name: '행운 색', value: '파랑', element: 'water' };
const direction: LuckyItem = { variant: 'direction', name: '행운 방향', value: '동' };
const number: LuckyItem = { variant: 'number', name: '행운 숫자', value: '3' };
const day: LuckyItem = {
  variant: 'time',
  period: 'day',
  name: '낮의 길한 시간',
  value: '09:30~11:30',
};
const night: LuckyItem = { ...day, period: 'night', name: '밤의 길한 시간', word: '오늘 밤' };

const propsOf = (props: Partial<ShareImageProps> = {}): ShareImageProps => ({
  variant: 'story',
  date: '10월 15일 목요일',
  dayKind: 'yongsin_day',
  dayKindLabel: '좋은 날',
  sentence: textOf(sentenceText),
  reason: textOf('기운의 흐름이 나를 도와주는 날이라서요.'),
  items: [color, direction, number, day],
  footer: '명리일기',
  ...props,
});
const show = (
  props: Partial<ShareImageProps> = {},
  { scheme = 'light', language = 'ko' }: { scheme?: ColorScheme; language?: AppLanguage } = {},
) =>
  render(
    <DesignHarness scheme={scheme} language={language}>
      <ShareImage {...propsOf(props)} />
    </DesignHarness>,
  );

const styleOf = (testID: string) => flatStyle(screen.getByTestId(testID, HIDDEN));
/** 원문을 읽는 이름으로 가진 문장 글. */
const sentence = () =>
  within(screen.getByTestId('share-image-sentence', HIDDEN)).getByLabelText(/./, HIDDEN);

const LINE = Math.round(koType.sentenceCard.lineHeight);
const floor = koType.captionLg.fontSize / koType.sentenceCard.fontSize;
/** 재는 차례: 자리, 문장, 내용. `rest`는 문장을 뺀 내용의 높이입니다. */
const measure = ({ lines, rest, room }: { lines: number; rest: number; room: number }) => {
  measureBoxes({ height: room }, { height: lines * LINE }, { height: lines * LINE + rest });
};

beforeEach(() => {
  setFontScale(1);
  measure({ lines: 3, rest: 150, room: 500 });
});

describe('크기와 색(V5)', () => {
  test.each([
    ['story', 640],
    ['feed', 450],
    ['square', 360],
  ] as const)('%s: 폭 360, 높이 %i', async (variant, height) => {
    await show({ variant });
    expect(styleOf('share-image-canvas')).toMatchObject({ width: 360, height });
  });

  test('기기 글자 크기를 따르지 않습니다', async () => {
    for (const scale of [0.8, 2]) {
      setFontScale(scale);
      await show();
      const style: TextStyle = flatStyle(sentence());
      expect(style.fontSize).toBe(koType.sentenceCard.fontSize);
      expect(styleOf('icon-sun-fill').width).toBe(16);
      await screen.unmount();
    }
  });

  test('다크에서도 라이트 색입니다', async () => {
    await show({}, { scheme: 'dark' });
    expect(styleOf('share-image-canvas')).toMatchObject({
      backgroundImage: 'linear-gradient(160deg, #eef4ef 0%, #fbefee 100%)',
    });
    expect(flatStyle(sentence())).toMatchObject({ color: lightColors.textPrimary });
    expect(styleOf('ohaeng-swatch').backgroundColor).toBe(lightColors.ohaengWaterSwatch);
    for (const chip of screen.getAllByTestId('lucky-chip', HIDDEN))
      expect(flatStyle(chip).backgroundColor).toBe(lightColors.bgSheet);
  });
});

describe('비율마다의 내용', () => {
  test('story: 문장 전체와 이유, 배지, 날짜, 로고, 앱 이름', async () => {
    await show();
    expect(sentence()).toHaveProp('accessibilityLabel', sentenceText);
    expect(screen.getByTestId('share-image-reason', HIDDEN)).toBeTruthy();
    expect(screen.getByTestId('share-image-logo', HIDDEN)).toBeTruthy();
    for (const text of ['10월 15일 목요일', '좋은 날', '명리일기'])
      expect(screen.getByText(text, HIDDEN)).toBeTruthy();
  });

  test('이유의 용어는 이어진 글자입니다(V28)', async () => {
    await show({
      reason: {
        segments: [
          { text: '오늘은 ' },
          { text: '천을귀인', term: 'tag.cheoneul_gwiin' },
          { text: '이 드는 날이라서요.' },
        ],
      },
    });
    const reason = within(screen.getByTestId('share-image-reason', HIDDEN));
    expect(reason.getByLabelText('오늘은 천을귀인이 드는 날이라서요.', HIDDEN)).toBeTruthy();
    expect(reason.queryByRole('button', HIDDEN)).toBeNull();
  });

  test.each([undefined, { segments: [] }])('이유가 없거나 비면 줄이 없습니다', async (reason) => {
    await show({ reason });
    expect(screen.queryByTestId('share-image-reason', HIDDEN)).toBeNull();
  });

  test('feed: 이유 없이 문장 두 줄입니다', async () => {
    await show({ variant: 'feed' });
    expect(screen.queryByTestId('share-image-reason', HIDDEN)).toBeNull();
    expect(sentence()).toHaveProp('numberOfLines', 2);
  });

  test('square: 이유 없이 첫 문장만입니다', async () => {
    await show({ variant: 'square' });
    expect(screen.queryByTestId('share-image-reason', HIDDEN)).toBeNull();
    expect(sentence()).toHaveProp(
      'accessibilityLabel',
      '오늘은 기운의 흐름이 나를 도와주는 날이에요.',
    );
  });

  test('칩은 story 넷, 나머지는 시간을 뺀 셋이고 밤은 담지 않습니다(V116)', () => {
    const items = [night, color, direction, number, day];
    expect(chipsOf('story', items)).toEqual([color, direction, number, day]);
    for (const variant of ['feed', 'square'] as const)
      expect(chipsOf(variant, items)).toEqual([color, direction, number]);
  });

  test('색이 둘인 날에도 첫째 색 하나입니다(D119 ④)', async () => {
    await show({ items: [{ ...color, second: { element: 'earth', value: '노랑' } }] });
    expect(screen.getAllByTestId('ohaeng-swatch', HIDDEN)).toHaveLength(1);
    expect(screen.queryByText('노랑', HIDDEN)).toBeNull();
  });
});

describe('긴 문장', () => {
  const shrunk = () => {
    const transform = styleOf('share-image-content').transform as unknown as [{ scaleX: number }];
    // 세로도 같이 줄고, z축은 건드리지 않습니다.
    expect(transform).toEqual(flatScale(transform[0].scaleX));
    return transform[0].scaleX;
  };

  test('하한은 문장이 이유의 글자보다 작아지지 않는 배율입니다', () => {
    expect(minContentScale(koType)).toBeCloseTo(floor);
    expect(floor).toBeGreaterThan(0.5);
    expect(floor).toBeLessThan(0.9);
  });

  test('자리에 들어가면 줄이지 않고, 줄 수의 상한도 문장보다 큽니다', async () => {
    await show();
    expect(shrunk()).toBe(1);
    expect(sentence().props.numberOfLines).toBeGreaterThan(3);
  });

  test('넘치면 하한까지 줄이고, 그동안은 자르지 않습니다', async () => {
    const lines = 12;
    const room = (lines * LINE + 150) * (floor + 0.05);
    measure({ lines, rest: 150, room });
    await show();
    expect(shrunk()).toBeCloseTo(floor + 0.05);
    expect(sentence().props.numberOfLines).toBeGreaterThanOrEqual(lines);
  });

  test('하한에서도 넘치면 들어가는 줄까지만 보입니다', async () => {
    measure({ lines: 40, rest: 150, room: 500 });
    await show();
    const fitting = Math.floor((500 / floor - 150 + 0.5) / LINE);
    expect(sentence()).toHaveProp('numberOfLines', fitting);
    // 자른 뒤 다시 재어도 줄 수가 그대로이고, 배율은 하한 아래로 내려가지 않습니다.
    measure({ lines: fitting, rest: 150, room: 500 });
    await screen.rerender(
      <DesignHarness>
        <ShareImage {...propsOf()} />
      </DesignHarness>,
    );
    expect(sentence()).toHaveProp('numberOfLines', fitting);
    expect(shrunk()).toBeGreaterThanOrEqual(floor - 0.001);
  });

  test('자리가 거의 없어도 한 줄은 남깁니다', async () => {
    measure({ lines: 40, rest: 150, room: 60 });
    await show();
    expect(sentence()).toHaveProp('numberOfLines', 1);
  });
});

test.each([
  ['ko', '오늘 문장 이미지 미리보기'],
  ['ja', '今日の一文の画像プレビュー'],
] as const)('%s: 그림 하나로 읽고, 값은 문장 전체입니다', async (language, label) => {
  await show({ variant: 'square' }, { language });
  const image = screen.getByRole('image', { name: label });
  expect(image).toHaveAccessibilityValue({ text: sentenceText });
  expect(screen.queryByLabelText('행운 색, 파랑')).toBeNull();
  expect(screen.queryByText('명리일기')).toBeNull();
});

describe('다 그려졌다고 알리기', () => {
  const onReady = jest.fn();
  const loadLogo = () => fireEvent(screen.getByTestId('share-image-logo', HIDDEN), 'load');
  const show = (props: Partial<ShareImageProps> = {}) => (
    <DesignHarness>
      <ShareImage {...propsOf({ onReady, ...props })} />
    </DesignHarness>
  );
  beforeEach(() => {
    jest.useFakeTimers();
    onReady.mockClear();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  test('로고를 읽지 못하면 알리지 않습니다', async () => {
    await render(show());
    await advanceTime(60_000);
    expect(onReady).not.toHaveBeenCalled();
  });

  test('로고를 읽고 배치가 한동안 그대로면 한 번 알립니다', async () => {
    await render(show());
    await loadLogo();
    await advanceTime(SETTLE_MS - 1);
    expect(onReady).not.toHaveBeenCalled();
    await advanceTime(1);
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  test('줄 수가 바뀌어 다시 배치되면 그때부터 다시 기다립니다', async () => {
    measure({ lines: 40, rest: 150, room: 500 });
    await render(show());
    await loadLogo();
    await advanceTime(SETTLE_MS - 10);
    measure({ lines: 10, rest: 150, room: 500 });
    await screen.rerender(show());
    await advanceTime(SETTLE_MS - 10);
    expect(onReady).not.toHaveBeenCalled();
    await advanceTime(10);
    expect(onReady).toHaveBeenCalledTimes(1);
  });
});

describe('미리보기', () => {
  const preview = (variant: ShareImageVariant, reduceMotion = false) => (
    <DesignHarness prefs={{ reduceMotion }}>
      <View style={{ width: 180 }}>
        <ShareImagePreview {...propsOf({ variant })} />
      </View>
    </DesignHarness>
  );
  const frame = () => animatedStyle(screen.getByTestId('share-image-preview'));

  beforeEach(() => {
    jest.useFakeTimers();
    measureBoxes({ width: 180 });
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  test('비율을 지키고, 그림을 폭에 맞춰 줄입니다', async () => {
    await render(preview('story'));
    expect(frame()).toMatchObject({ aspectRatio: 360 / 640, opacity: 1 });
    expect(styleOf('share-image-scaled').transform).toEqual([{ scale: 0.5 }]);
  });

  test.each([false, true])('비율이 바뀌면 스며 나타납니다(동작 줄이기 %s)', async (reduce) => {
    await render(preview('story', reduce));
    await screen.rerender(preview('feed', reduce));
    await advanceTime(100);
    expect(frame().opacity).toBeGreaterThan(0);
    expect(frame().opacity).toBeLessThan(1);
    await advanceTime(1000);
    expect(frame()).toMatchObject({ aspectRatio: 360 / 450, opacity: 1 });
  });

  test('같은 비율에서 다시 그려도 움직이지 않습니다', async () => {
    await render(preview('feed'));
    await screen.rerender(preview('feed'));
    await advanceTime(50);
    expect(frame().opacity).toBe(1);
  });
});
