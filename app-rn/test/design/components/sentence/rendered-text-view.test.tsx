import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { View } from 'react-native';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';

import {
  RenderedTextView,
  type RenderedTextViewProps,
} from '@/design/components/sentence/rendered-text-view';
import { TermToken } from '@/design/components/sentence/term-token';
import { OPEN_RING_WIDTH } from '@/design/elements/open-ring';
import { lightColors, radii } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const text = {
  segments: [{ text: '오늘은 ' }, { text: '식신', term: 'TenGod.SIKSIN' }, { text: '이 와요.' }],
};

type MeasureLayout = (
  container: unknown,
  report: (x: number, y: number, width: number, height: number) => void,
) => void;

beforeEach(() => {
  setFontScale(1);
  jest
    .spyOn(View.prototype as unknown as { measureLayout: MeasureLayout }, 'measureLayout')
    .mockImplementation((_, report) => {
      report(60, 4, 40, 24);
    });
});

const show = (props: Partial<RenderedTextViewProps> = {}) =>
  render(
    <DesignHarness>
      <RenderedTextView type="sentenceBody" text={text} {...props} />
    </DesignHarness>,
  );

test('용어를 누르면 풀이 키를 넘기고, 이름에는 붙은 조사까지 읽습니다', async () => {
  const onTerm = jest.fn();
  await show({ onTerm });
  await fireEvent.press(screen.getByRole('button', { name: '식신이 뜻 보기' }));
  expect(onTerm).toHaveBeenCalledWith('TenGod.SIKSIN');
});

test('스크린리더는 문장 원문을 한 번에 읽습니다. 결합자와 풀이 키는 읽지 않습니다', async () => {
  await show({ onTerm: jest.fn() });
  expect(screen.getByLabelText('오늘은 식신이 와요.')).toBeOnTheScreen();
  expect(screen.queryByLabelText(/SIKSIN|\u2060/)).toBeNull();
});

test('누르는 자리는 그려진 칩 위에 놓이고 위아래 44까지 넓습니다', async () => {
  await show({ onTerm: jest.fn() });
  const target = screen.getByRole('button');
  expect(flatStyle(target)).toMatchObject({ left: 60, top: 4, width: 40, height: 24 });
  expect(target.props.hitSlop).toEqual({ top: 10, bottom: 10 });
});

test('줄 수에서 잘린 칩은 누를 수 없습니다', async () => {
  jest
    .spyOn(View.prototype as unknown as { measureLayout: MeasureLayout }, 'measureLayout')
    .mockImplementation((_, report) => {
      report(0, 0, 0, 0);
    });
  await show({ onTerm: jest.fn() });
  expect(flatStyle(screen.getByLabelText('식신이 뜻 보기')).pointerEvents).toBe('none');
});

test('onTerm이 없으면 용어도 일반 글자입니다', async () => {
  await show();
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.queryByTestId('term-chip', HIDDEN)).toBeNull();
});

test('빈 문장은 아무것도 그리지 않습니다', async () => {
  await show({ text: { segments: [{ text: '' }] } });
  expect(screen.toJSON()).toBeNull();
});

test('근거 진입점은 문장 끝에 줄바꿈 없이 붙고 버튼으로 읽습니다', async () => {
  const onPress = jest.fn();
  await show({ evidence: { subject: '총운', onPress } });
  await fireEvent.press(screen.getByRole('button', { name: '총운 근거 보기' }));
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(screen.getByText(/\u00A0\u2060/, { normalizer: (value) => value })).toBeOnTheScreen();
  expect(screen.getByLabelText('오늘은 식신이 와요.')).toBeOnTheScreen();
});

test('문장 끝 근거 아이콘은 글자와 같은 배율로 커집니다', async () => {
  setFontScale(1.5);
  await show({ evidence: { subject: '총운', onPress: jest.fn() } });
  const icon = screen.getByTestId('icon-bookOpenText-regular', HIDDEN);
  expect(flatStyle(icon)).toMatchObject({ width: 30, height: 30 });
});

test('바깥에서 이미 읽는 글은 숨기고 버튼만 읽습니다', async () => {
  await show({ hidesTextFromReader: true, evidence: { subject: '총운', onPress: jest.fn() } });
  expect(screen.queryByLabelText('오늘은 식신이 와요.')).toBeNull();
  expect(screen.getByRole('button', { name: '총운 근거 보기' })).toBeOnTheScreen();
});

describe('TermToken', () => {
  const showToken = (onPress = jest.fn()) =>
    render(
      <DesignHarness>
        <TermToken label="편관" onPress={onPress} />
      </DesignHarness>,
    );

  test('용어 바탕과 글자색이고 굵게 하지 않습니다', async () => {
    await showToken();
    expect(flatStyle(screen.getByTestId('term-chip'))).toMatchObject({
      backgroundColor: lightColors.termBg,
      borderRadius: radii.xs,
      paddingHorizontal: 4,
    });
    const label = within(screen.getByTestId('term-chip')).getByText(/편/);
    expect(flatStyle(label)).toMatchObject({ color: lightColors.termFg, fontSize: 12 });
  });

  test('위아래 44까지 눌립니다', async () => {
    await showToken();
    const target = screen.getByRole('button', { name: '편관 뜻 보기' });
    const { height } = { height: 44 - 2 * (target.props.hitSlop as { top: number }).top };
    expect(height).toBeGreaterThan(12);
    expect(height).toBeLessThan(20);
  });

  test('연 시트가 열린 동안 테두리를 두릅니다(V129)', async () => {
    let close = () => undefined as unknown;
    await showToken(jest.fn(() => new Promise<void>((resolve) => (close = resolve))));
    expect(screen.queryByTestId('term-open-ring')).toBeNull();
    await fireEvent.press(screen.getByRole('button'));
    expect(flatStyle(screen.getByTestId('term-open-ring'))).toMatchObject({
      borderWidth: OPEN_RING_WIDTH,
      borderColor: lightColors.actionPrimary,
    });
    await act(async () => {
      close();
      await Promise.resolve();
    });
    expect(screen.queryByTestId('term-open-ring')).toBeNull();
  });
});
