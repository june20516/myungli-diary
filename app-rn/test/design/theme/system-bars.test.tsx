import { render } from '@testing-library/react-native';

import { LanguageProvider } from '@/core/l10n/messages-context';
import { SystemBars } from '@/design/theme/system-bars';
import { ThemeProvider } from '@/design/theme/theme';

const mockStatusBar = jest.fn();
const mockNavigationBar = jest.fn();
jest.mock('expo-status-bar', () => ({
  StatusBar: (props: object) => {
    mockStatusBar(props);
    return null;
  },
}));
jest.mock('expo-navigation-bar', () => ({
  NavigationBar: (props: object) => {
    mockNavigationBar(props);
    return null;
  },
}));

test.each([
  ['light', 'dark'],
  ['dark', 'light'],
] as const)('%s 모드에서 두 시스템 바의 아이콘은 %s입니다', async (scheme, style) => {
  await render(
    <LanguageProvider language="ko">
      <ThemeProvider scheme={scheme}>
        <SystemBars />
      </ThemeProvider>
    </LanguageProvider>,
  );
  expect(mockStatusBar).toHaveBeenLastCalledWith({ style });
  expect(mockNavigationBar).toHaveBeenLastCalledWith({ style });
});
