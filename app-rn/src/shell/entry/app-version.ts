/** `주.부.수` 순서의 앱 버전. */
export type AppVersion = readonly [major: number, minor: number, patch: number];

/** 앱 버전을 해석할 수 없습니다. */
export class InvalidAppVersion extends Error {
  override readonly name = 'InvalidAppVersion';
}

/** 버전 문자열을 해석합니다. 빌드 번호(`+2`)는 떼고 봅니다. 해석할 수 없으면 null입니다. */
export function parseAppVersion(raw: string): AppVersion | null {
  const match = /^(\d+)\.(\d+)\.(\d+)(\+.*)?$/.exec(raw);
  return match && [Number(match[1]), Number(match[2]), Number(match[3])];
}

/** 해석할 수 없으면 `InvalidAppVersion`을 던집니다. */
export function requireAppVersion(raw: string): AppVersion {
  const version = parseAppVersion(raw);
  if (!version) throw new InvalidAppVersion();
  return version;
}

export function isOlder(version: AppVersion, than: AppVersion): boolean {
  const [major, minor, patch] = version;
  if (major !== than[0]) return major < than[0];
  if (minor !== than[1]) return minor < than[1];
  return patch < than[2];
}

export const formatAppVersion = (version: AppVersion): string => version.join('.');
