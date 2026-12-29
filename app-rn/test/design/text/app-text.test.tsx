import { render, screen } from '@testing-library/react-native';
import { type StyleProp, StyleSheet, Text, type TextStyle, View } from 'react-native';

import { setFontScale } from '../../support/design-harness';

import type { AppLanguage } from '@/core/l10n/messages';
import { LanguageProvider } from '@/core/l10n/messages-context';
import { AppText, type AppTextProps } from '@/design/text/app-text';
import { LineBox } from '@/design/text/line-box';
import { ThemeProvider } from '@/design/theme/theme';
import { koType, lightColors } from '@/design/tokens/gen/tokens';

beforeEach(() => {
  setFontScale(1);
});

const renderText = (props: AppTextProps, language: AppLanguage = 'ko') =>
  render(
    <LanguageProvider language={language}>
      <ThemeProvider scheme="light">
        <AppText testID="text" {...props} />
      </ThemeProvider>
    </LanguageProvider>,
  );

const flatten = (style: unknown): TextStyle =>
  StyleSheet.flatten(style as StyleProp<TextStyle>) ?? {};

const styleOf = (testID: string) => flatten(screen.getByTestId(testID).props.style);

/** 안쪽 `Text`로 감싼 구간의 글과 글꼴. */
const wrappedRuns = () =>
  screen
    .getByTestId('text')
    .children.filter((child) => typeof child !== 'string')
    .map(({ props, children }) => [children[0], flatten(props.style).fontFamily]);

test('토큰의 크기, 자간, 줄 높이와 굵기별 글꼴 이름으로 그립니다', async () => {
  await renderText({ type: 'labelLg', children: '확인' });

  expect(styleOf('text')).toMatchObject({
    fontFamily: 'Pretendard-SemiBold',
    color: lightColors.textPrimary,
    includeFontPadding: false,
  });
  expect(styleOf('text')).not.toHaveProperty('fontWeight');
});

test('굵기와 색을 바꿀 수 있고, 없는 굵기는 가진 굵기로 그립니다', async () => {
  await renderText({ type: 'bodyUi', weight: '700', color: 'red', children: '확인' });
  expect(styleOf('text')).toMatchObject({ fontFamily: 'Pretendard-Bold', color: 'red' });

  await screen.unmount();
  await renderText({ type: 'sentenceBody', weight: '700', children: '문장' });
  expect(styleOf('text').fontFamily).toBe('GowunDodum-Regular');
});

test('일본어는 일본어 글꼴로 그리고, 없는 한자만 대체 글꼴로 감쌉니다', async () => {
  await renderText({ type: 'sentenceBody', children: '魁罡の日' }, 'ja');

  expect(styleOf('text').fontFamily).toBe('ZenMaruGothic-Regular');
  expect(wrappedRuns()).toEqual([['罡', 'MyungliHanjaSupplement-Regular']]);
});

test('한국어와 영어 문장의 한자는 hanjaFallback을 준 자리에서만 한자 글꼴로 그립니다', async () => {
  await renderText({ type: 'sentenceBody', children: '괴강 魁罡' });
  expect(wrappedRuns()).toEqual([]);

  await screen.unmount();
  await renderText({ type: 'bodyUi', weight: '600', hanjaFallback: true, children: '魁罡' }, 'en');
  expect(wrappedRuns()).toEqual([
    ['魁', 'PretendardJP-SemiBold'],
    ['罡', 'MyungliHanjaSupplement-SemiBold'],
  ]);
});

test('어절을 이어도 읽는 이름은 원문이고, 자간이 있으면 결합자의 자간을 뺍니다', async () => {
  await renderText({ type: 'sentenceBody', keepAll: true, children: ['오늘 ', '하루'] });
  expect(screen.getByLabelText('오늘 하루')).toHaveTextContent('오\u2060늘 하\u2060루');
  expect(wrappedRuns()).toEqual([]);

  await screen.unmount();
  await renderText({ type: 'bodyUi', keepAll: true, children: '오늘' });
  expect(screen.getByTestId('text').children).toHaveLength(3);
  expect(flatten(screen.getByText('\u2060').props.style).letterSpacing).toBe(0);
});

test('요소로 시작하는 글은 앞에 폭이 없는 글자를 두어 iOS에서 줄 높이를 지킵니다', async () => {
  const inner = (
    <LineBox key="inner" type="sentenceBody">
      <View />
    </LineBox>
  );
  await renderText({ type: 'sentenceBody', children: [inner, ' 뒤'] });
  expect(wrappedRuns()[0]).toEqual(['\u2060', 'Pretendard-Regular']);

  await screen.unmount();
  await renderText({ type: 'sentenceBody', children: ['앞 ', inner] });
  expect(screen.getByTestId('text').children[0]).toBe('앞 ');
});

test('안에 넣은 요소는 그대로 둡니다', async () => {
  await renderText({
    type: 'sentenceBody',
    children: [
      '앞 ',
      <Text key="inner" testID="inner">
        {'가운데'}
      </Text>,
      ' 뒤',
    ],
  });

  expect(screen.getByTestId('inner')).toHaveTextContent('가운데');
  expect(screen.getByTestId('text')).toHaveTextContent('앞 가운데 뒤');
});

test('크기를 바꾸면 줄 높이도 토큰의 비율로 바뀌고 정수로 반올림합니다', async () => {
  const { fontSize, lineHeight } = koType.labelMd;
  await renderText({ type: 'labelMd', size: fontSize * 2, children: '나' });

  expect(styleOf('text')).toMatchObject({
    fontSize: fontSize * 2,
    lineHeight: expect.closeTo(Math.round(lineHeight * 2)) as number,
  });
});

test('기기 글자 설정은 크기와 줄 높이에만 곱하고 자간은 그대로입니다', async () => {
  setFontScale(2);
  const { fontSize, lineHeight, letterSpacing } = koType.bodyUi;
  await renderText({ type: 'bodyUi', children: '오늘' });
  expect(styleOf('text')).toMatchObject({
    fontSize: fontSize * 2,
    lineHeight: expect.closeTo(lineHeight * 2) as number,
    letterSpacing,
  });
  expect(screen.getByTestId('text').props.allowFontScaling).toBe(false);

  await screen.unmount();
  await renderText({ type: 'bodyUi', scalesWithText: false, children: '오늘' });
  expect(styleOf('text')).toMatchObject({
    fontSize,
    lineHeight: expect.closeTo(lineHeight) as number,
  });
});

test('다른 글꼴로 감싼 구간도 RN의 배율을 쓰지 않습니다', async () => {
  await renderText({ type: 'sentenceBody', hanjaFallback: true, children: '괴강 魁罡' });
  const scaling = screen
    .getByTestId('text')
    .children.flatMap((child) =>
      typeof child === 'string' ? [] : [child.props.allowFontScaling as unknown],
    );
  expect(scaling).not.toHaveLength(0);
  expect(new Set(scaling)).toEqual(new Set([false]));
});

test('줄 높이가 글자보다 낮으면 배치는 그대로 두고 그릴 자리만 넓힙니다', async () => {
  await renderText({ type: 'hanjaPillar', children: '罡' });

  const room = Number(styleOf('text').paddingVertical);
  expect(room).toBeGreaterThan(0);
  expect(styleOf('text')).toMatchObject({ marginTop: -room, marginBottom: -room });
});

test('부르는 쪽이 준 바깥 여백에서도 넓힌 자리를 뺍니다', async () => {
  await renderText({
    type: 'hanjaPillar',
    style: { marginVertical: 10, marginTop: 24 },
    children: '甲',
  });
  const room = Number(styleOf('text').paddingVertical);
  expect(styleOf('text')).toMatchObject({ marginTop: 24 - room, marginBottom: 10 - room });
});
