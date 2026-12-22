import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';

import { SettingsGroup, SettingsRow } from '@/design/components/action/settings-row';
import { haptics } from '@/design/interaction/haptics';
import { lightColors } from '@/design/tokens/gen/tokens';

const show = (element: ReactElement) => render(<DesignHarness>{element}</DesignHarness>);

const HIDDEN = { includeHiddenElements: true };
const icon = (name: string) => screen.queryByTestId(`icon-${name}`, HIDDEN);
const chevron = () => icon('caretRight-light');

beforeEach(() => {
  setFontScale(1);
});

describe('SettingsRow', () => {
  test('navigate: 꺾쇠가 있고 줄을 누르면 불립니다', async () => {
    const onPress = jest.fn();
    await show(<SettingsRow variant="navigate" label="정보 수정" onPress={onPress} />);
    expect(chevron()).not.toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: '정보 수정' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('value: 값과 꺾쇠를 그리고 "이름, 값"으로 읽습니다', async () => {
    await show(<SettingsRow variant="value" label="알림 시각" value="08:00" onPress={jest.fn()} />);
    expect(flatStyle(screen.getByText('08:00'))).toMatchObject({
      color: lightColors.textSecondary,
      textAlign: 'right',
    });
    expect(chevron()).not.toBeNull();
    expect(screen.getByRole('button', { name: '알림 시각, 08:00' })).toBeOnTheScreen();
  });

  test.each(['value', 'readonly'] as const)(
    '%s: 값이 비었으면 이름만 그리고 이름만 읽습니다',
    async (variant) => {
      for (const value of [undefined, '']) {
        await show(<SettingsRow variant={variant} label="호칭" value={value} testID="row" />);
        expect(screen.getAllByText(/./)).toHaveLength(1);
        expect(screen.getByTestId('row').props.accessibilityLabel).toBe('호칭');
        await screen.unmount();
      }
    },
  );

  test('toggle: 스위치로 읽고, 누르면 반대 값과 선택 진동 한 번입니다', async () => {
    const vibrate = jest.spyOn(haptics, 'selection').mockImplementation(() => undefined);
    const onToggle = jest.fn();
    await show(<SettingsRow variant="toggle" label="알림" toggled={false} onToggle={onToggle} />);
    expect(chevron()).toBeNull();
    const row = screen.getByRole('switch', { name: '알림', checked: false });
    await fireEvent.press(row);
    expect(onToggle).toHaveBeenCalledWith(true);
    expect(vibrate).toHaveBeenCalledTimes(1);
  });

  test('toggle: 켜짐, 꺼짐, 누를 수 없음의 트랙 색이 다릅니다', async () => {
    const track = () => flatStyle(screen.getByTestId('settings-row-switch')).backgroundColor;
    await show(<SettingsRow variant="toggle" label="알림" toggled onToggle={jest.fn()} />);
    expect(track()).toBe(lightColors.actionPrimary);
    await screen.unmount();
    await show(<SettingsRow variant="toggle" label="알림" toggled={false} onToggle={jest.fn()} />);
    expect(track()).toBe(lightColors.line);
    await screen.unmount();
    await show(<SettingsRow variant="toggle" label="알림" toggled />);
    expect(track()).toBe(lightColors.disabledFg);
    expect(screen.getByRole('switch')).toBeDisabled();
  });

  test('destructive: 경고 표시와 꺾쇠 없이 자기 아이콘(Regular)과 600 글자입니다', async () => {
    await show(
      <SettingsRow variant="destructive" label="계정 삭제" leading="trash" onPress={jest.fn()} />,
    );
    expect(icon('warningCircle-fill')).toBeNull();
    expect(icon('trash-regular')).not.toBeNull();
    expect(chevron()).toBeNull();
    expect(flatStyle(screen.getByText('계정 삭제'))).toMatchObject({
      fontFamily: 'Pretendard-SemiBold',
    });
  });

  test('앞 아이콘은 Light 20이고 글자 배율을 따르지 않습니다', async () => {
    setFontScale(2);
    await show(
      <SettingsRow variant="navigate" label="알림 시각" leading="bell" onPress={jest.fn()} />,
    );
    const leading = screen.getByTestId('icon-bell-light', HIDDEN);
    expect(flatStyle(leading)).toMatchObject({ width: 20, height: 20 });
  });

  test('select: 꺾쇠 없이 고른 줄 끝에만 체크가 붙고 라디오로 읽습니다', async () => {
    await show(
      <>
        <SettingsRow variant="select" label="한국어" selected onPress={jest.fn()} />
        <SettingsRow variant="select" label="English" selected={false} onPress={jest.fn()} />
      </>,
    );
    expect(chevron()).toBeNull();
    expect(screen.getAllByTestId('icon-check-regular', HIDDEN)).toHaveLength(1);
    expect(screen.getByRole('radio', { name: '한국어', checked: true })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'English', checked: false })).toBeOnTheScreen();
  });

  test('꺼짐: 글자가 꺼짐 색이고 누를 수 없습니다', async () => {
    await show(<SettingsRow variant="navigate" label="정보 수정" />);
    expect(screen.getByRole('button')).toBeDisabled();
    expect(flatStyle(screen.getByText('정보 수정'))).toMatchObject({
      color: lightColors.disabledFg,
    });
  });

  test('readonly: 본문색 이름과 오른쪽 값, 꺾쇠와 버튼 역할이 없습니다', async () => {
    await show(<SettingsRow variant="readonly" label="호칭" value="별님" testID="row" />);
    expect(flatStyle(screen.getByText('호칭'))).toMatchObject({ color: lightColors.textPrimary });
    expect(flatStyle(screen.getByText('별님'))).toMatchObject({ textAlign: 'right' });
    expect(chevron()).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByTestId('row').props).toMatchObject({
      accessible: true,
      accessibilityLabel: '호칭, 별님',
    });
  });

  test('줄 높이는 52 이상입니다', async () => {
    await show(<SettingsRow variant="navigate" label="정보 수정" onPress={jest.fn()} />);
    expect(flatStyle(screen.getByTestId('settings-row-content')).minHeight).toBe(52);
  });
});

describe('SettingsGroup', () => {
  test('줄 사이에만 선을 긋고, 제목은 머리글로 읽습니다', async () => {
    await show(
      <SettingsGroup heading={{ title: '계정' }}>
        <SettingsRow variant="navigate" label="하나" onPress={jest.fn()} />
        {false}
        <SettingsRow variant="navigate" label="둘" onPress={jest.fn()} />
        <SettingsRow variant="navigate" label="셋" onPress={jest.fn()} />
      </SettingsGroup>,
    );
    expect(screen.getAllByTestId('list-divider')).toHaveLength(2);
    expect(screen.getByRole('header', { name: '계정' })).toBeOnTheScreen();
  });

  test('안내는 두 줄까지이고 슬롯 id로 찾습니다', async () => {
    await show(
      <SettingsGroup heading={{ note: '바꾸면 사주를 다시 계산해요.', testID: 'x.notice' }}>
        <SettingsRow variant="navigate" label="하나" onPress={jest.fn()} />
      </SettingsGroup>,
    );
    expect(screen.getByTestId('x.notice').props.numberOfLines).toBe(2);
  });
});
