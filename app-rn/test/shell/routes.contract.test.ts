import { screenRoutes } from '../support/app-routes';
import { readContract } from '../support/contract-files';

import { tabRoots } from '@/shell/tab-shell';

const ia = JSON.parse(readContract('docs/ia/screens.json')) as {
  tabs: { root: string }[];
  screens: { id: string; presentation: string }[];
};
const roots = ia.tabs.map(({ root }) => root);

/** 약관 화면에서 들어가는 라이선스 화면. IA에는 따로 없습니다(A200). */
const subRoutes = ['legal/license', 'legal/licenses'];

test('page 화면마다 라우트가 하나 있고, 그 밖에는 라이선스 화면뿐입니다', () => {
  const pages = ia.screens
    .filter(({ presentation }) => presentation === 'page')
    .map(({ id }) => (roots.includes(id) ? `(tabs)/${id}` : id));
  expect(screenRoutes).toEqual([...pages, ...subRoutes].sort());
});

test('탭과 그 순서가 IA와 같습니다', () => {
  expect(Object.values(tabRoots)).toEqual(roots);
});
