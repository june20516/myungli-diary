import { useEffect, useEffectEvent } from 'react';
import { useStore } from 'zustand';

import { useAppServices } from '../app-services-context';

import type { components } from '@/core/api/gen/schema';
import { useMessages } from '@/core/l10n/messages-context';
import { guardUnexpected } from '@/core/platform/crash-reporter';
import { openStore } from '@/core/platform/store-launcher';
import { useDialogs } from '@/design/components/feedback/feedback-host';

/**
 * 권장 업데이트 대화창(`today.update-recommend.*`, D154)을 띄우는 자리. 오늘 화면에 둡니다.
 * 바깥 누르기와 뒤로 가기도 "나중에"입니다.
 */
export function UpdateRecommendPrompt() {
  const { entry, updateRecommendation, reporter } = useAppServices();
  const config = useStore(entry.store, ({ snapshot }) =>
    snapshot?.entry === 'ready' ? snapshot.config : null,
  );
  const dialogs = useDialogs();
  const messages = useMessages();

  const ask = useEffectEvent(async (version: string) => {
    const wantsUpdate = await dialogs.ask({
      variant: 'confirm',
      title: messages.todayUpdateRecommendHead,
      body: messages.todayUpdateRecommendBody,
      confirm: messages.todayUpdateRecommendCtaUpdate,
      cancel: messages.todayUpdateRecommendCtaLater,
      testID: 'today.update-recommend.head',
    });
    await (wantsUpdate ? openStore() : updateRecommendation.dismiss(version));
  });

  const prompt = useEffectEvent(
    async (latest: components['schemas']['AppConfig'], isActive: () => boolean) => {
      const version = await updateRecommendation.find(latest);
      if (version === null || !isActive() || !updateRecommendation.claim(version)) return;
      await ask(version);
    },
  );

  useEffect(() => {
    if (!config) return;
    let isActive = true;
    // 권하는 안내라 실패는 보고만 하고 알리지 않습니다.
    guardUnexpected(reporter, () => prompt(config, () => isActive)).catch(() => undefined);
    return () => {
      isActive = false;
    };
  }, [config, reporter]);
  return null;
}
