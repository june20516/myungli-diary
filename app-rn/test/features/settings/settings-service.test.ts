import { FakeCrashReporter } from '../../support/fake-crash-reporter';
import { FakePush } from '../../support/fake-push';

import { OfflineError, UnexpectedError } from '@/core/api/app-error';
import { createSettingsService } from '@/features/settings/application/settings-service';

function setUp(failure: Error) {
  const reporter = new FakeCrashReporter();
  const fail = () => Promise.reject(failure);
  const settings = createSettingsService({
    push: new FakePush(),
    thisDevice: { ensure: fail, register: fail, updateNotification: fail },
    updateProfile: fail,
    signOut: fail,
    reporter,
  });
  const saves = [
    () => settings.setNotification({ status: 'disabled' }),
    () => settings.setLanguage('en'),
    () => settings.signOut(),
  ];
  return { reporter, saves };
}

test('저장하다 난 예상 밖 오류는 보고하고 일반 오류로 던집니다(D64)', async () => {
  const { reporter, saves } = setUp(new Error('플랫폼 오류'));
  for (const save of saves) await expect(save()).rejects.toBeInstanceOf(UnexpectedError);
  expect(reporter.errors).toHaveLength(3);
});

test('연결 오류처럼 아는 오류는 그대로 던지고 보고하지 않습니다', async () => {
  const { reporter, saves } = setUp(new OfflineError());
  for (const save of saves) await expect(save()).rejects.toBeInstanceOf(OfflineError);
  expect(reporter.errors).toEqual([]);
});
