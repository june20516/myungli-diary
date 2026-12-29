import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';

import {
  LockedSentence,
  SentenceBlock,
  type SentenceBlockProps,
  SentenceSkeleton,
} from '@/design/components/sentence/sentence-block';
import type { MotionPrefs } from '@/design/interaction/motion-prefs';
import { lightColors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const text = { segments: [{ text: '오늘은 ' }, { text: '식신', term: 'k' }, { text: '이 와요.' }] };
const plain = { segments: [{ text: '편안한 하루예요.' }] };

const draw = (children: ReactNode, prefs: Partial<MotionPrefs> = {}) =>
  render(<DesignHarness prefs={prefs}>{children}</DesignHarness>);
const show = (props: Partial<SentenceBlockProps>, prefs?: Partial<MotionPrefs>) =>
  draw(<SentenceBlock variant="body" text={text} {...props} />, prefs);
const chip = () => screen.queryByRole('button', { name: '식신이 뜻 보기' });

beforeEach(() => {
  setFontScale(1);
});

test('preview는 14.5 두 줄 말줄임이고 card와 body는 줄 수 제한이 없습니다', async () => {
  await show({ variant: 'preview', text: plain });
  const preview = screen.getByLabelText('편안한 하루예요.');
  expect(preview.props.numberOfLines).toBe(2);
  expect(flatStyle(preview)).toMatchObject({ fontSize: 14.5 });
  for (const variant of ['card', 'body'] as const) {
    await screen.unmount();
    await show({ variant, text: plain });
    expect(screen.getByLabelText('편안한 하루예요.').props.numberOfLines).toBeUndefined();
  }
});

test('슬롯 id가 testID로 붙고, 글자색과 줄 수를 바꿀 수 있습니다', async () => {
  await show({
    text: plain,
    slotId: 'today.fortune.body',
    color: lightColors.textSecondary,
    maxLines: 1,
  });
  expect(screen.getByTestId('today.fortune.body')).toBeOnTheScreen();
  const sentence = screen.getByLabelText('편안한 하루예요.');
  expect(sentence.props.numberOfLines).toBe(1);
  expect(flatStyle(sentence)).toMatchObject({ color: lightColors.textSecondary });
});

describe('용어 표시(V28)', () => {
  const onTerm = jest.fn();

  test.each([
    ['term-token을 쓰는 화면의 슬롯', { slotId: 'today.fortune.body' }, true],
    ['term-token이 없는 화면의 슬롯', { slotId: 'evidence-sheet.basis.body' }, false],
    ['슬롯이 없는 문장', {}, false],
    ['슬롯이 없어도 켠 문장', { showsTerms: true }, true],
    ['쓰는 화면이라도 끈 문장', { slotId: 'today.fortune.body', showsTerms: false }, false],
    ['미리보기', { variant: 'preview', slotId: 'today.fortune.body' }, false],
  ] as const)('%s', async (_, props, isChip) => {
    await show({ ...props, onTerm });
    expect(chip() !== null).toBe(isChip);
  });

  test('칩으로 그릴 용어가 있는데 onTerm이 없으면 개발 중에 드러납니다', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(show({ slotId: 'today.fortune.body' })).rejects.toThrow('onTerm');
  });

  test('용어가 없는 문장에는 onTerm이 필요 없습니다', async () => {
    await show({ slotId: 'today.fortune.body', text: plain });
    expect(screen.getByLabelText('편안한 하루예요.')).toBeOnTheScreen();
  });
});

describe('볼 수 있게 된 문장', () => {
  test('반짝임 대상이고 세로선은 없습니다', async () => {
    await show({ isUnlocked: true, text: plain });
    expect(screen.queryByTestId('unlock-mark-rule', HIDDEN)).toBeNull();
  });

  test('동작 줄이기면 왼쪽 세로선만 둡니다', async () => {
    await show({ isUnlocked: true, text: plain }, { reduceMotion: true });
    expect(screen.getByTestId('unlock-mark-rule', HIDDEN)).toBeOnTheScreen();
  });
});

describe('LockedSentence', () => {
  test('구역 이름과 앞부분, 잠김을 읽고 열기는 링크입니다', async () => {
    const onOpen = jest.fn();
    await draw(
      <LockedSentence
        lead={{ segments: [{ text: '일간이 약해' }] }}
        onOpen={onOpen}
        slotId="saju-chart.yongsin.basis"
      />,
    );
    expect(screen.getByLabelText('용신 판정 근거, 일간이 약해, 잠김')).toBeOnTheScreen();
    expect(screen.getByTestId('evidence-sheet.a11y.locked')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('link', { name: '열기' }));
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('icon-lockSimple-regular', HIDDEN)).toBeOnTheScreen();
  });

  test('여는 동작이 없으면 열기를 그리지 않습니다', async () => {
    await draw(<LockedSentence />);
    expect(screen.queryByRole('link')).toBeNull();
  });
});

test.each([
  ['card', 2],
  ['body', 3],
  ['preview', 2],
] as const)('%s의 뼈는 %d줄입니다', async (variant, lines) => {
  await draw(<SentenceSkeleton variant={variant} />);
  expect(screen.getAllByTestId('skeleton-bone', HIDDEN)).toHaveLength(lines);
});
