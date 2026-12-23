import { ProblemError } from '@/core/api/app-error';
import { type ApiClient, dataOf } from '@/core/api/client';
import type { components } from '@/core/api/gen/schema';
import { type DeviceFlags, REGISTERED_DEVICE_ID_KEY } from '@/core/storage/device-flags';

export type Device = components['schemas']['Device'];
export type NotificationSetting = components['schemas']['NotificationSetting'];
type DeviceInput = components['schemas']['DeviceInput'];

export type DeviceRepository = ReturnType<typeof createDeviceRepository>;

/** 이 설치본을 server의 기기로 등록하고 알림 설정을 저장합니다. 실패는 `AppError`로 던집니다. */
export function createDeviceRepository(api: ApiClient, flags: DeviceFlags) {
  return {
    /** 등록하고 기기 id를 남깁니다. `idempotencyKey`는 사용자 동작마다 하나이고 재시도에도 같습니다. */
    async register(input: DeviceInput, idempotencyKey: string): Promise<Device> {
      const device = await dataOf(
        api.POST('/v1/devices', {
          params: { header: { 'Idempotency-Key': idempotencyKey } },
          body: input,
        }),
      );
      await flags.write(REGISTERED_DEVICE_ID_KEY, device.id);
      return device;
    },

    updateNotification: (id: string, notification: NotificationSetting): Promise<Device> =>
      dataOf(
        api.PUT('/v1/devices/{id}/notification', { params: { path: { id } }, body: notification }),
      ),

    /** 이미 없는 기기면 성공으로 봅니다. 저장된 id는 새 등록의 것일 수 있어 건드리지 않습니다. */
    async delete(id: string): Promise<void> {
      try {
        await api.DELETE('/v1/devices/{id}', { params: { path: { id } } });
      } catch (error) {
        if (!(error instanceof ProblemError && error.code === 'device.not_found')) throw error;
      }
    },
  };
}
