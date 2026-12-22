import { generateContractVersionSource } from '../../../tool/api/generate-contract-version';

const schema = (description: string, type: string) =>
  `export interface components {\n  /** ${description} */\n  date: ${type};\n}`;

test('설명만 바뀌면 같고 모양이 바뀌면 다릅니다', () => {
  const version = generateContractVersionSource(schema('날짜', 'string'));

  expect(generateContractVersionSource(schema('오늘 날짜', 'string'))).toBe(version);
  expect(generateContractVersionSource(schema('날짜', 'number'))).not.toBe(version);
});
