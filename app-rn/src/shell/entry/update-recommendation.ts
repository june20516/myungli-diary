import { type AppVersion, formatAppVersion, isOlder, parseAppVersion } from './app-version';

import type { components } from '@/core/api/gen/schema';
import { type DeviceFlags, UPDATE_RECOMMEND_DISMISSED_KEY } from '@/core/storage/device-flags';

type AppConfig = components['schemas']['AppConfig'];

export type UpdateRecommendation = ReturnType<typeof createUpdateRecommendation>;

/** 권장 업데이트를 권할지 정합니다(D154). 최소 버전 미만은 진입 계산이 먼저 막습니다. */
export function createUpdateRecommendation(options: {
  flags: DeviceFlags;
  platform: 'ios' | 'android';
  appVersion: string;
}) {
  const { flags, platform, appVersion } = options;
  const shown = new Set<string>();

  /** 필드가 없거나 `0.0.0`이거나 해석할 수 없으면 권장 없음입니다. 막는 화면이 아니라 앱을 멈추지 않습니다. */
  function recommendedIn(config: AppConfig): AppVersion | null {
    const app = parseAppVersion(appVersion);
    const recommended = parseAppVersion(config.recommendedVersion?.[platform] ?? '');
    return app && recommended && isOlder(app, recommended) ? recommended : null;
  }

  return {
    /** 지금 권할 버전. 없거나, "나중에"를 고른 버전보다 높지 않으면 null입니다. */
    async find(config: AppConfig): Promise<string | null> {
      const recommended = recommendedIn(config);
      if (!recommended) return null;
      const dismissed = parseAppVersion((await flags.read(UPDATE_RECOMMEND_DISMISSED_KEY)) ?? '');
      const isDismissed = dismissed !== null && !isOlder(dismissed, recommended);
      return isDismissed ? null : formatAppVersion(recommended);
    },

    /** 이번 실행에서 처음 띄우는 버전이면 true입니다. 스토어에 다녀와도 다시 묻지 않게 합니다. */
    claim(version: string): boolean {
      const isFirst = !shown.has(version);
      shown.add(version);
      return isFirst;
    },

    /** "나중에". 이 버전으로는 다시 묻지 않습니다. */
    dismiss: (version: string): Promise<void> =>
      flags.write(UPDATE_RECOMMEND_DISMISSED_KEY, version),
  };
}
