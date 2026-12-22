import { formatSource } from '../common/format-source';

import { generateRoutesSource } from './generate-routes';
import { generateSchemaSource } from './generate-schema';
import { parseOpenApi } from './openapi-spec';

/** 계약 원문에서 생성 파일 전부를 만듭니다. 키는 `app-rn/` 기준 경로입니다. */
export async function generateApiFiles(openApiSource: string): Promise<Record<string, string>> {
  const spec = parseOpenApi(openApiSource);
  return {
    'src/core/api/gen/schema.ts': await formatSource(await generateSchemaSource(spec)),
    'src/core/api/gen/routes.ts': await formatSource(generateRoutesSource(spec)),
  };
}
