import { hashKey } from '@tanstack/react-query';
import { createStore } from 'zustand/vanilla';

import type { components } from '@/core/api/gen/schema';
import type { AppLanguage } from '@/core/l10n/messages';
import { type CrashReporter, guardUnexpected } from '@/core/platform/crash-reporter';
import type { PushMessaging } from '@/core/platform/push';
import type { ThisDevice } from '@/features/device/application/this-device';

type Schemas = components['schemas'];
type NotificationSetting = Schemas['NotificationSetting'];

/** 저장하는 동안 그 줄을 막을 값. */
export type SettingsField = 'notification' | 'language' | 'signOut';

/**
 * 알림 저장의 결과(D157 ⑥). `permissionDenied`와 `tokenUnavailable`이면 저장하지 않았습니다.
 */
export type NotifySaveOutcome = 'saved' | 'permissionDenied' | 'tokenUnavailable';

export type SettingsService = ReturnType<typeof createSettingsService>;

/** 설정에서 저장하는 것(A59, A60, A63). 실패하면 `AppError`를 던지고, 화면은 이전 값 그대로입니다. */
export function createSettingsService(options: {
  push: Pick<PushMessaging, 'requestPermission' | 'token'>;
  thisDevice: Pick<ThisDevice, 'ensure' | 'register' | 'updateNotification'>;
  updateProfile: (patch: Schemas['ProfilePatch']) => Promise<unknown>;
  signOut: () => Promise<void>;
  reporter: CrashReporter;
}) {
  const { push, thisDevice, updateProfile, signOut, reporter } = options;
  /** 저장 중인 값들. */
  const saving = createStore<ReadonlySet<SettingsField>>(() => new Set());
  const running = new Map<SettingsField, { content: string; attempt: Promise<unknown> }>();

  /** 같은 값을 저장하는 중이면 다시 보내지 않고 그 결과를 함께 기다립니다. */
  function run<T>(field: SettingsField, value: unknown, action: () => Promise<T>): Promise<T> {
    const content = hashKey([value]);
    const current = running.get(field);
    if (current) {
      if (current.content === content) return current.attempt as Promise<T>;
      throw new Error(`${field}를 저장하는 중에는 다른 값을 저장할 수 없습니다`);
    }
    const attempt = guardUnexpected(reporter, action).finally(() => {
      running.delete(field);
      saving.setState(new Set(running.keys()), true);
    });
    running.set(field, { content, attempt });
    saving.setState(new Set(running.keys()), true);
    return attempt;
  }

  async function saveNotification(setting: NotificationSetting): Promise<NotifySaveOutcome> {
    const { notification } = await thisDevice.ensure();
    if (setting.status === 'enabled' && notification.status !== 'enabled') {
      // Android 13부터는 묻기 전과 거절을 구분하지 못해, 물은 결과로만 거절을 압니다.
      if (!(await push.requestPermission())) return 'permissionDenied';
      if ((await push.token()) === null) return 'tokenUnavailable';
      await thisDevice.register();
    }
    await thisDevice.updateNotification(setting);
    return 'saved';
  }

  return {
    saving,

    /** 이 기기의 아침 알림(D157 ③). 끔에서 켤 때만 권한을 묻고 토큰과 함께 다시 등록합니다. */
    setNotification: (setting: NotificationSetting) =>
      run('notification', setting, () => saveNotification(setting)),

    /** 저장한 응답이 새 사본이 되어 앱 전체가 그 언어로 바뀝니다(A60). */
    setLanguage: (language: AppLanguage) =>
      run('language', language, () => updateProfile({ language })),

    /** 진입 갈래가 다시 계산돼 시작 화면으로 갑니다(A63). */
    signOut: () => run('signOut', null, signOut),
  };
}
