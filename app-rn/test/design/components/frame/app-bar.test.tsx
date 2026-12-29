import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ComponentProps } from 'react';

import {
  advanceTime,
  animatedStyle,
  DesignHarness,
  flatStyle,
} from '../../../support/design-harness';

import { DraftIndicator } from '@/design/components/diary/draft-indicator';
import { AppBar, appBar, EditAppBar } from '@/design/components/frame/app-bar';
import type { MotionPrefs } from '@/design/interaction/motion-prefs';
import { lightColors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const noop = () => undefined;

describe('AppBar', () => {
  const show = (props: ComponentProps<typeof AppBar>) =>
    render(
      <DesignHarness>
        <AppBar {...props} />
      </DesignHarness>,
    );

  test('제목은 머리 이름이고 슬롯 이름이 붙습니다', async () => {
    await show({ title: '달력', titleSlotId: 'calendar.bar.title' });
    expect(screen.getByRole('header', { name: '달력' })).toBe(
      screen.getByTestId('calendar.bar.title'),
    );
  });

  test('제목이 비면 머리 이름을 만들지 않습니다', async () => {
    await show({ title: '', onBack: noop });
    expect(screen.queryByRole('header')).toBeNull();
  });

  test('뒤로 버튼은 44이고 onBack을 부릅니다', async () => {
    const onBack = jest.fn();
    await show({ title: '일기', onBack });
    const back = screen.getByRole('button', { name: '뒤로' });
    expect(flatStyle(back)).toMatchObject({ width: 44, height: 44 });
    await fireEvent.press(back);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  test('돌아갈 곳이 없으면 뒤로 버튼과 그 자리가 없습니다', async () => {
    await show({ title: '오늘' });
    expect(screen.queryByRole('button')).toBeNull();
  });

  test('동작은 이름으로 읽고 저마다 부릅니다', async () => {
    const [share, add] = [jest.fn(), jest.fn()];
    await show({
      title: '오늘',
      actions: [
        { icon: 'heart', label: '하나', onPress: share },
        { icon: 'plus', label: '둘', onPress: add },
      ],
    });
    await fireEvent.press(screen.getByRole('button', { name: '둘' }));
    expect(add).toHaveBeenCalledTimes(1);
    expect(share).not.toHaveBeenCalled();
  });
});

describe('EditAppBar', () => {
  const save = { label: '저장', onPress: noop };
  const indicator = <DraftIndicator state="local" label="임시 저장됨" />;
  const bar = (
    props: Partial<ComponentProps<typeof EditAppBar>> = {},
    prefs: Partial<MotionPrefs> = {},
  ) => (
    <DesignHarness prefs={prefs}>
      <EditAppBar title="일기 쓰기" onBack={noop} action={save} {...props} />
    </DesignHarness>
  );
  const opacityOf = (id: 'title' | 'status') =>
    animatedStyle(screen.getByTestId(`app-bar-${id}`, HIDDEN)).opacity;

  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  test('제목과 상태가 서로 스미며 자리를 바꿉니다', async () => {
    await render(bar());
    expect(opacityOf('title')).toBe(1);
    expect(screen.queryByTestId('app-bar-status', HIDDEN)).toBeNull();

    await screen.rerender(bar({ status: indicator }));
    await advanceTime(100);
    const [incoming, outgoing] = [opacityOf('status'), opacityOf('title')];
    expect(incoming).toBeGreaterThan(0);
    expect(incoming).toBeLessThan(1);
    expect(outgoing).toBeGreaterThan(0);
    expect(outgoing).toBeLessThan(1);
    await advanceTime(1000);
    expect(opacityOf('status')).toBe(1);
    expect(screen.queryByTestId('app-bar-title', HIDDEN)).toBeNull();

    await screen.rerender(bar());
    await advanceTime(1000);
    expect(opacityOf('title')).toBe(1);
    expect(screen.queryByTestId('app-bar-status', HIDDEN)).toBeNull();
  });

  test('움직임 줄이기면 바로 바뀝니다', async () => {
    await render(bar({}, { reduceMotion: true }));
    await screen.rerender(bar({ status: indicator }, { reduceMotion: true }));
    await advanceTime(20);
    expect(opacityOf('status')).toBe(1);
    expect(screen.queryByTestId('app-bar-title', HIDDEN)).toBeNull();
  });

  test('상태가 보여도 머리 이름은 화면 제목 하나입니다', async () => {
    await render(bar({ status: indicator, titleSlotId: 'diary-edit.bar.title' }));
    await advanceTime(1000);
    expect(screen.getByRole('header', { name: '일기 쓰기' })).toBe(
      screen.getByTestId('diary-edit.bar.title'),
    );
    expect(screen.getAllByRole('header')).toHaveLength(1);
  });

  test('뒤로와 글자 버튼이 저마다 부릅니다', async () => {
    const [onBack, onPress] = [jest.fn(), jest.fn()];
    await render(bar({ onBack, action: { label: '저장', onPress } }));
    await fireEvent.press(screen.getByRole('button', { name: '뒤로' }));
    await fireEvent.press(screen.getByRole('button', { name: '저장' }));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(flatStyle(screen.getByText('저장'))).toMatchObject({ color: lightColors.actionPrimary });
  });

  test('글자 버튼은 44와 88 사이이고, 넘치면 한 줄로 줄입니다', async () => {
    await render(bar({ action: { label: 'Save the whole entry', onPress: noop } }));
    const { minTarget, maxWidth } = appBar.textAction;
    expect(flatStyle(screen.getByRole('button', { name: 'Save the whole entry' }))).toMatchObject({
      minWidth: minTarget,
      minHeight: minTarget,
      maxWidth,
    });
    expect(screen.getByText('Save the whole entry').props.numberOfLines).toBe(1);
  });

  test('꺼지면 흐린 색이고 누를 수 없습니다', async () => {
    const onPress = jest.fn();
    await render(bar({ action: { label: '저장', onPress, isDisabled: true } }));
    await fireEvent.press(screen.getByRole('button', { name: '저장' }));
    expect(onPress).not.toHaveBeenCalled();
    expect(flatStyle(screen.getByText('저장'))).toMatchObject({ color: lightColors.disabledFg });
  });

  test('저장하는 중이면 글자 자리를 남긴 채 점 셋이 보이고, 누를 수 없고, 진행 중으로 읽습니다', async () => {
    const onPress = jest.fn();
    await render(bar({ action: { label: '저장', onPress, isSaving: true } }));
    const button = screen.getByRole('button', { name: '저장' });
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeBusy();
    expect(button.props.accessibilityHint).toBe('처리 중');
    expect(flatStyle(screen.getByText('저장', HIDDEN)).opacity).toBe(0);
  });
});
