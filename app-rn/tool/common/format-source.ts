import { format, resolveConfig } from 'prettier';

/** 생성한 TypeScript 소스를 이 앱의 Prettier 설정으로 정리합니다. */
export async function formatSource(source: string): Promise<string> {
  const config = await resolveConfig(__filename);
  return format(source, { ...config, parser: 'typescript' });
}
