import { glossaryFixture } from '../../support/account-data';

/** 화면에서 누르면 뜻이 열리는 범주. */
const PRESSABLE_CATEGORIES = [
  'element',
  'stem',
  'branch',
  'ten_god',
  'ten_god_group',
  'twelve_stage',
  'shinsal',
  'role',
  'relation',
  'day_kind',
];

test('사전 fixture는 누를 수 있는 이름마다 뜻이 있습니다(#957)', () => {
  const { values, meanings } = glossaryFixture();
  const terms = PRESSABLE_CATEGORIES.flatMap((category) =>
    Object.keys(values[category] ?? {}).map((value) => `${category}.${value}`),
  );
  expect(terms.length).toBeGreaterThan(PRESSABLE_CATEGORIES.length);
  expect(terms.filter((term) => !(term in meanings))).toEqual([]);
});
