import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';

import {
  SectionAction,
  SectionHeader,
  SectionLink,
} from '@/design/components/frame/section-header';
import { lightColors } from '@/design/tokens/gen/tokens';

const show = (children: ReactNode) => render(<DesignHarness>{children}</DesignHarness>);

test('제목은 굵은 머리 이름이고 슬롯 이름이 붙습니다', async () => {
  await show(<SectionHeader title="총운" titleSlotId="today.bar.title" />);
  const title = screen.getByRole('header', { name: '총운' });
  expect(title).toBe(screen.getByTestId('today.bar.title'));
  expect(flatStyle(title)).toMatchObject({ color: lightColors.textPrimary });
});

test('설명은 제목 아래 2이고 옅은 색입니다', async () => {
  await show(<SectionHeader title="제목" description="설명" />);
  const description = flatStyle(screen.getByText('설명'));
  expect(description).toMatchObject({ color: lightColors.textSecondary });
  const { marginTop, paddingVertical } = description;
  // 글을 그릴 자리를 넓힌 만큼 바깥 여백이 줄어 있습니다.
  expect(Number(marginTop) + Number(paddingVertical)).toBe(2);
});

test('링크는 꺾쇠가 붙고, 링크로 읽고, 폭의 절반까지만 씁니다', async () => {
  setFontScale(1);
  const onPress = jest.fn();
  await show(
    <SectionHeader title="제목" trailing={<SectionLink label="더 보기" onPress={onPress} />} />,
  );
  const link = screen.getByRole('link', { name: '더 보기' });
  await fireEvent.press(link);
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(flatStyle(link).maxWidth).toBe('50%');
  expect(screen.getByTestId('icon-caretRight-light', { includeHiddenElements: true })).toBeTruthy();
  const { top } = link.props.hitSlop as { top: number };
  expect(top).toBeGreaterThan(0);
});

test('동작은 이름으로 읽고, 누르는 자리 44를 왼쪽과 위아래로만 넓힙니다', async () => {
  const onPress = jest.fn();
  await show(
    <SectionHeader
      title="제목"
      trailing={<SectionAction icon="plus" label="추가" onPress={onPress} />}
    />,
  );
  const action = screen.getByRole('button', { name: '추가' });
  await fireEvent.press(action);
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(action.props.hitSlop).toEqual({ top: 10, bottom: 10, left: 20, right: 0 });
});
