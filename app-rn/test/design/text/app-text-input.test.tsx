import { fireEvent, render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { DesignHarness, flatStyle, setFontScale } from '../../support/design-harness';

import { AppTextInput, type AppTextInputProps } from '@/design/text/app-text-input';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const show = (props: Partial<AppTextInputProps> = {}) =>
  render(
    <DesignHarness>
      <AppTextInput testID="input" type="sentenceBody" {...props} />
    </DesignHarness>,
  );
const input = () => screen.getByTestId('input');

const platform = Platform.OS;
beforeEach(() => {
  setFontScale(1);
});
afterEach(() => {
  Platform.OS = platform;
});

test('기기 글자 배율을 직접 곱하고 줄 수만큼 자리를 둡니다', async () => {
  setFontScale(2);
  await show({ multiline: true, minLines: 3 });
  expect(input().props.allowFontScaling).toBe(false);
  expect(flatStyle(input())).toMatchObject({ fontSize: 30, lineHeight: 48, minHeight: 144 });
});

test('여러 줄 칸은 글만큼 자라므로 안에서 스크롤하지 않고, 끌기를 바깥에 넘깁니다', async () => {
  await show({ multiline: true });
  expect(input().props).toMatchObject({ scrollEnabled: false, rejectResponderTermination: false });
});

test('iOS의 여러 줄 칸은 친 글을 되넘겨 높이를 다시 재게 합니다', async () => {
  Platform.OS = 'ios';
  await show({ multiline: true, defaultValue: '처음' });
  expect(input().props.value).toBe('처음');
  await fireEvent.changeText(input(), '처음\n다음');
  expect(input().props.value).toBe('처음\n다음');
});

test('Android의 칸은 처음 글만 줍니다', async () => {
  Platform.OS = 'android';
  await show({ multiline: true, defaultValue: '처음' });
  await fireEvent.changeText(input(), '처음\n다음');
  expect(input().props.value).toBeUndefined();
  expect(input().props.defaultValue).toBe('처음');
});

test('커서와 안내 글의 색', async () => {
  Platform.OS = 'ios';
  await show();
  expect(input().props).toMatchObject({
    selectionColor: colors.actionPrimary,
    placeholderTextColor: colors.textSecondary,
  });
  await screen.unmount();
  Platform.OS = 'android';
  await show();
  expect(input().props.cursorColor).toBe(colors.actionPrimary);
});

test.each(['ios', 'android'] as const)(
  '%s: 상한을 넘은 채 저장된 글은 자르지 않고, 줄이면 상한도 따라 줄어듭니다',
  async (os) => {
    Platform.OS = os;
    await show({ multiline: true, maxLength: 4, defaultValue: '👍👍👍' });
    expect(input().props.maxLength).toBe(6);
    await fireEvent.changeText(input(), '👍👍');
    expect(input().props.maxLength).toBe(4);
    await fireEvent.changeText(input(), '👍');
    expect(input().props.maxLength).toBe(4);
  },
);
