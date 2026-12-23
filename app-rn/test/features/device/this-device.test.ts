import { FakeCrashReporter } from '../../support/fake-crash-reporter';
import { FakePush } from '../../support/fake-push';
import { openTestDatabase } from '../../support/node-database';
import { settleAll } from '../../support/settle-all';

import { OfflineError, ProblemError } from '@/core/api/app-error';
import { createApiClient } from '@/core/api/client';
import { createDeviceFlags, REGISTERED_DEVICE_ID_KEY } from '@/core/storage/device-flags';
import { installationId } from '@/core/storage/installation-id';
import { startDeviceRegistrar } from '@/features/device/application/device-registrar';
import { createThisDevice } from '@/features/device/application/this-device';
import {
  createDeviceRepository,
  type NotificationSetting,
} from '@/features/device/data/device-repository';

interface Registration {
  installationId: string;
  fcmToken?: string;
  platform: string;
}

/** 기기 id가 `device-<설치 id>`라 토큰이 바뀌어도 같은 기기인 server. */
class DeviceServer {
  readonly registered: Registration[] = [];
  readonly keys: (string | null)[] = [];
  readonly deleted: string[] = [];
  notification: NotificationSetting = { status: 'not_asked' };
  registerError: Error | null = null;
  deleteError: Error | null = null;
  /** 있으면 등록이 이것이 끝날 때까지 기다립니다. */
  gate: Promise<void> | null = null;

  readonly send = async (request: Request): Promise<Response> => {
    const id = /devices\/([^/]+)/.exec(request.url)?.[1] ?? '';
    if (request.method === 'DELETE') {
      this.deleted.push(id);
      if (this.deleteError) throw this.deleteError;
      return new Response(null, { status: 204 });
    }
    if (request.method === 'PUT') {
      this.notification = (await request.json()) as NotificationSetting;
      return Response.json({ id, platform: 'android', notification: this.notification });
    }
    const body = (await request.json()) as Registration;
    await this.gate;
    if (this.registerError) throw this.registerError;
    this.registered.push(body);
    this.keys.push(request.headers.get('Idempotency-Key'));
    const device = {
      ...body,
      id: `device-${body.installationId}`,
      notification: this.notification,
    };
    return Response.json(device, { status: 201 });
  };
}

function setUp() {
  const server = new DeviceServer();
  const push = new FakePush();
  const reporter = new FakeCrashReporter();
  const flags = createDeviceFlags(openTestDatabase());
  const api = createApiClient({ baseUrl: 'https://api.test', fetch: server.send });
  const devices = createDeviceRepository(api, flags);
  const device = createThisDevice({ devices, flags, push, platform: 'android', reporter });
  return { server, push, reporter, flags, devices, device, current: () => device.store.getState() };
}

function gate() {
  let open: () => void = () => undefined;
  const promise = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { promise, open };
}

describe('이 기기', () => {
  test('알림 권한이 없으면 설치 id로 토큰 없이 등록합니다(D157 ③)', async () => {
    const { server, push, flags, device, current } = setUp();
    push.isGranted = false;
    const registered = await device.ensure();
    const installation = await installationId(flags);
    expect(server.registered).toEqual([{ installationId: installation, platform: 'android' }]);
    expect(registered.notification.status).toBe('not_asked');
    expect(current()).toEqual(registered);
    expect(await flags.read(REGISTERED_DEVICE_ID_KEY)).toBe(`device-${installation}`);
  });

  test('알림 권한이 있으면 토큰과 함께 등록합니다', async () => {
    const { server, device } = setUp();
    await device.ensure();
    expect(server.registered[0]?.fcmToken).toBe('t1');
  });

  test('겹쳐 불러도 이번 실행에서 한 번만 등록합니다', async () => {
    const { server, device } = setUp();
    await Promise.all([device.ensure(), device.ensure()]);
    await device.ensure();
    expect(server.registered).toHaveLength(1);
  });

  test('앞선 등록이 끝나면 지금 값으로 다시 등록합니다', async () => {
    const { server, push, device } = setUp();
    const { promise, open } = gate();
    server.gate = promise;
    push.isGranted = false;
    const first = device.ensure();
    await settleAll();
    // 앞선 등록이 끝나기 전에 권한을 받았습니다.
    push.isGranted = true;
    const second = device.register('retry-key');
    open();
    await Promise.all([first, second]);
    expect(server.registered.map(({ fcmToken }) => fcmToken)).toEqual([undefined, 't1']);
    expect(server.keys[1]).toBe('retry-key');
  });

  test('앞선 등록이 실패해도 다시 등록합니다', async () => {
    const { server, device } = setUp();
    server.registerError = new OfflineError();
    const first = device.ensure();
    const second = device.register();
    await expect(first).rejects.toThrow(OfflineError);
    await expect(second).rejects.toThrow(OfflineError);
    server.registerError = null;
    await device.ensure();
    expect(server.registered).toHaveLength(1);
  });

  test('설치 id 전에 토큰으로 등록한 기기가 남아 있으면 지웁니다', async () => {
    const { server, flags, device } = setUp();
    await flags.write(REGISTERED_DEVICE_ID_KEY, 'device-t0');
    const { id } = await device.ensure();
    expect(server.deleted).toEqual(['device-t0']);
    expect(await flags.read(REGISTERED_DEVICE_ID_KEY)).toBe(id);
  });

  test('남은 기기를 지우지 못해도 등록은 끝납니다', async () => {
    const { server, flags, reporter, device, current } = setUp();
    await flags.write(REGISTERED_DEVICE_ID_KEY, 'device-t0');
    server.deleteError = new TypeError('플러그인 오류');
    await device.ensure();
    expect(current()).not.toBeNull();
    expect(reporter.errors).toEqual([{ errorType: 'TypeError' }]);
  });

  test('같은 기기면 지우지 않습니다', async () => {
    const { server, device } = setUp();
    await device.ensure();
    await device.register();
    expect(server.deleted).toEqual([]);
  });

  test('알림을 저장하면 이 기기의 값이 바뀝니다', async () => {
    const { server, device, current } = setUp();
    await device.updateNotification({ status: 'enabled', time: '07:30' });
    expect(current()?.notification.time).toBe('07:30');
    expect(server.registered).toHaveLength(1);
  });

  test('로그아웃 전에 시작한 등록의 응답은 남지 않습니다', async () => {
    const { server, device, current } = setUp();
    const { promise, open } = gate();
    server.gate = promise;
    const pending = device.ensure();
    await settleAll();
    device.forget();
    open();
    await pending;
    expect(current()).toBeNull();
  });
});

describe('권한이 꺼진 기기의 알림(D157 ⑥, #1699)', () => {
  const enabled = { status: 'enabled', time: '07:30' } as const;

  test('켬이면 끔으로 저장하고, 권한이 돌아와도 켜지 않습니다', async () => {
    const { server, push, device, current } = setUp();
    await device.updateNotification(enabled);
    push.isGranted = false;
    await Promise.all([device.disableIfPermissionOff(), device.disableIfPermissionOff()]);
    expect(server.notification).toEqual({ status: 'disabled' });
    push.isGranted = true;
    await device.disableIfPermissionOff();
    expect(current()?.notification.status).toBe('disabled');
  });

  test('권한이 있거나 등록 전이면 바꾸지 않습니다', async () => {
    const { server, push, device } = setUp();
    push.isGranted = false;
    await device.disableIfPermissionOff();
    expect(server.registered).toEqual([]);
    push.isGranted = true;
    await device.updateNotification(enabled);
    await device.disableIfPermissionOff();
    expect(server.notification).toEqual(enabled);
  });

  test('권한을 읽는 사이 로그아웃했으면 바꾸지 않습니다', async () => {
    const { server, push, device } = setUp();
    await device.updateNotification(enabled);
    push.isGranted = false;
    const checking = device.disableIfPermissionOff();
    device.forget();
    await checking;
    expect(server.notification).toEqual(enabled);
  });
});

describe('토큰 변경', () => {
  async function registered() {
    const context = setUp();
    const { device, push, reporter } = context;
    const registrar = startDeviceRegistrar({ thisDevice: device, push, reporter });
    registrar.entryChanged(true);
    await device.ensure();
    return { ...context, registrar };
  }
  const tokens = ({ registered: sent }: DeviceServer) => sent.map(({ fcmToken }) => fcmToken);

  test('같은 설치 id로 새 토큰을 등록합니다', async () => {
    const { server, push } = await registered();
    push.refresh('t2');
    await settleAll();
    expect(tokens(server)).toEqual(['t1', 't2']);
    expect(new Set(server.registered.map((sent) => sent.installationId)).size).toBe(1);
    expect(server.deleted).toEqual([]);
  });

  test('이번 실행에서 등록하기 전이면 등록하지 않습니다', async () => {
    const { server, push, device, reporter } = setUp();
    startDeviceRegistrar({ thisDevice: device, push, reporter }).entryChanged(true);
    push.refresh('t2');
    await settleAll();
    expect(server.registered).toEqual([]);
  });

  test('진입이 ready가 아니면 등록하지 않습니다', async () => {
    const { server, push, registrar } = await registered();
    registrar.entryChanged(false);
    push.refresh('t2');
    await settleAll();
    expect(tokens(server)).toEqual(['t1']);
  });

  test('로그아웃하면 기기를 지우지 않고 등록만 잊습니다(AQ4-A2)', async () => {
    const { server, push, registrar, current } = await registered();
    registrar.releaseForSignOut();
    expect(current()).toBeNull();
    push.refresh('t2');
    await settleAll();
    expect(tokens(server)).toEqual(['t1']);
    expect(server.deleted).toEqual([]);
  });

  test('로그아웃하는 사이 다시 등록돼도 토큰 변경으로는 등록하지 않습니다', async () => {
    const { server, push, registrar, device } = await registered();
    registrar.releaseForSignOut();
    await device.ensure();
    push.refresh('t2');
    await settleAll();
    expect(tokens(server)).toEqual(['t1', 't1']);
    registrar.entryChanged(false);
    registrar.entryChanged(true);
    push.refresh('t3');
    await settleAll();
    expect(tokens(server)).toEqual(['t1', 't1', 't3']);
  });

  test('토큰이 잇달아 바뀌는 사이 로그아웃하면 기다리던 등록을 보내지 않습니다', async () => {
    const { server, push, registrar, current } = await registered();
    const { promise, open } = gate();
    server.gate = promise;
    push.refresh('t2');
    await settleAll();
    push.refresh('t3');
    await settleAll();
    registrar.releaseForSignOut();
    open();
    await settleAll();
    await settleAll();
    expect(tokens(server)).toEqual(['t1', 't2']);
    expect(current()).toBeNull();
  });

  test('예상 밖 오류는 요약만, 오프라인은 아무것도 보고하지 않습니다', async () => {
    const { server, push, reporter } = await registered();
    server.registerError = new OfflineError();
    push.refresh('t2');
    await settleAll();
    expect(reporter.errors).toEqual([]);
    server.registerError = new TypeError('플러그인 오류');
    push.refresh('t3');
    await settleAll();
    expect(reporter.errors).toEqual([{ errorType: 'TypeError' }]);
  });
});

test('이미 없는 기기를 지우면 성공으로 봅니다', async () => {
  const { server, devices } = setUp();
  const problem = (code: string, status: number) =>
    new ProblemError({ code, status, fieldErrors: [], traceId: '' });
  server.deleteError = problem('device.not_found', 404);
  await expect(devices.delete('gone')).resolves.toBeUndefined();
  server.deleteError = problem('internal', 500);
  await expect(devices.delete('gone')).rejects.toThrow(ProblemError);
});
