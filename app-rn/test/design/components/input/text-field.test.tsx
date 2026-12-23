import { fireEvent, render, screen } from '@testing-library/react-native';
import { type ComponentProps, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import {
  advanceTime,
  animatedStyle,
  DesignHarness,
  flatStyle,
  setFontScale,
} from '../../../support/design-harness';

import { TextField, type TextFieldProps } from '@/design/components/input/text-field';
import { patterns } from '@/design/interaction/patterns';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const onChangeText = jest.fn();

type Options = Omit<Partial<TextFieldProps>, 'onChangeText'>;

/** 친 글을 갖는 화면. */
function Host({ value: initial = '', ...props }: Options) {
  const [value, setValue] = useState(initial);
  return (
    <TextField
      {...({ label: '호칭', ...props } as ComponentProps<typeof TextField>)}
      value={value}
      onChangeText={(text) => {
        onChangeText(text);
        setValue(text);
      }}
    />
  );
}

const show = (props: Options = {}) =>
  render(
    <DesignHarness>
      <Host {...props} />
    </DesignHarness>,
  );
const input = (name = '호칭') => screen.getByLabelText(name);
const container = () => screen.getByTestId('text-field');
const border = () => screen.getByTestId('text-field-border');
const clear = () => screen.queryByRole('button', { name: '지우기' });
const focus = async () => {
  await fireEvent(input(), 'focus');
  await advanceTime(patterns.focusRing.duration + 50);
};

beforeEach(() => {
  jest.useFakeTimers();
  setFontScale(1);
  onChangeText.mockClear();
});
afterEach(() => {
  jest.useRealTimers();
});

describe('테두리와 바탕', () => {
  test('평소는 1px, 초점이 오면 2px이고 바탕은 그대로입니다', async () => {
    await show();
    expect(animatedStyle(border()).borderWidth).toBe(1);
    expect(flatStyle(container())).toMatchObject({
      minHeight: 52,
      paddingLeft: 16,
      backgroundColor: colors.bgSheet,
    });
    await focus();
    expect(animatedStyle(border()).borderWidth).toBe(2);
    expect(flatStyle(container()).backgroundColor).toBe(colors.bgSheet);
    await fireEvent(input(), 'blur');
    await advanceTime(patterns.focusRing.duration + 50);
    expect(animatedStyle(border()).borderWidth).toBe(1);
  });

  test('오류면 본문색 2px입니다', async () => {
    await show({ hasError: true });
    expect(flatStyle(border())).toMatchObject({ borderWidth: 2, borderColor: colors.textPrimary });
  });

  test('쓸 수 없으면 색을 빼고 입력을 막습니다', async () => {
    await show({ value: '봄', isDisabled: true });
    expect(flatStyle(container()).backgroundColor).toBe(colors.disabledBg);
    expect(flatStyle(input())).toMatchObject({ color: colors.disabledFg });
    expect(input().props.editable).toBe(false);
    expect(input().props.accessibilityState).toEqual({ disabled: true });
  });
});

describe('지우기', () => {
  test('글자와 초점이 모두 있을 때만 보이고, 누르면 비웁니다', async () => {
    await show();
    await focus();
    expect(clear()).toBeNull();
    await fireEvent.changeText(input(), '봄');
    const button = screen.getByRole('button', { name: '지우기' });
    expect(flatStyle(button)).toMatchObject({ width: 48, height: 48 });
    await fireEvent.press(button);
    expect(onChangeText).toHaveBeenLastCalledWith('');
    expect(input().props.value).toBe('');
    expect(clear()).toBeNull();
  });

  test('초점을 잃으면 사라집니다', async () => {
    await show({ value: '봄' });
    expect(clear()).toBeNull();
    await focus();
    expect(clear()).not.toBeNull();
    await fireEvent(input(), 'blur');
    expect(clear()).toBeNull();
  });
});

describe('글자 수', () => {
  test('상한을 넘게 붙여 넣으면 자르고, 닿으면 더 치지 못하게 합니다', async () => {
    await show({ maxLength: 4 });
    await fireEvent.changeText(input(), '가나다라마바');
    expect(onChangeText).toHaveBeenLastCalledWith('가나다라');
    expect(screen.getByText('4/4')).toBeOnTheScreen();
    await fireEvent.changeText(input(), '가나다라마');
    expect(onChangeText).toHaveBeenLastCalledWith('가나다라');
  });

  test('눈에 보이는 글자를 셉니다', async () => {
    await show({ maxLength: 2 });
    await fireEvent.changeText(input(), '👨‍👩‍👧가나');
    expect(onChangeText).toHaveBeenLastCalledWith('👨‍👩‍👧가');
    expect(screen.getByText('2/2')).toBeOnTheScreen();
  });

  test('이미 상한을 넘은 글은 자르지 않고 줄일 수 있습니다', async () => {
    await show({ value: '가나다라', maxLength: 2 });
    expect(input().props.value).toBe('가나다라');
    await fireEvent.changeText(input(), '가나다');
    expect(onChangeText).toHaveBeenLastCalledWith('가나다');
  });

  test('"10자 중 2자"로 읽습니다', async () => {
    await show({ value: '봄이', maxLength: 10 });
    expect(screen.getByLabelText('10자 중 2자')).toHaveTextContent('2/10');
  });
});

describe('이름과 오류', () => {
  test('이름을 보이면 칸 위에 두고, 스크린리더는 칸에서만 읽습니다', async () => {
    await show({ showsLabel: true });
    const label = screen.getByText('호칭', HIDDEN);
    expect(label.props.numberOfLines).toBe(1);
    expect(flatStyle(label)).toMatchObject({ marginBottom: 8, color: colors.textPrimary });
    expect(screen.queryByText('호칭')).toBeNull();
  });

  test('오류 문구는 칸 아래에 보이고 상태 알림으로 읽힙니다', async () => {
    const announce = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
      .mockImplementation(() => undefined);
    announce.mockClear();
    const message = '메일 주소를 다시 확인해 주세요.';
    await show({ errorText: message });
    expect(flatStyle(border()).borderWidth).toBe(2);
    expect(flatStyle(screen.getByRole('status', { name: message })).marginTop).toBe(8);
    const { maxHeight } = flatStyle(screen.getByTestId('clipped-lines', HIDDEN));
    expect(maxHeight).toBe(2 * 19);
    expect(announce).toHaveBeenCalledWith(message, { queue: true });
  });
});

describe('키보드', () => {
  test('한 줄 칸은 완료를 누르면 알립니다', async () => {
    const onSubmit = jest.fn();
    await show({ onSubmit });
    expect(input().props.returnKeyType).toBe('done');
    await fireEvent(input(), 'submitEditing');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  test('메일 칸은 메일 키보드이고 자동으로 고치지 않습니다', async () => {
    await show({ isEmail: true });
    expect(input().props).toMatchObject({
      keyboardType: 'email-address',
      returnKeyType: 'done',
      autoCapitalize: 'none',
      autoComplete: 'email',
      autoCorrect: false,
      spellCheck: false,
    });
  });

  test('쓸 수 있는 칸은 여백을 눌러도 초점이 가고, 쓸 수 없는 칸은 가지 않습니다', async () => {
    await show();
    expect(container().props.accessible).toBe(false);
    expect(container()).toBeEnabled();
    await screen.unmount();
    await show({ isDisabled: true });
    expect(container()).toBeDisabled();
  });
});

describe('여러 줄', () => {
  const lineHeight = () => flatStyle(input()).minHeight as number;
  /** 글 위아래의 여백. 안내 글을 겹쳐 그리는 상자가 갖습니다. */
  const margin = () => {
    const box = input().parent;
    return box ? (flatStyle(box).marginVertical as number) : Number.NaN;
  };

  test('빈 칸은 한 줄 칸과 같은 높이이고, 줄 수까지 자란 뒤 안에서 스크롤합니다', async () => {
    await show({ maxLines: 6 });
    expect(input().props).toMatchObject({ multiline: true, scrollEnabled: true });
    expect(flatStyle(input()).maxHeight).toBe(lineHeight() * 6);
    expect(lineHeight() + margin() * 2).toBe(52);
  });

  test('안내 글은 두 줄까지 보이고, 글을 쓰면 사라집니다', async () => {
    await show({ maxLines: 6, placeholder: '메모 안내' });
    expect(screen.getByText('메모 안내', HIDDEN).props.numberOfLines).toBe(2);
    await fireEvent.changeText(input(), '봄');
    expect(screen.queryByText('메모 안내', HIDDEN)).toBeNull();
  });

  test('처음부터 네 줄 높이로 열 수 있습니다', async () => {
    await show({ maxLines: 6 });
    const oneLine = lineHeight();
    await screen.unmount();
    await show({ maxLines: 6, minLines: 4 });
    expect(lineHeight()).toBe(oneLine * 4);
  });

  test.each([1, 2])('글자 %d배에서 앞 아이콘과 지우기가 첫 줄 가운데에 놓입니다', async (scale) => {
    setFontScale(scale);
    await show({ maxLines: 6, value: '하나\n둘', leadingIcon: 'magnifyingGlass' });
    await focus();
    const firstLine = margin() + lineHeight() / 2;
    const button = flatStyle(screen.getByRole('button', { name: '지우기' }));
    expect((button.marginTop as number) + 24).toBe(firstLine);
    const icon = flatStyle(screen.getByTestId('text-field-icon', HIDDEN));
    expect((icon.marginTop as number) + (20 * scale) / 2).toBe(firstLine);
  });
});

test('큰 글자에서도 글 위아래에 8을 남깁니다', async () => {
  setFontScale(3);
  await show();
  expect(flatStyle(input()).marginVertical).toBe(8);
  expect(flatStyle(input()).minHeight as number).toBeGreaterThan(52);
});

test('초점은 입력 칸만 받습니다', async () => {
  await show();
  expect(screen.getByTestId('text-field').props.focusable).toBe(false);
});
