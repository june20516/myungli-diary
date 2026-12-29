import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';

import {
  EvidenceHeadRow,
  EvidenceLink,
  EvidenceUnlockedContext,
  PageLink,
} from '@/design/components/sentence/depth-link';
import { AppText } from '@/design/text/app-text';
import { koType } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const show = (children: ReactNode) => render(<DesignHarness>{children}</DesignHarness>);
const head = <AppText type="title">식신</AppText>;
const link = { subject: '식신', onPress: jest.fn(), testID: 'evidence' };

test('근거 진입점은 글자 없는 20 아이콘이고 글자 배율을 따르지 않습니다', async () => {
  setFontScale(2);
  await show(<EvidenceLink {...link} />);
  const icon = screen.getByTestId('icon-bookOpenText-regular', HIDDEN);
  expect(flatStyle(icon)).toMatchObject({ width: 20, height: 20 });
  expect(screen.getByRole('button', { name: '식신 근거 보기' })).toBeOnTheScreen();
});

test('터치 48은 왼쪽과 위아래로만 넓어집니다', async () => {
  await show(<EvidenceLink {...link} />);
  const { hitSlop } = screen.getByTestId('evidence').props as Record<string, unknown>;
  expect(hitSlop).toEqual({ top: 14, bottom: 14, left: 28, right: 0 });
});

test('볼 수 있는 날이면 선을 135도 그라데이션으로 칠하고 이름은 같습니다(V112)', async () => {
  await show(
    <EvidenceUnlockedContext value>
      <EvidenceLink {...link} />
    </EvidenceUnlockedContext>,
  );
  const paint = flatStyle(screen.getByTestId('evidence-icon-unlocked', HIDDEN));
  expect(paint).toHaveProperty('backgroundImage', expect.stringContaining('135deg'));
  expect(screen.getByRole('button', { name: '식신 근거 보기' })).toBeOnTheScreen();
});

test('머리 끝 아이콘은 머리의 첫 줄 높이 가운데에 놓입니다(V130)', async () => {
  setFontScale(2);
  await show(<EvidenceHeadRow head={head} link={link} headLine={{ type: 'title' }} />);
  const line = screen.getByTestId('evidence').parent;
  const { lineHeight } = koType.title;
  expect(line && flatStyle(line)).toMatchObject({
    height: lineHeight * 2,
    justifyContent: 'center',
  });
});

test('근거가 없으면 머리만 그립니다(V123)', async () => {
  await show(<EvidenceHeadRow head={head} link={undefined} />);
  expect(screen.getByText('식신')).toBeOnTheScreen();
  expect(screen.queryByRole('button')).toBeNull();
});

describe('PageLink', () => {
  test('링크로 읽고, 위에 12를 두고, 누르면 이동합니다', async () => {
    const onPress = jest.fn();
    await show(<PageLink label="계산 기준 보기" onPress={onPress} testID="page" />);
    await fireEvent.press(screen.getByRole('link', { name: '계산 기준 보기' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(flatStyle(screen.getByTestId('page')).marginTop).toBe(12);
  });

  test('화살표는 마지막 낱말에 붙고 읽히지 않습니다(V29)', async () => {
    await show(
      <PageLink label="계산 기준 보기" onPress={jest.fn()} marginTop={16} testID="page" />,
    );
    expect(screen.getByText(/보기\u2060/)).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: '계산 기준 보기' })).toBeOnTheScreen();
    expect(flatStyle(screen.getByTestId('page')).marginTop).toBe(16);
  });
});
