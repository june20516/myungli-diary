import { render, screen } from '@testing-library/react-native';
import { type StyleProp, StyleSheet, Text, type TextStyle } from 'react-native';

import type { AppLanguage } from '@/core/l10n/messages';
import { LanguageProvider } from '@/core/l10n/messages-context';
import { AppText, type AppTextProps } from '@/design/text/app-text';
import { ThemeProvider } from '@/design/theme/theme';
import { koType, lightColors } from '@/design/tokens/gen/tokens';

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

test('크기를 바꾸면 줄 높이도 토큰의 비율로 바뀝니다', async () => {
  const { fontSize, lineHeight } = koType.labelMd;
  await renderText({ type: 'labelMd', size: fontSize * 2, children: '나' });

  expect(styleOf('text')).toMatchObject({ fontSize: fontSize * 2, lineHeight: lineHeight * 2 });
});

test('줄 높이가 글자보다 낮으면 배치는 그대로 두고 그릴 자리만 넓힙니다', async () => {
  await renderText({ type: 'hanjaPillar', children: '罡' });

  const { paddingVertical, marginVertical } = styleOf('text');
  expect(paddingVertical).toBeGreaterThan(0);
  expect(marginVertical).toBe(-Number(paddingVertical));
});
