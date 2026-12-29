import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import type { components } from '@/core/api/gen/schema';
import { resolveAppLocale, supportedLanguageOf } from '@/core/l10n/app-locale';
import { messagesByLanguage } from '@/core/l10n/messages';
import { LanguageProvider, useMessages } from '@/core/l10n/messages-context';

const device = (languageCode: string, languageRegionCode: string | null = null) => ({
  languageCode,
  languageRegionCode,
});

test.each([
  ['ko', 'ko'],
  ['ja', 'ja'],
  ['en', 'en'],
  ['fr', 'en'],
])('프로필이 없으면 기기 언어입니다: %s → %s', (deviceLanguage, expected) => {
  expect(resolveAppLocale(device(deviceLanguage), null).language).toBe(expected);
});

test('프로필 언어가 기기 언어보다 앞서고, 지역은 기기 값을 따릅니다(A60)', () => {
  expect(resolveAppLocale(device('ko', 'KR'), 'en')).toEqual({
    language: 'en',
    isKoreaRegion: true,
  });
});

test('이 앱이 모르는 프로필 언어는 영어입니다(A78)', () => {
  const unknown = 'fr' as components['schemas']['Language'];

  expect(resolveAppLocale(device('ko', 'KR'), unknown).language).toBe('en');
  expect(supportedLanguageOf(unknown)).toBe('en');
});

test('지역이 한국일 때만 한국 지역입니다(D29, D58)', () => {
  expect(resolveAppLocale(device('en', 'KR'), null).isKoreaRegion).toBe(true);
  expect(resolveAppLocale(device('ko', 'US'), null).isKoreaRegion).toBe(false);
  expect(resolveAppLocale(device('ko'), null).isKoreaRegion).toBe(false);
});

test('기기 언어 목록이 비어 있으면 영어입니다', () => {
  expect(resolveAppLocale(undefined, null)).toEqual({ language: 'en', isKoreaRegion: false });
});

test('화면은 LanguageProvider가 정한 언어의 문구를 씁니다', async () => {
  const Retry = () => <Text>{useMessages().actionRetry}</Text>;

  await render(
    <LanguageProvider language="ja">
      <Retry />
    </LanguageProvider>,
  );

  expect(screen.getByText(messagesByLanguage.ja.actionRetry)).toBeOnTheScreen();
});
