import { act, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { DesignHarness, flatStyle, setFontScale } from '../../support/design-harness';

import { SocialLoginButton } from '@/design/components/action/social-login-button';
import { AppText, INVISIBLE_TEXT, TextSpan } from '@/design/text/app-text';
import { BoldTextProvider } from '@/design/text/bold-text';

let setBoldText: (enabled: boolean) => void;

beforeEach(() => {
  setFontScale(1);
  jest.spyOn(AccessibilityInfo, 'isBoldTextEnabled').mockResolvedValue(false);
  jest
    .spyOn(AccessibilityInfo, 'addEventListener')
    .mockImplementation((_: string, listener: (enabled: boolean) => void) => {
      setBoldText = listener;
      return { remove: jest.fn() };
    });
});

const styleOf = (text: string) => flatStyle(screen.getByText(text)) as Record<string, unknown>;

test('볼드체 텍스트를 켜면 모든 글을 굵게 그립니다', async () => {
  await render(
    <DesignHarness>
      <BoldTextProvider>
        <AppText type="bodyUi">화면 글</AppText>
        <SocialLoginButton provider="apple" label="Apple로 로그인" />
      </BoldTextProvider>
    </DesignHarness>,
  );
  expect(styleOf('화면 글').fontFamily).toBe('Pretendard-Regular');
  await act(() => {
    setBoldText(true);
  });
  expect(styleOf('화면 글').fontFamily).toBe('Pretendard-Bold');
  expect(styleOf('Apple로 로그인').fontWeight).toBe('700');
});

test('굵은 글꼴이 없으면 획을 글자색으로 두껍게 그립니다', async () => {
  await render(
    <DesignHarness>
      <BoldTextProvider>
        <AppText type="sentenceBody" color="black" hanjaFallback>
          {'문장 比'}
          <TextSpan color="green">용어</TextSpan>
        </AppText>
      </BoldTextProvider>
    </DesignHarness>,
  );
  expect(styleOf('용어').textShadowColor).toBeUndefined();
  await act(() => {
    setBoldText(true);
  });
  expect(styleOf('용어')).toMatchObject({
    fontFamily: 'GowunDodum-Regular',
    color: 'green',
    textShadowColor: 'green',
  });
  // 굵은 글꼴이 있는 한자에는 두껍게 그린 획이 이어지지 않습니다.
  expect(styleOf('比')).toMatchObject({ textShadowColor: INVISIBLE_TEXT });
  expect(styleOf('比').fontFamily).toMatch(/-Bold$/);
});
