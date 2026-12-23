import { randomUUID } from 'expo-crypto';

import type { AppError } from '@/core/api/app-error';
import { clockText, type TimeParts } from '@/core/l10n/date-format';
import type { PushMessaging } from '@/core/platform/push';
import type { ThisDevice } from '@/features/device/application/this-device';

export type NotificationAsker = ReturnType<typeof createNotificationAsker>;

/**
 * 아침 알림을 받을지 정해 이 기기에 저장합니다(D157 ②③). 같은 계정의 다른 기기는 그대로입니다. 화면을 열 때마다
 * 하나씩 만듭니다.
 *
 * 저장한 뒤 진입을 다시 계산하고, 다음 화면은 진입 갈래가 정합니다. 어느 단계든 실패하면 던지고, 다시 부르면
 * 끝내지 못한 것부터 합니다.
 */
export function createNotificationAsker(options: {
  push: Pick<PushMessaging, 'requestPermission' | 'token'>;
  thisDevice: Pick<ThisDevice, 'register' | 'updateNotification'>;
  refreshEntry: () => Promise<AppError | null>;
}) {
  const { push, thisDevice, refreshEntry } = options;
  /** 등록에 쓴 토큰과 요청 키. 같은 토큰으로 다시 시도하면 같은 키를 씁니다. */
  let registration: { token: string; key: string } | null = null;
  let isRegistered = false;

  async function save(setting: Parameters<ThisDevice['updateNotification']>[0]): Promise<void> {
    await thisDevice.updateNotification(setting);
    const entryError = await refreshEntry();
    if (entryError) throw entryError;
  }

  const turnOff = () => save({ status: 'disabled' });

  async function registerWith(token: string): Promise<void> {
    if (isRegistered) return;
    if (registration?.token !== token) registration = { token, key: randomUUID() };
    await thisDevice.register(registration.key);
    isRegistered = true;
  }

  return {
    /** 권한을 묻고 `time`에 받습니다. 거절하거나 토큰을 받지 못하면 보낼 곳이 없어 끔으로 저장합니다. */
    async allow(time: TimeParts): Promise<void> {
      const token = (await push.requestPermission()) ? await push.token() : null;
      if (token === null) {
        await turnOff();
        return;
      }
      await registerWith(token);
      await save({ status: 'enabled', time: clockText(time) });
    },

    /** 권한을 묻지 않고 넘어갑니다. */
    skip: turnOff,
  };
}
