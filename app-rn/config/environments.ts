import prod from './env/prod.json';
import staging from './env/staging.json';

/** 앱이 붙는 환경(app 결정 A93, A97, D99). */
export type EnvironmentName = 'staging' | 'prod';

/** 환경마다 다른 값. 파일은 `config/env/<환경>.json`이고 비밀이 아닌 값만 둡니다. */
export const environments = { staging, prod } satisfies Record<EnvironmentName, object>;
