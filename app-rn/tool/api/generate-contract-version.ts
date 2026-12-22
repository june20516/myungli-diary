import { createHash } from 'node:crypto';

/**
 * 계약 타입의 해시. 기기에 저장한 응답이 지금 계약의 모양인지 가리는 값입니다(AQ7-R3).
 * 설명 글만 바뀌면 같도록 주석은 뺍니다.
 */
export function generateContractVersionSource(schemaSource: string): string {
  const types = schemaSource.replace(/\/\*\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
  const version = createHash('sha256').update(types).digest('hex').slice(0, 16);
  return [
    '// 생성 코드: npm run gen:api. 손으로 고치지 않습니다.',
    '/** 계약 타입의 해시. 모양이 바뀌면 달라집니다. */',
    `export const contractVersion = '${version}';`,
  ].join('\n');
}
