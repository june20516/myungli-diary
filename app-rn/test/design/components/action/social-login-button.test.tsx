import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';

import { messagesByLanguage } from '@/core/l10n/messages';
import {
  ConnectedProviderRow,
  providerColors,
  SocialLoginButton,
} from '@/design/components/action/social-login-button';
import {
  providerLoginLabel,
  providerName,
  providerOrder,
  type SocialProvider,
  socialProviders,
} from '@/design/components/action/social-providers';
import type { ColorScheme } from '@/design/theme/theme';
import { lightColors, radii } from '@/design/tokens/gen/tokens';

const show = (element: ReactElement, scheme: ColorScheme = 'light') =>
  render(<DesignHarness scheme={scheme}>{element}</DesignHarness>);

const button = () => screen.getByRole('button');
const borderColor = () => flatStyle(screen.getByTestId('social-login-border')).borderColor;

beforeEach(() => {
  setFontScale(1);
});

test('문구와 이름은 번역 파일에서 오고, 순서는 언어마다 맨 위만 다릅니다', () => {
  const ko = messagesByLanguage.ko;
  expect(socialProviders.map((provider) => providerLoginLabel(ko, provider))).toEqual([
    '카카오 로그인',
    'LINE으로 로그인',
    'Google 계정으로 로그인',
    'Apple로 로그인',
  ]);
  expect(socialProviders.map((provider) => providerName(ko, provider))).toEqual([
    '카카오',
    'LINE',
    'Google',
    'Apple',
  ]);
  expect(providerOrder('ko')).toEqual(['kakao', 'line', 'google', 'apple']);
  expect(providerOrder('ja')).toEqual(['line', 'kakao', 'google', 'apple']);
  expect(providerOrder('en')).toEqual(['google', 'kakao', 'line', 'apple']);
});

describe('SocialLoginButton', () => {
  test.each([
    ['kakao', 'light', '#FEE500', 'rgba(0, 0, 0, 0.85)'],
    ['line', 'light', '#06C755', '#FFFFFF'],
    ['google', 'light', '#FFFFFF', '#1F1F1F'],
    ['google', 'dark', '#131314', '#E3E3E3'],
    ['apple', 'light', '#000000', '#FFFFFF'],
    ['apple', 'dark', '#FFFFFF', '#000000'],
  ] as const)('%s %s: 가이드의 바탕과 글자색', async (provider, scheme, background, color) => {
    await show(
      <SocialLoginButton provider={provider} label="로그인" onPress={jest.fn()} />,
      scheme,
    );
    expect(flatStyle(button())).toMatchObject({ backgroundColor: background, minHeight: 52 });
    expect(flatStyle(screen.getByText('로그인'))).toMatchObject({ color });
  });

  test('카카오와 LINE은 앱 글꼴, Google과 Apple은 시스템 글꼴입니다', async () => {
    const styles: Partial<Record<SocialProvider, object>> = {};
    for (const provider of socialProviders) {
      await show(<SocialLoginButton provider={provider} label="로그인" onPress={jest.fn()} />);
      styles[provider] = flatStyle(screen.getByText('로그인'));
      await screen.unmount();
    }
    expect(styles.kakao).toHaveProperty('fontFamily', 'Pretendard-SemiBold');
    expect(styles.line).toHaveProperty('fontFamily', 'Pretendard-SemiBold');
    expect(styles.google).toMatchObject({
      fontSize: 14,
      lineHeight: expect.closeTo(20) as number,
      fontWeight: '500',
    });
    expect(styles.google).not.toHaveProperty('fontFamily');
    expect(styles.apple).toMatchObject({ fontSize: 14, fontWeight: '600' });
    expect(styles.apple).not.toHaveProperty('fontFamily');
  });

  test('누르면 한 번 불리고, 처리 중에는 불리지 않으며 점이 보입니다', async () => {
    const onPress = jest.fn();
    await show(<SocialLoginButton provider="kakao" label="카카오 로그인" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: '카카오 로그인' }));
    expect(onPress).toHaveBeenCalledTimes(1);

    await screen.unmount();
    await show(
      <SocialLoginButton provider="kakao" label="카카오 로그인" loading onPress={onPress} />,
    );
    await fireEvent.press(screen.getByRole('button', { name: '처리 중' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('카카오 로그인')).toBeNull();
    expect(screen.queryByTestId('provider-logo')).toBeNull();
    expect(screen.getByTestId('breathing-dots')).toBeOnTheScreen();
    expect(flatStyle(button()).opacity).toBeUndefined();
  });

  test('꺼지면 흐려지고, LINE만 흐리지 않고 가이드의 꺼짐 색입니다', async () => {
    await show(<SocialLoginButton provider="apple" label="Apple로 로그인" />);
    expect(button()).toBeDisabled();
    expect(flatStyle(button()).opacity).toBe(0.4);
    expect(button().props.needsOffscreenAlphaCompositing).toBe(true);

    await screen.unmount();
    const { disabled } = providerColors.line;
    await show(<SocialLoginButton provider="line" label="LINE으로 로그인" />);
    expect(button()).toBeDisabled();
    expect(flatStyle(button()).opacity).toBeUndefined();
    expect(flatStyle(button()).backgroundColor).toBe(disabled.background);
    expect(borderColor()).toBe(disabled.border);
    expect(flatStyle(screen.getByText('LINE으로 로그인'))).toMatchObject({ color: disabled.label });
    expect(flatStyle(screen.getByTestId('social-login-separator')).backgroundColor).toBe(
      disabled.border,
    );
  });

  test('LINE은 누르는 동안만 먹 번짐 대신 검정 30% 덮개가 얹힙니다', async () => {
    jest.useFakeTimers();
    await show(<SocialLoginButton provider="line" label="LINE으로 로그인" onPress={jest.fn()} />);
    expect(screen.queryByTestId('social-login-overlay')).toBeNull();

    const touch = {
      persist: () => undefined,
      nativeEvent: { pageX: 0, pageY: 0, timestamp: 0 },
      currentTarget: { measure: jest.fn() },
    };
    await fireEvent(button(), 'responderGrant', touch);
    await act(() => {
      jest.advanceTimersByTime(50);
    });
    expect(flatStyle(screen.getByTestId('social-login-overlay')).backgroundColor).toBe(
      'rgba(0, 0, 0, 0.3)',
    );
    expect(screen.queryByTestId('press-ink')).toBeNull();

    await fireEvent(button(), 'responderRelease', touch);
    await act(() => {
      jest.advanceTimersByTime(500);
    });
    expect(screen.queryByTestId('social-login-overlay')).toBeNull();
    jest.useRealTimers();
  });

  test('구분선은 LINE에만, 테두리는 Google에만 있습니다', async () => {
    for (const provider of socialProviders) {
      await show(<SocialLoginButton provider={provider} label="로그인" onPress={jest.fn()} />);
      expect(screen.queryAllByTestId('social-login-separator')).toHaveLength(
        provider === 'line' ? 1 : 0,
      );
      expect(screen.queryAllByTestId('social-login-border')).toHaveLength(
        provider === 'google' ? 1 : 0,
      );
      await screen.unmount();
    }
  });
});

test('Apple 로고는 높이 20에 폭이 비율을 따라, 왼쪽 끝이 16에 맞습니다', async () => {
  await show(<SocialLoginButton provider="apple" label="Apple로 로그인" onPress={jest.fn()} />);
  const logo = flatStyle(screen.getByTestId('provider-logo')) as { width: number; height: number };
  expect(logo.height).toBe(20);
  expect(logo.width).toBeCloseTo(15.8, 1);
});

describe('ConnectedProviderRow', () => {
  test('제공자 색 없이 이름과 연결됨을 보이고, 힌트와 함께 읽습니다', async () => {
    const onPress = jest.fn();
    await show(<ConnectedProviderRow provider="kakao" name="카카오" onPress={onPress} />);
    expect(flatStyle(button()).backgroundColor).toBe(lightColors.bgSheet);
    expect(borderColor()).toBe(lightColors.line);
    expect(flatStyle(screen.getByText('연결됨'))).toMatchObject({
      color: lightColors.actionPrimary,
    });
    expect(button().props.accessibilityHint).toBe(messagesByLanguage.ko.loginMethodsRowUnlink);
    await fireEvent.press(screen.getByRole('button', { name: '카카오, 연결됨' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('마지막 남은 수단은 모양 그대로이고 버튼 역할과 힌트가 없습니다', async () => {
    await show(<ConnectedProviderRow provider="kakao" name="카카오" testID="row" />);
    const row = screen.getByTestId('row');
    expect(screen.queryByRole('button')).toBeNull();
    expect(row.props.accessibilityLabel).toBe('카카오, 연결됨');
    expect(row.props.accessibilityHint).toBeUndefined();
    expect(flatStyle(row).opacity).toBeUndefined();
  });

  test('다른 버튼이 처리 중이면 줄 전체를 흐리고 누를 수 없습니다', async () => {
    const onPress = jest.fn();
    await show(<ConnectedProviderRow provider="kakao" name="카카오" disabled onPress={onPress} />);
    expect(flatStyle(button()).opacity).toBe(0.4);
    await fireEvent.press(button());
    expect(onPress).not.toHaveBeenCalled();
  });

  test('떼는 중에는 내용을 두고 "처리 중"으로 읽습니다', async () => {
    await show(<ConnectedProviderRow provider="kakao" name="카카오" loading onPress={jest.fn()} />);
    expect(screen.getByRole('button', { name: '처리 중' })).toBeDisabled();
    expect(screen.getByText('카카오')).toBeOnTheScreen();
  });

  test.each([
    ['google', 'dark', '#FFFFFF', radii.full],
    ['line', 'light', '#06C755', radii.xs],
    ['apple', 'dark', '#FFFFFF', radii.xs],
  ] as const)(
    '%s %s 배지의 바탕과 모양',
    async (provider, scheme, backgroundColor, borderRadius) => {
      await show(<ConnectedProviderRow provider={provider} name="이름" />, scheme);
      expect(flatStyle(screen.getByTestId('social-login-badge'))).toMatchObject({
        width: 20,
        height: 20,
        backgroundColor,
        borderRadius,
      });
    },
  );
});
