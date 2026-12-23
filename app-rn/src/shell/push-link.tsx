import { useEffect, useEffectEvent } from 'react';

import { useOpenLocation } from './entry-gate';

import { pathOf, type ScreenId } from '@/core/ia/ia';
import { useMessages } from '@/core/l10n/messages-context';
import type { PushMessaging } from '@/core/platform/push';
import { nameMorningChannel } from '@/core/platform/push-channel';

/** 알림을 누르면 그 화면을 열고(IA `system-push`), Android 알림 채널의 이름을 앱 언어로 둡니다. */
export function PushLink({ push }: { push: PushMessaging }) {
  const openLocation = useOpenLocation();
  const { systemPushChannelMorning } = useMessages();

  useEffect(() => {
    void nameMorningChannel(systemPushChannelMorning);
  }, [systemPushChannelMorning]);

  const open = useEffectEvent((screenId: ScreenId) => {
    openLocation(pathOf(screenId));
  });
  useEffect(() => {
    let isActive = true;
    void push.initialOpen().then((screenId) => {
      if (isActive && screenId !== null) open(screenId);
    });
    const stop = push.onOpen((screenId) => {
      open(screenId);
    });
    return () => {
      isActive = false;
      stop();
    };
  }, [push]);
  return null;
}
