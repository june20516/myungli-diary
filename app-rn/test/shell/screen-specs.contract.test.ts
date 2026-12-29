import { readFileSync } from 'node:fs';

import { screenRoutes, subRoutes } from '../support/app-routes';
import { readContract } from '../support/contract-files';
import { PENDING_SCREENS, withoutPendingScreens } from '../support/pending-screens';
import { testFiles } from '../support/test-files';

import { messagesByLanguage } from '@/core/l10n/messages';
import { screenSpecs } from '@/shell/screen-specs';

interface IaScreen {
  id: string;
  presentation: string;
  states: { id: string }[];
  exits: { to: string }[];
  slots: { id: string }[];
  components: string[];
}
const ia = JSON.parse(readContract('docs/ia/screens.json')) as {
  tabs: { root: string }[];
  screens: IaScreen[];
};
const { tabs } = ia;
const screens = withoutPendingScreens(ia.screens);

const pages = screenRoutes
  .filter((name) => !subRoutes.includes(name))
  .map((name) => name.replace('(tabs)/', ''));

const sorted = (values: Iterable<string>) => [...new Set(values)].sort();
const specOf = (id: string) => Object.entries(screenSpecs).find(([key]) => key === id)?.[1];

test('대기 화면은 모두 IA에 있습니다', () => {
  const ids = ia.screens.map(({ id }) => id);
  expect(Object.keys(PENDING_SCREENS).filter((id) => !ids.includes(id))).toEqual([]);
});

test('OS가 그리는 것을 뺀 모든 화면과 시트가 있습니다', () => {
  const own = screens.filter(({ presentation }) => presentation !== 'system');
  expect(sorted(Object.keys(screenSpecs))).toEqual(sorted(own.map(({ id }) => id)));
  const ownPages = own.filter(({ presentation }) => presentation === 'page');
  expect(sorted(pages)).toEqual(sorted(ownPages.map(({ id }) => id)));
});

test('등록한 화면과 시트의 상태와 출구가 IA와 같습니다', () => {
  const registered = screens.filter(({ id }) => specOf(id));
  expect(registered.map(({ id }) => ({ id, ...normalized(specOf(id)) }))).toEqual(
    registered.map(({ id, states, exits }) => ({
      id,
      states: sorted(states.map((state) => state.id)),
      exits: sorted(exits.map(({ to }) => to)),
    })),
  );
  expect(registered).toHaveLength(Object.keys(screenSpecs).length);
});

const normalized = (spec: ReturnType<typeof specOf>) => ({
  states: sorted(spec?.states ?? []),
  exits: sorted(spec?.exits ?? []),
});

test('광고 배너는 탭 첫 화면에만 있습니다(D53)', () => {
  const withBanner = screens.filter(({ components }) => components.includes('ad-banner'));
  expect(sorted(withBanner.map(({ id }) => id))).toEqual(sorted(tabs.map(({ root }) => root)));
});

describe('앱 바 제목', () => {
  const titled = screens.filter(({ id, slots }) =>
    slots.some((slot) => slot.id === `${id}.bar.title`),
  );

  test('제목 자리가 있는 화면은 세 언어의 문구가 있습니다', () => {
    const missing = titled.flatMap(({ id }) => {
      const key = `${id.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase())}BarTitle`;
      return Object.entries(messagesByLanguage)
        .filter(([, messages]) => !(key in messages))
        .map(([language]) => `${language} ${key}`);
    });
    expect(missing).toEqual([]);
  });

  test('화면마다 제목을 확인하는 시험이 있습니다', () => {
    const checked = testFiles()
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n');
    const unchecked = titled.filter(({ id }) => !checked.includes(`expectAppBarTitle('${id}'`));
    expect(unchecked.map(({ id }) => id)).toEqual([]);
  });
});
