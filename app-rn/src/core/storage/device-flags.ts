import type { Database } from './app-database';

/**
 * 이 설치에서 앱을 한 번 실행했는지 나타내는 키.
 *
 * 앱을 지우면 DB는 사라지지만 iOS Keychain의 값(refresh token)은 남습니다. 이 표시가 없으면
 * 다시 설치한 것으로 보고 보안 저장소의 이전 값을 버립니다. 로그아웃해도 남습니다.
 */
export const INSTALLED_KEY = 'app.installed';

/** 이 설치의 id(UUID v4). 로그아웃해도 남습니다. */
export const INSTALLATION_ID_KEY = 'app.installationId';

/** 푸시 알림에 등록한 기기의 server id. 기기 등록에 성공하면 쓰고 로그아웃 때 지웁니다. */
export const REGISTERED_DEVICE_ID_KEY = 'push.deviceId';

/**
 * 권장 업데이트 대화창에서 "나중에"를 고른 권장 버전(semver).
 * 이 버전까지는 다시 묻지 않고, 더 높은 권장 버전이 오면 다시 묻습니다(D154). 로그아웃해도 남습니다.
 */
export const UPDATE_RECOMMEND_DISMISSED_KEY = 'update.recommendDismissed';

const READ = 'SELECT value FROM device_flags WHERE key = ?';
const WRITE = 'INSERT OR REPLACE INTO device_flags (key, value) VALUES (?, ?)';

export type DeviceFlags = ReturnType<typeof createDeviceFlags>;

/** 기기 단위 값 저장소. 계정과 무관합니다. */
export function createDeviceFlags(database: Database) {
  const read = async (key: string): Promise<string | null> =>
    (await database.getFirstAsync<{ value: string }>(READ, key))?.value ?? null;
  const write = async (key: string, value: string): Promise<void> => {
    await database.runAsync(WRITE, key, value);
  };

  return {
    /** 저장된 적 없으면 null입니다. */
    read,
    write,
    /** 저장된 적 없으면 false입니다. */
    readBoolean: async (key: string) => (await read(key)) === 'true',
    writeBoolean: (key: string, value: boolean) => write(key, String(value)),
    async remove(key: string): Promise<void> {
      await database.runAsync('DELETE FROM device_flags WHERE key = ?', key);
    },

    /** transaction 안에서 읽고 쓸 때만 씁니다. */
    readSync: (key: string) => database.getFirstSync<{ value: string }>(READ, key)?.value ?? null,
    writeSync(key: string, value: string): void {
      database.runSync(WRITE, key, value);
    },
  };
}
