import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { APP_ROOT } from './generated-files';

const DECISION_LOGS = ['../docs/decisions.md', '../app/docs/decisions.md'];

/** 결정 로그 표에서 결정 id(`| D49 |`, `| A13 |`)를 모읍니다. */
export const decisionIdsIn = (log: string): string[] =>
  [...log.matchAll(/^\|\s*([DA]\d+)\s*\|/gm)].flatMap(([, id]) => id ?? []);

/** 제품과 app 결정 로그에 있는 결정 id. */
export const readDecisionIds = (): ReadonlySet<string> =>
  new Set(
    DECISION_LOGS.flatMap((path) => decisionIdsIn(readFileSync(resolve(APP_ROOT, path), 'utf8'))),
  );
