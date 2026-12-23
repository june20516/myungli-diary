import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { AccessibilityInfo, AppState, Text, View } from 'react-native';

import {
  advanceTime,
  DesignHarness,
  flatStyle,
  setFontScale,
} from '../../../support/design-harness';

import {
  EvidenceSheetBody,
  type EvidenceSheetBodyProps,
} from '@/design/components/depth/evidence-sheet-body';
import { haptics } from '@/design/interaction/haptics';
import type { MotionPrefs } from '@/design/interaction/motion-prefs';
import { patterns } from '@/design/interaction/patterns';
import { koType, lightColors as colors } from '@/design/tokens/gen/tokens';

jest.mock('@/design/components/frame/sheet-scroll-view', () => ({
  SheetScrollView: ({ children }: { children: React.ReactNode }) => children,
}));

const HIDDEN = { includeHiddenElements: true };
const text = (...segments: string[]) => ({ segments: segments.map((part) => ({ text: part })) });
const unlockTag = '오후 2:00까지 열림';
let light: jest.SpyInstance;

const onWatchAd = jest.fn();
const onPass = jest.fn();
const body = (props: Partial<EvidenceSheetBodyProps> = {}) => (
  <EvidenceSheetBody
    access="unlocked"
    title="풀이의 근거"
    target={text('대상 문장')}
    pillars={<Text>원국표</Text>}
    sections={{
      basis: { texts: [text('첫째 근거'), text('둘째 근거')] },
      source: { texts: [text('뜻\n以義推之\n궁통보감 「오행총론」')] },
      personal: { texts: [text('내 사주 해석')] },
    }}
    unlockTag={unlockTag}
    onWatchAd={onWatchAd}
    onPass={onPass}
    {...props}
  />
);
const scene = (props?: Partial<EvidenceSheetBodyProps>, prefs: Partial<MotionPrefs> = {}) => (
  <DesignHarness prefs={prefs}>{body(props)}</DesignHarness>
);
const all = (testID: string) => screen.queryAllByTestId(testID, HIDDEN);
const styleOf = (testID: string) => flatStyle(screen.getByTestId(testID, HIDDEN));
const OPENED = '근거와 해석이 열렸어요';

beforeEach(() => {
  jest.useFakeTimers();
  setFontScale(1);
  jest.clearAllMocks();
  AppState.currentState = 'active';
  light = jest.spyOn(haptics, 'light').mockImplementation(() => undefined);
});
afterEach(() => {
  jest.useRealTimers();
});

describe('잠김', () => {
  test('구역마다 제목과 "잠김"을 읽고, 넘어온 문장도 그리지 않습니다(D60)', async () => {
    await render(scene({ access: 'locked' }));
    for (const name of ['판정 근거, 잠김', '원전, 잠김', '내 사주에서는, 잠김'])
      expect(screen.getByLabelText(name)).toBeOnTheScreen();
    for (const written of ['첫째 근거', '以義推之', '내 사주 해석'])
      expect(screen.queryByText(written, HIDDEN)).toBeNull();
    // 제목, 대상, 원국표는 잠기지 않습니다.
    for (const open of ['풀이의 근거', '대상 문장', '원국표'])
      expect(screen.getByText(open)).toBeOnTheScreen();
  });

  test('앞부분만 또렷하고, 원전은 뜻 줄만 씁니다(V113)', async () => {
    await render(
      scene({
        access: 'locked',
        sections: {
          basis: { lead: text('오늘 일진의') },
          source: { lead: text('넘치는 것은 덜고\n以義推之') },
        },
      }),
    );
    expect(screen.getByLabelText('판정 근거, 오늘 일진의, 잠김')).toBeOnTheScreen();
    expect(screen.getByLabelText('원전, 넘치는 것은 덜고, 잠김')).toBeOnTheScreen();
  });

  test('넘긴 구역만 그립니다(A58)', async () => {
    await render(scene({ access: 'locked', sections: { personal: {} } }));
    expect(screen.queryByLabelText('판정 근거, 잠김')).toBeNull();
    expect(screen.getByLabelText('내 사주에서는, 잠김')).toBeOnTheScreen();
  });

  test('보상 고지가 광고 버튼보다 먼저이고, 광고와 광고 제거권을 누를 수 있습니다', async () => {
    await render(scene({ access: 'locked' }));
    const panel = screen.getByTestId('evidence-lock-panel');
    const order = within(panel)
      .getAllByTestId(/^evidence-sheet\.lock\./)
      .map(({ props }) => String(props.testID));
    expect(order).toEqual([
      'evidence-sheet.lock.head',
      'evidence-sheet.lock.reward',
      'evidence-sheet.lock.cta',
      'evidence-sheet.lock.pass',
    ]);
    await fireEvent.press(screen.getByRole('button', { name: '광고 보고 열기' }));
    await fireEvent.press(
      screen.getByRole('link', { name: '광고 제거권이 있으면 기간 내내 열려 있어요.' }),
    );
    expect(onWatchAd).toHaveBeenCalledTimes(1);
    expect(onPass).toHaveBeenCalledTimes(1);
  });

  test('볼 광고가 없으면 버튼이 꺼지고 안내가 보입니다', async () => {
    await render(scene({ access: 'lockedNoAd' }));
    expect(screen.getByRole('button', { name: '광고 보고 열기' })).toBeDisabled();
    expect(screen.getByTestId('evidence-sheet.lock.unavailable')).toBeOnTheScreen();
  });

  test('확인하는 중에는 "확인 중"으로 읽고 누를 수 없습니다', async () => {
    await render(scene({ access: 'unlocking' }));
    await fireEvent.press(screen.getByRole('button', { name: '확인 중' }));
    expect(onWatchAd).not.toHaveBeenCalled();
    // 원래 앱처럼 꺼진 버튼의 색입니다.
    expect(flatStyle(screen.getByRole('button', { name: '확인 중' })).backgroundColor).toBe(
      colors.disabledBg,
    );
  });
});

describe('열림', () => {
  test('안내가 없고 문단이 차례대로 보입니다', async () => {
    await render(scene());
    expect(all('evidence-lock-panel')).toHaveLength(0);
    expect(all('evidence-sheet.basis.body')).toHaveLength(2);
    expect(
      screen.getAllByLabelText(/째 근거$/).map((node) => String(node.props.accessibilityLabel)),
    ).toEqual(['첫째 근거', '둘째 근거']);
    expect(light).not.toHaveBeenCalled();
    expect(screen.queryByLabelText(OPENED)).toBeNull();
  });

  test('문단이 없는 구역은 제목까지 없고, 안내가 있으면 제목 아래 안내를 둡니다', async () => {
    const emptyText = '이 자리는 따로 풀이한 내용이 없어요.';
    await render(scene({ sections: { basis: {}, personal: { emptyText } } }));
    expect(screen.queryByText('판정 근거')).toBeNull();
    expect(screen.getByText('내 사주에서는')).toBeOnTheScreen();
    expect(screen.getByText(emptyText)).toBeOnTheScreen();
  });

  test('원전은 뜻, 들여쓴 원문과 출처이고 빈 줄은 그리지 않습니다(V113)', async () => {
    await render(scene());
    for (const line of ['quote', 'cite'])
      expect(styleOf(`evidence-source.${line}`).paddingStart).toBe(8);
    expect(flatStyle(screen.getByLabelText('궁통보감 「오행총론」'))).toMatchObject({
      color: colors.textSecondary,
      fontSize: koType.captionMd.fontSize,
    });
    await screen.unmount();
    await render(
      scene({ sections: { source: { texts: [text('뜻만 있는 원전'), text('뜻\n \n출처만')] } } }),
    );
    expect(all('evidence-source.meaning')).toHaveLength(2);
    expect(all('evidence-source.quote')).toHaveLength(0);
    expect(all('evidence-source.cite')).toHaveLength(1);
  });

  test('다 받은 열린 시트에서만 꼬리표가 있습니다', async () => {
    await render(scene());
    expect(screen.getByText(unlockTag)).toBeOnTheScreen();
    expect(styleOf('icon-clock-regular').width).toBe(16);
    for (const props of [
      { access: 'locked' },
      { access: 'unlocking', loading: true },
      { loading: true },
      { unlockTag: undefined },
    ] as const) {
      await screen.rerender(scene(props));
      expect(screen.queryByText(unlockTag)).toBeNull();
    }
  });

  test('대상 태그와 문장은 있는 것만 그립니다', async () => {
    await render(scene({ targetTags: [<View key="tag" testID="tag" />] }));
    expect(styleOf('evidence-sheet.target.tags')).toMatchObject({ gap: 8, flexWrap: 'wrap' });
    expect(screen.getByTestId('evidence-sheet.target.body').props.numberOfLines).toBe(3);
    await screen.rerender(scene({ target: text(' ') }));
    expect(all('evidence-sheet.target.tags')).toHaveLength(0);
    expect(all('evidence-sheet.target.body')).toHaveLength(0);
  });
});

test('제목은 핸들 자리에 바로 붙고, 꼬리표가 내려가면 8만큼 떨어집니다', async () => {
  await render(scene({ access: 'unlocked', unlockTag: '오후 2:00까지 열림' }));
  expect(flatStyle(screen.getByRole('header', { name: '풀이의 근거' })).marginTop).toBe(0);
  expect(flatStyle(screen.getByTestId('evidence-sheet.title-line'))).toMatchObject({
    flexWrap: 'wrap',
    gap: 8,
  });
});

test('받는 중: 구역마다 제목은 또렷하고 문단 자리는 skeleton입니다', async () => {
  await render(scene({ access: 'unlocking', loading: true }));
  expect(all('evidence-sheet.section.skeleton')).toHaveLength(3);
  expect(all('evidence-sheet.a11y.locked')).toHaveLength(0);
  expect(screen.getByText('판정 근거')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: '확인 중' })).toBeOnTheScreen();
});

describe('열려 있는 시트에서 풀림', () => {
  let announce: jest.SpyInstance;
  beforeEach(() => {
    announce = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
      .mockImplementation(() => undefined);
  });

  test('햅틱과 알림이 한 번 오고, 안내는 확인하던 모습 그대로 사라집니다', async () => {
    await render(scene({ access: 'unlocking' }));
    await advanceTime(1000);
    await screen.rerender(scene());
    expect(light).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith(OPENED, expect.anything());
    expect(screen.getByLabelText('확인 중')).toBeTruthy();
    await advanceTime(patterns.disappearSeep.duration + 50);
    expect(all('evidence-lock-panel')).toHaveLength(0);
    // 다시 그려도 되풀이하지 않습니다.
    await screen.rerender(scene({ title: '다른 제목' }));
    expect(light).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledTimes(1);
  });

  test('다시 잠겼다 풀리면 한 번 더 알립니다', async () => {
    await render(scene({ access: 'unlocking' }));
    await screen.rerender(scene());
    await screen.rerender(scene({ access: 'locked' }));
    expect(screen.queryByLabelText(OPENED)).toBeNull();
    await screen.rerender(scene());
    expect(light).toHaveBeenCalledTimes(2);
  });
});

describe('열림 표시(D118)', () => {
  const bands = () => all('unlock-glint-band').length;
  beforeEach(() => {
    jest
      .spyOn(
        View.prototype as unknown as {
          measureInWindow: (report: (...box: number[]) => void) => void;
        },
        'measureInWindow',
      )
      .mockImplementation((report) => {
        report(20, 100, 300, 24);
      });
  });

  test('구역의 제목과 문단만 함께 반짝입니다', async () => {
    await render(scene());
    await advanceTime(100);
    // 제목 셋과 문단 넷
    expect(bands()).toBe(7);
  });

  test('빈 안내, 잠김, 받는 중은 반짝이지 않습니다', async () => {
    await render(scene({ sections: { personal: { emptyText: '없어요' } } }));
    await advanceTime(100);
    expect(bands()).toBe(1);
    await screen.unmount();
    for (const props of [{ access: 'locked' }, { loading: true }] as const) {
      await render(scene(props));
      await advanceTime(1000);
      expect(bands()).toBe(0);
      await screen.unmount();
    }
  });

  test('풀릴 때는 다 나타난 뒤에 처음 반짝입니다', async () => {
    await render(scene({ access: 'unlocking' }));
    await advanceTime(5000);
    await screen.rerender(scene());
    await advanceTime(patterns.appearSeep.duration - 50);
    expect(bands()).toBe(0);
    await advanceTime(150);
    expect(bands()).toBe(7);
  });

  test('동작 줄이기면 구역마다 열림 색 제목과 세로선입니다', async () => {
    await render(scene({}, { reduceMotion: true }));
    await advanceTime(1000);
    expect(bands()).toBe(0);
    expect(all('unlock-mark-title')).toHaveLength(3);
    expect(all('unlock-mark-rule')).toHaveLength(3);
  });
});
