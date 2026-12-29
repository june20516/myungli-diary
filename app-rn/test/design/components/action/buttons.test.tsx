import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';

import type { AppLanguage } from '@/core/l10n/messages';
import { ButtonPair } from '@/design/components/action/button-pair';
import { PrimaryButton } from '@/design/components/action/primary-button';
import { ShareButton } from '@/design/components/action/share-button';
import { AppText } from '@/design/text/app-text';
import { lightColors } from '@/design/tokens/gen/tokens';

const show = (element: ReactElement, language: AppLanguage = 'ko') =>
  render(<DesignHarness language={language}>{element}</DesignHarness>);

const HIDDEN = { includeHiddenElements: true };
const button = () => screen.getByRole('button');

beforeEach(() => {
  setFontScale(1);
});

describe('PrimaryButton', () => {
  test('누르면 onPress가 한 번 불립니다', async () => {
    const onPress = jest.fn();
    await show(<PrimaryButton label="다음" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: '다음' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test.each([
    ['filled', lightColors.actionPrimary, lightColors.actionOnPrimary],
    ['quiet', undefined, lightColors.actionPrimary],
    ['destructive', lightColors.textPrimary, lightColors.bgSheet],
  ] as const)('%s: 바탕과 글자색, 높이 52', async (variant, background, color) => {
    await show(<PrimaryButton label="다음" variant={variant} onPress={jest.fn()} />);
    expect(flatStyle(button())).toMatchObject({ minHeight: 52, paddingHorizontal: 20 });
    expect(flatStyle(button()).backgroundColor).toBe(background);
    expect(flatStyle(screen.getByText('다음'))).toMatchObject({ color });
  });

  test.each([
    ['filled', lightColors.disabledBg],
    ['quiet', undefined],
    ['destructive', lightColors.disabledBg],
  ] as const)('%s: 꺼지면 꺼짐 색이고 누를 수 없습니다', async (variant, background) => {
    await show(<PrimaryButton label="다음" variant={variant} labelColor="#123456" />);
    expect(button()).toBeDisabled();
    expect(flatStyle(button()).backgroundColor).toBe(background);
    expect(flatStyle(screen.getByText('다음'))).toMatchObject({ color: lightColors.disabledFg });
  });

  test('처리 중에는 글자와 아이콘 대신 점이 보이고, 눌러도 불리지 않으며, "처리 중"으로 읽습니다', async () => {
    const onPress = jest.fn();
    await show(<PrimaryButton label="다음" leadingIcon="pencilSimple" loading onPress={onPress} />);
    await fireEvent.press(button());
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.queryByText('다음')).toBeNull();
    expect(screen.queryByTestId('icon-pencilSimple-regular', HIDDEN)).toBeNull();
    expect(screen.getByTestId('breathing-dots')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: '처리 중' })).toBeDisabled();
    // 꺼짐과 달리 바탕은 그대로입니다.
    expect(flatStyle(button()).backgroundColor).toBe(lightColors.actionPrimary);
  });

  test('처리 중에 읽는 말은 언어를 따르고 바꿀 수 있습니다', async () => {
    await show(<PrimaryButton label="Next" loading onPress={jest.fn()} />, 'en');
    expect(button().props.accessibilityLabel).toMatch(/^[A-Za-z ]+$/);

    await screen.unmount();
    await show(<PrimaryButton label="열기" loading busyLabel="확인 중" onPress={jest.fn()} />);
    expect(screen.getByRole('button', { name: '확인 중' })).toBeOnTheScreen();
  });

  test('앞 아이콘은 Regular, 글자 옆 단계(16), 글자색이고 글자 배율을 따릅니다', async () => {
    setFontScale(2);
    await show(
      <PrimaryButton label="날짜 고르기" leadingIcon="pencilSimple" onPress={jest.fn()} />,
    );
    const icon = screen.getByTestId('icon-pencilSimple-regular', HIDDEN);
    expect(flatStyle(icon)).toMatchObject({ width: 32, height: 32 });
    expect(screen.getByRole('button', { name: '날짜 고르기' })).toBeOnTheScreen();
  });

  test('경고 표시는 destructive에만 있고 끌 수 있습니다', async () => {
    const caution = () => screen.queryByTestId('icon-warningCircle-fill', HIDDEN);
    await show(<PrimaryButton label="지우기" variant="destructive" onPress={jest.fn()} />);
    expect(caution()).not.toBeNull();

    await screen.unmount();
    await show(
      <PrimaryButton
        label="지우기"
        variant="destructive"
        showCaution={false}
        onPress={jest.fn()}
      />,
    );
    expect(caution()).toBeNull();

    await screen.unmount();
    await show(<PrimaryButton label="다음" onPress={jest.fn()} />);
    expect(caution()).toBeNull();
  });

  test('확인 창 안 크기는 높이 44, 좌우 12입니다', async () => {
    await show(<PrimaryButton label="확인" compact onPress={jest.fn()} />);
    expect(flatStyle(button())).toMatchObject({ minHeight: 44, paddingHorizontal: 12 });
  });

  test('글자는 한 줄이고 넘치면 말줄임입니다', async () => {
    await show(<PrimaryButton label="아주 아주 긴 버튼 글자가 들어갑니다" onPress={jest.fn()} />);
    expect(screen.getByText(/아주/).props).toMatchObject({ numberOfLines: 1 });
    expect(screen.getByText(/아주/).props.ellipsizeMode ?? 'tail').toBe('tail');
  });
});

test('ButtonPair: 주 버튼이 위, 조용한 버튼이 아래, 사이 8입니다', async () => {
  await show(
    <ButtonPair
      quiet={<AppText type="labelLg">아래</AppText>}
      filled={<AppText type="labelLg">위</AppText>}
    />,
  );
  const [first, second] = screen.getAllByText(/위|아래/);
  expect(first).toHaveTextContent('위');
  expect(second).toHaveTextContent('아래');
  expect(flatStyle(screen.getByTestId('button-pair')).gap).toBe(8);
});

describe('ShareButton', () => {
  test('soft: status 색 바탕에 글자가 보이고, 높이 36에 누르는 자리는 44입니다', async () => {
    const onPress = jest.fn();
    await show(<ShareButton variant="soft" label="공유" onPress={onPress} testID="share" />);
    expect(flatStyle(screen.getByTestId('share'))).toMatchObject({
      minHeight: 36,
      backgroundColor: lightColors.statusBg,
    });
    expect(screen.getByTestId('share').props.hitSlop).toEqual({ top: 4, bottom: 4 });
    await fireEvent.press(screen.getByText('공유'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('icon: 글자 없이 44 정사각이고 라벨은 스크린리더만 읽습니다', async () => {
    const onPress = jest.fn();
    await show(<ShareButton variant="icon" label="공유" onPress={onPress} />);
    expect(screen.queryByText('공유')).toBeNull();
    expect(flatStyle(button())).toMatchObject({ width: 44, height: 44 });
    await fireEvent.press(screen.getByRole('button', { name: '공유' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
