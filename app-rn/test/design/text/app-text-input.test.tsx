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
  expect(flatStyle(input())).toMatchObject({
    fontSize: 30,
    lineHeight: expect.closeTo(48) as number,
    minHeight: 144,
  });
});

test('여러 줄 칸은 글만큼 자라므로 안에서 스크롤하지 않고, 끌기를 바깥에 넘깁니다', async () => {
  await show({ multiline: true });
  expect(input().props).toMatchObject({ scrollEnabled: false, rejectResponderTermination: false });
});

test.each(['ios', 'android'] as const)('%s의 여러 줄 칸은 친 글을 되넘깁니다', async (os) => {
  Platform.OS = os;
  await show({ multiline: true, defaultValue: '처음' });
  expect(input().props.value).toBe('처음');
  await fireEvent.changeText(input(), '처음\n다음');
  expect(input().props.value).toBe('처음\n다음');
});

test('한 줄 칸은 처음 글만 줍니다', async () => {
  await show({ defaultValue: '처음' });
  await fireEvent.changeText(input(), '다음');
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
  expect(input()).toHaveProp('cursorColor', colors.actionPrimary);
  expect(input()).toHaveProp('selectionHandleColor', colors.actionPrimary);
  expect(input()).toHaveProp('selectionColor', `${colors.actionPrimary}66`);
});

describe('글자 수 상한', () => {
  test('Android: 상한을 넘은 채 저장된 글은 자르지 않고, 줄이면 상한도 따라 줄어듭니다', async () => {
    Platform.OS = 'android';
    await show({ multiline: true, maxLength: 4, defaultValue: '👍👍👍' });
    expect(input().props.maxLength).toBe(6);
    await fireEvent.changeText(input(), '👍👍');
    expect(input().props.maxLength).toBe(4);
    await fireEvent.changeText(input(), '👍');
    expect(input().props.maxLength).toBe(4);
  });

  describe('iOS', () => {
    const onChangeText = jest.fn();
    const change = async (...texts: string[]) => {
      onChangeText.mockClear();
      for (const text of texts) await fireEvent.changeText(input(), text);
      return onChangeText.mock.calls.flat() as string[];
    };
    beforeEach(() => {
      Platform.OS = 'ios';
    });

    test('네이티브 상한을 걸지 않아 마지막 글자를 끝까지 조합합니다', async () => {
      await show({ multiline: true, maxLength: 2, onChangeText });
      expect(input().props.maxLength).toBeUndefined();
      expect(await change('나ㄱ', '나가', '나각')).toEqual(['나ㄱ', '나가', '나각']);
    });

    test('이미 상한이면 더 친 글을 버리고 앞의 글을 지킵니다', async () => {
      await show({ multiline: true, maxLength: 2, defaultValue: '나각', onChangeText });
      expect(await change('나가가')).toEqual(['나각']);
      expect(input().props.value).toBe('나각');
    });

    test('붙여 넣은 글은 상한까지 자르고, 이모지를 반으로 나누지 않습니다', async () => {
      await show({ multiline: true, maxLength: 4, onChangeText });
      expect(await change('가나다라마')).toEqual(['가나다라']);
      await screen.unmount();
      await show({ multiline: true, maxLength: 4, onChangeText });
      expect(await change('가나다👍')).toEqual(['가나다']);
    });

    test('상한을 넘은 채 저장된 글은 줄일 수 있습니다', async () => {
      await show({ multiline: true, maxLength: 4, defaultValue: '가나다라마바', onChangeText });
      expect(input().props.value).toBe('가나다라마바');
      expect(await change('가나다라마')).toEqual(['가나다라마']);
    });
  });
});

test.each([false, true])('첫 글자를 대문자로 바꾸지 않습니다(여러 줄 %s)', async (multiline) => {
  await show({ multiline });
  expect(input().props.autoCapitalize).toBe('none');
});

test.each([false, true])('맞춤법을 검사하지 않습니다(여러 줄 %s)', async (multiline) => {
  await show({ multiline });
  expect(input().props.spellCheck).toBe(false);
});
