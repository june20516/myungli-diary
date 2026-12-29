import licensesJson from './gen/licenses.json';
import type { License } from './license';

/** 앱에 들어간 오픈소스와 자료의 라이선스. 이름 순서입니다. */
export const licenses: readonly License[] = licensesJson;

export const findLicense = (name: string): License | undefined =>
  licenses.find((license) => license.name === name);
