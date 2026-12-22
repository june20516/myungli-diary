import { randomUUID } from 'expo-crypto';

import { type DeviceFlags, INSTALLATION_ID_KEY } from './device-flags';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/**
 * 이 설치의 id. 없거나 UUID v4 형식이 아니면 새로 만들어 저장합니다.
 * 비로그인 요청(`PreviewRequest`, `BirthHourRequest`)과 기기 등록에 씁니다.
 */
export async function installationId(flags: DeviceFlags): Promise<string> {
  const saved = await flags.read(INSTALLATION_ID_KEY);
  if (saved !== null && UUID_V4.test(saved)) return saved;
  const created = randomUUID().toLowerCase();
  await flags.write(INSTALLATION_ID_KEY, created);
  return created;
}
