import * as Updates from 'expo-updates';

/** 업데이트 id에서 화면에 보일 만큼. 앞부분이 게시 시각이라 두 플랫폼이 같고, 게시마다 다릅니다. */
const SHORT_ID_LENGTH = 8;

/** 실행 중인 OTA의 id. 스토어 빌드에 든 번들로 돌면 null입니다. */
export const runningUpdateId = (): string | null =>
  Updates.isEmbeddedLaunch ? null : Updates.updateId;

/** 빌드 번호 뒤에 실행 중인 OTA를 붙입니다. 예: `20, OTA 01a2bf53` */
export const buildWithUpdate = (build: string, updateId: string | null): string =>
  updateId === null ? build : `${build}, OTA ${updateId.slice(0, SHORT_ID_LENGTH)}`;

/** 앱 버전 뒤에 실행 중인 OTA를 붙입니다. 예: `2.0.0 (01a2bf53)` */
export const versionWithUpdate = (version: string, updateId: string | null): string =>
  updateId === null ? version : `${version} (${updateId.slice(0, SHORT_ID_LENGTH)})`;
