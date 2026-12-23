import { readFileSync } from 'node:fs';

import { routePath, screenRoutes, subRoutes } from '../support/app-routes';
import { readContract } from '../support/contract-files';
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
const { tabs, screens } = JSON.parse(readContract('docs/ia/screens.json')) as {
  tabs: { root: string }[];
  screens: IaScreen[];
};

const implementedPages = screenRoutes
  .filter((name) => !subRoutes.includes(name))
  .filter((name) => !readFileSync(routePath(name), 'utf8').includes('PlaceholderScreen'))
  .map((name) => name.replace('(tabs)/', ''));

const sorted = (values: Iterable<string>) => [...new Set(values)].sort();
const specOf = (id: string) => Object.entries(screenSpecs).find(([key]) => key === id)?.[1];

test('자리 표시를 벗어난 화면은 모두 명세를 등록합니다', () => {
  const pages = screens.filter(({ presentation }) => presentation === 'page').map(({ id }) => id);
  const registered = Object.keys(screenSpecs).filter((id) => pages.includes(id));
  expect(sorted(registered)).toEqual(sorted(implementedPages));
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

  test('옮긴 화면마다 제목을 확인하는 시험이 있습니다', () => {
    const checked = testFiles()
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n');
    const unchecked = titled
      .filter(({ id }) => implementedPages.includes(id))
      .filter(({ id }) => !checked.includes(`expectAppBarTitle('${id}'`));
    expect(unchecked.map(({ id }) => id)).toEqual([]);
  });
});
