import { glossaryFixture } from '../../support/account-data';
import { FakeCrashReporter } from '../../support/fake-crash-reporter';

import { createDictionaryGapReporter } from '@/features/glossary/application/dictionary-gaps';

test('같은 용어 id는 앱 실행 동안 한 번만 보고합니다', () => {
  const reporter = new FakeCrashReporter();
  const report = createDictionaryGapReporter(reporter);

  report(['score_item.hap', 'day_kind.gwiin_day', 'relation.chung']);
  report(['score_item.hap', 'relation.hyeong', 'relation.hyeong']);

  expect(reporter.errors.map(({ code }) => code)).toEqual([
    'score_item.hap',
    'day_kind.gwiin_day',
    'relation.chung',
    'relation.hyeong',
  ]);
});

test('다시 실행하면(새로 만들면) 다시 보고합니다', () => {
  const reporter = new FakeCrashReporter();
  createDictionaryGapReporter(reporter)(['tag.gyeopjae']);
  createDictionaryGapReporter(reporter)(['tag.gyeopjae']);
  expect(reporter.errors).toHaveLength(2);
});

test('member 사전은 누를 수 있는 범주의 이름마다 뜻이 있습니다(#957)', () => {
  const pressable = [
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
  const { values, meanings } = glossaryFixture();
  const termIds = pressable.flatMap((category) =>
    Object.keys(values[category] ?? {}).map((value) => `${category}.${value}`),
  );
  expect(pressable.filter((category) => !values[category])).toEqual([]);
  expect(termIds.filter((termId) => !(termId in meanings))).toEqual([]);
});
