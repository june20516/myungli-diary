import { Linter } from 'eslint';

import { featureBoundaries } from '../../tool/eslint/feature-boundaries';

const config = featureBoundaries(['today', 'diary']);

function violations(file: string, imported: string): number {
  const code = `import x from '${imported}';`;
  return new Linter({ cwd: '/app' }).verify(code, config, `/app/src/features/${file}`).length;
}

test.each([
  ['today/application/a.ts', '@/features/diary/data/store'],
  ['today/presentation/a.ts', '../../diary/data/store'],
  ['today/presentation/a.ts', '@/features/diary/presentation/card'],
])('%s에서 %s는 막습니다', (file, imported) => {
  expect(violations(file, imported)).toBe(1);
});

test.each([
  ['today/application/a.ts', '../data/store'],
  ['today/presentation/a.ts', '@/features/today/presentation/card'],
  ['today/presentation/a.ts', '@/features/diary/application/use-diary'],
  ['today/data/a.ts', '@/features/diary/model/diary'],
])('%s에서 %s는 허용합니다', (file, imported) => {
  expect(violations(file, imported)).toBe(0);
});
