import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { Text } from 'react-native';

import { dailyFixture, glossaryFixture } from '../../support/account-data';
import { advanceTime, DesignHarness, setFontScale } from '../../support/design-harness';

import { OfflineError } from '@/core/api/app-error';
import { messagesByLanguage } from '@/core/l10n/messages';
import type { AsyncState } from '@/design/components/feedback/screen-state';
import type { ExplainContent, TermOrigin } from '@/features/depth/model/depth-content';
import { isEmptyExplanation, termExplanationOf } from '@/features/depth/model/term-explanation';
import { ExplainSheet } from '@/features/depth/presentation/explain-sheet';
import { GlossaryNames } from '@/features/glossary/model/glossary-names';

jest.mock('@/design/components/frame/sheet-scroll-view', () => ({
  SheetScrollView: ({ children }: { children: React.ReactNode }) => children,
}));

const { ko } = messagesByLanguage;
const text = (value: string) => ({ segments: [{ text: value }] });
const TERM = 'ten_god.siksin';
const values = {
  ten_god: { siksin: '식신' },
  shinsal: { gwasuk: '과숙', hwagae: '화개' },
  tag: { gongmang: '공망', harmony: '합' },
};
const namesOf = (rest: ConstructorParameters<typeof GlossaryNames>[0] = {}) =>
  new GlossaryNames({ values, ...rest });
const loaded = (names = namesOf()): AsyncState<GlossaryNames> => ({
  data: names,
  error: null,
  isFetching: false,
});

const HEAD_REASON = '오늘 들어오는 기운이 내 사주를 돕는 쪽이라 그래요.';
/** 총운 첫 문장에만 오늘 그런 이유가 있는 응답. */
function originOf(slotId: string): TermOrigin {
  const opened = dailyFixture();
  opened.fortune.head.todayReason = text(HEAD_REASON);
  delete opened.guide.todayReason;
  return { slotId, subject: { kind: 'daily', opened } };
}
const HEAD_SLOT = 'daily.fortune.head';
const NO_REASON_SLOT = 'daily.guide';

const callbacks = {
  onRetry: jest.fn(),
  onMissingTerm: jest.fn(),
  onEvidence: jest.fn(),
  onTagDiary: jest.fn(),
};
const sheetOf = (content: ExplainContent, names = loaded()) => (
  <DesignHarness>
    <ExplainSheet {...{ content, names }} {...callbacks} />
  </DesignHarness>
);
const show = (content: ExplainContent, names?: AsyncState<GlossaryNames>) =>
  render(sheetOf(content, names));
const term = (rest: Partial<Extract<ExplainContent, { kind: 'term' }>> = {}) =>
  ({ kind: 'term', termId: TERM, ...rest }) as const;

const MEANING = 'explain-sheet.term.meaning';
const REASON = 'explain-sheet.today.reason';
const EMPTY = 'explain-sheet.empty-note';

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  setFontScale(1);
});
afterEach(() => {
  jest.useRealTimers();
});

describe('용어', () => {
  test('이름, 한자, 뜻은 사전에서 찾습니다', async () => {
    const names = namesOf({ meanings: { [TERM]: text('뜻이에요') }, hanja: { [TERM]: '食神' } });
    await show(term(), loaded(names));
    expect(screen.getByRole('header', { name: '식신 食神' })).toBeTruthy();
    expect(within(screen.getByTestId(MEANING)).getByLabelText('뜻이에요')).toBeTruthy();
    expect(screen.queryByTestId(EMPTY)).toBeNull();
  });

  test('오늘 그런 이유는 연 문장의 응답에서만 읽습니다', async () => {
    await show(term({ origin: originOf(HEAD_SLOT) }));
    expect(within(screen.getByTestId(REASON)).getByLabelText(HEAD_REASON)).toBeTruthy();
    await screen.rerender(sheetOf(term({ origin: originOf(NO_REASON_SLOT) })));
    expect(screen.queryByTestId(REASON)).toBeNull();
  });

  test('출처가 있으면 그 출처로 근거를 엽니다', async () => {
    const origin = originOf(HEAD_SLOT);
    await show(term({ origin }));
    await fireEvent.press(screen.getByRole('button', { name: '식신 근거 보기' }));
    expect(callbacks.onEvidence).toHaveBeenCalledWith(origin);
  });

  test.each([
    ['없으면', {}],
    ['빈 문장이면', { meanings: { [TERM]: text(' ') } }],
  ])('뜻이 %s 출처도 없을 때 빈 안내만 둡니다(V123)', async (_, rest) => {
    await show(term(), loaded(namesOf(rest)));
    expect(screen.getByTestId(EMPTY)).toHaveTextContent(ko.explainSheetTermEmpty);
    expect(screen.queryByTestId(MEANING)).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  test.each([
    ['shinsal.gwasuk', '뜻', true],
    ['tag.gongmang', '뜻', true],
    ['shinsal.hwagae', '뜻', false],
    ['shinsal.gwasuk', '  ', false],
  ])('%s의 뜻이 "%s"이면 마무리 한 줄: %s', async (termId, meaning, hasNote) => {
    await show(term({ termId }), loaded(namesOf({ meanings: { [termId]: text(meaning) } })));
    expect(screen.queryAllByText(ko.shinsalWeighingNote)).toHaveLength(hasNote ? 1 : 0);
  });

  test('모아보기 링크는 태그 이름으로 적고 그 태그를 넘깁니다', async () => {
    await show(term({ termId: 'tag.harmony', head: <Text>합</Text>, diaryTag: 'harmony' }));
    const label = ko.explainSheetTagDiaryLink({ tag: '합' });
    await fireEvent.press(screen.getByRole('link', { name: label }));
    expect(callbacks.onTagDiary).toHaveBeenCalledWith('harmony');
  });
});

describe('사전', () => {
  test('받는 동안 뼈를 보이고, 오면 내용입니다', async () => {
    await show(term(), { data: undefined, error: null, isFetching: true });
    await advanceTime(400);
    expect(screen.getByTestId('screen-state.loading')).toBeTruthy();
    await screen.rerender(sheetOf(term()));
    await advanceTime(400);
    expect(screen.queryByTestId('screen-state.loading')).toBeNull();
    expect(screen.getByRole('header', { name: '식신' })).toBeTruthy();
  });

  test('다시 받는 동안에는 이전 이름을 그대로 보입니다', async () => {
    await show(term(), { ...loaded(), isFetching: true });
    await advanceTime(400);
    expect(screen.queryByTestId('screen-state.loading')).toBeNull();
    expect(screen.getByRole('header', { name: '식신' })).toBeTruthy();
  });

  test('받지 못하면 오류와 다시 시도입니다', async () => {
    await show(term(), { data: undefined, error: new OfflineError(), isFetching: false });
    await fireEvent.press(screen.getByText(ko.actionRetry));
    expect(callbacks.onRetry).toHaveBeenCalledTimes(1);
    expect(callbacks.onMissingTerm).not.toHaveBeenCalled();
  });

  test('사전에 없는 용어는 오류이고, 근거 없이 보고만 합니다', async () => {
    await show(term({ termId: 'ten_god.nope', origin: originOf(HEAD_SLOT) }));
    expect(screen.getByTestId('screen-state.error')).toBeTruthy();
    expect(screen.queryByRole('button', { name: / 근거 보기$/ })).toBeNull();
    expect(callbacks.onMissingTerm).toHaveBeenCalledWith('ten_god.nope');
  });
});

describe('사전을 보지 않는 내용', () => {
  const pending: AsyncState<GlossaryNames> = { data: undefined, error: null, isFetching: true };

  test('문장은 받은 제목과 본문, 붙인 것, 근거를 그립니다', async () => {
    const origin = originOf('daily.color#color');
    const attachment = <Text>띠</Text>;
    const content = { kind: 'sentence', title: '행운 색', body: text('초록이 좋아요.') } as const;
    await show({ ...content, attachment, origin }, pending);
    expect(screen.getByLabelText('초록이 좋아요.')).toBeTruthy();
    expect(screen.getByText('띠')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: '행운 색 근거 보기' }));
    expect(callbacks.onEvidence).toHaveBeenCalledWith(origin);

    await screen.rerender(sheetOf(content, pending));
    expect(screen.queryByRole('button')).toBeNull();
  });

  test('두 색은 색마다 자기 근거를 엽니다(D119)', async () => {
    const color = { element: 'water', name: '검정', body: text('검정이 맞아요.') } as const;
    const first = originOf('daily.color#color');
    const second = originOf('daily.color#secondColor');
    await show(
      {
        ...{ kind: 'colorPair', title: '행운 색', intro: '색이 둘이에요' },
        colors: [
          { ...color, bodySlotId: 'today.lucky-color.body', origin: first },
          {
            ...{ ...color, element: 'earth', name: '노랑' },
            bodySlotId: 'today.lucky-color.second.body',
            origin: second,
          },
        ],
      },
      pending,
    );
    await fireEvent.press(screen.getByRole('button', { name: '노랑 근거 보기' }));
    await fireEvent.press(screen.getByRole('button', { name: '검정 근거 보기' }));
    expect(callbacks.onEvidence.mock.calls).toEqual([[second], [first]]);
  });
});

describe('풀이가 비었는지(A130, V123)', () => {
  const isEmpty = (content: Parameters<typeof termExplanationOf>[0], names = namesOf()) => {
    const explanation = termExplanationOf(content, names);
    return explanation && isEmptyExplanation(explanation);
  };

  test.each([
    ['뜻이 있으면 아님', namesOf({ meanings: { [TERM]: text('뜻') } }), NO_REASON_SLOT, false],
    ['뜻이 없어도 이유가 있으면 아님', namesOf(), HEAD_SLOT, false],
    ['빈 뜻만 있으면 빔', namesOf({ meanings: { [TERM]: text(' ') } }), NO_REASON_SLOT, true],
    ['둘 다 없으면 빔', namesOf(), NO_REASON_SLOT, true],
  ])('%s', (_, names, slotId, expected) => {
    expect(isEmpty({ termId: TERM, origin: originOf(slotId) }, names)).toBe(expected);
  });

  test('사전에 없는 용어는 풀이가 없습니다', () => {
    expect(termExplanationOf({ termId: 'ten_god.nope' }, namesOf())).toBeNull();
  });

  test('실제 사전의 뜻을 읽습니다', () => {
    const names = new GlossaryNames(glossaryFixture());
    expect(isEmpty({ termId: 'day_kind.yongsin_day' }, names)).toBe(false);
  });
});
