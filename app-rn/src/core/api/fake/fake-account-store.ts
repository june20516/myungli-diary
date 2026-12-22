import type { components } from '../gen/schema';

import { FakeProblem, isObject, objectOf } from './fake-problem';
import type { FakeResponse } from './fixtures';

type Schemas = components['schemas'];
type Profile = Schemas['Profile'];
type NotificationSetting = Schemas['NotificationSetting'];

const PROFILE_PATCH_FIELDS = ['honorific', 'language', 'currentTimezone', 'birth', 'notification'];
/** 시나리오에 `registerDevice` 파일이 없을 때 쓰는 기기 id. */
const DEFAULT_DEVICE_ID = '7c1e4a52-9b3d-4e08-a6f1-2d5b8c0e9f34';

/** 대역 서버가 기억하는 프로필과 이 기기. 저장한 값을 다음 응답이 이어 갑니다. */
export function createFakeAccountStore() {
  let profile: Profile | undefined;
  /** 이번 실행에서 만든 새 계정인지. 새 계정의 기기 알림은 아직 정하지 않은 상태입니다. */
  let isNewProfile = false;
  let device: { id: string; notification: NotificationSetting } | undefined;

  return {
    /** 답은 fixture 그대로이고, 뒤의 읽기와 고치기가 그 프로필에서 이어 갑니다. */
    rememberCreated(fixture: FakeResponse): void {
      profile = profileIn(fixture) ?? profile;
      isNewProfile = true;
    },

    /** 보낸 필드만 덮습니다(merge-patch). 처음 프로필은 fixture의 프로필입니다. */
    updateProfile(body: unknown, fixture: FakeResponse): FakeResponse | undefined {
      const base = profile ?? profileIn(fixture);
      if (!base) return undefined;
      const patch = Object.entries(objectOf(body)).filter(([field]) =>
        PROFILE_PATCH_FIELDS.includes(field),
      );
      profile = { ...base, ...Object.fromEntries(patch) };
      return { status: 200, body: { ...objectOf(fixture.body), profile } };
    },

    /** 저장한 프로필. 없으면 `updateProfile` fixture의 프로필입니다. */
    savedProfile: (updateFixtures: readonly FakeResponse[]): Profile | undefined =>
      profile ?? updateFixtures.map(profileIn).find((found) => found !== undefined),

    /** 기기의 알림은 처음 등록할 때 fixture 값으로 정하고, 바꾸면 그 값을 기억합니다(D157 ③). */
    registerDevice(body: unknown, fixture: FakeResponse | undefined): Schemas['Device'] {
      const { installationId, platform } = objectOf(body) as Partial<Schemas['DeviceInput']>;
      const known = fixture?.body as Schemas['Device'] | undefined;
      device ??= {
        id: known?.id ?? DEFAULT_DEVICE_ID,
        notification:
          !isNewProfile && known?.notification ? known.notification : { status: 'not_asked' },
      };
      return {
        ...device,
        ...(installationId && { installationId }),
        platform: platform ?? 'android',
      };
    },

    updateDeviceNotification(id: string | undefined, body: unknown): Schemas['Device'] {
      if (!device || id !== device.id) {
        throw new FakeProblem(404, 'device.not_found', `기기가 없습니다: ${id ?? ''}`);
      }
      device = { id: device.id, notification: objectOf(body) as NotificationSetting };
      return { ...device, platform: 'android' };
    },
  };
}

function profileIn({ status, body }: FakeResponse): Profile | undefined {
  if (status !== 200 || !isObject(body)) return undefined;
  return isObject(body.profile) ? (body.profile as Profile) : undefined;
}
