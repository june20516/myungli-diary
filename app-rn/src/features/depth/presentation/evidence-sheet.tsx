import { useCalendars } from 'expo-localization';
import { useEffect, useEffectEvent, useState } from 'react';
import { useStore } from 'zustand';

import type { EvidenceStatus, EvidenceUnlock } from '../application/evidence-unlock';
import type { EvidenceRequest } from '../model/depth-content';

import { unlockUntilText } from './unlock-until-text';

import type { AppError } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import { useClock } from '@/core/clock/clock-context';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import { errorMessage } from '@/core/l10n/problem-messages';
import {
  type EvidenceSectionContent,
  EvidenceSheetBody,
  type EvidenceSheetBodyProps,
} from '@/design/components/depth/evidence-sheet-body';
import { useToast } from '@/design/components/feedback/toast';
import { useLastDefined } from '@/design/components/feedback/use-last-defined';
import { SheetScreenState } from '@/design/components/frame/sheet-screen-state';
import type { InsightService } from '@/features/monetization/application/insight-service';

export interface EvidenceSheetProps {
  tags: EvidenceRequest['tags'] | undefined;
  sentence: EvidenceRequest['sentence'] | undefined;
  /** 근거를 담은 응답의 지금 상태와 내용. */
  status: EvidenceStatus;
  content: EvidenceSheetBodyProps['sections'];
  /** 이 시트의 잠금 해제 흐름을 만듭니다. 시트가 열릴 때 한 번 부릅니다. */
  createUnlock: (status: EvidenceStatus) => EvidenceUnlock;
  insight: InsightService;
  /** 광고 제거권 화면을 시트 위에 엽니다. */
  onPass: () => void;
  /** 열렸는데 보일 문장이 하나도 없을 때. 빈 안내가 있는 구역은 없는 것으로 보지 않습니다. */
  onEmpty?: (() => void) | undefined;
}

/**
 * 근거 시트(`evidence-sheet`). 열린 뒤에는 응답이 다시 잠겨도(자정, 권한 만료) 닫을 때까지 보던 근거를 그립니다
 * (D132).
 */
export function EvidenceSheet({
  status,
  content,
  tags,
  sentence,
  createUnlock,
  insight,
  onPass,
  onEmpty,
}: EvidenceSheetProps) {
  const messages = useMessages();
  const [unlock] = useState(() => createUnlock(status));
  const { access, isAdReady, isRefreshing, refreshError } = useStore(unlock.store);
  useUnlockFlow(unlock, status);

  const isUnlocked = access === 'unlocked';
  const lastUnlocked = useLastDefined(status.access === 'unlocked' ? content : undefined);
  const sections = isUnlocked ? (lastUnlocked ?? content) : content;
  // 흐름이 먼저 열리고 열린 응답은 다음 그리기에 옵니다. 그 응답으로만 비었는지 봅니다.
  useNotifyEmpty(lastUnlocked && !Object.values(lastUnlocked).some(hasSomething), onEmpty);
  const unlockTag = useUnlockTag(insight, isUnlocked);
  return (
    <SheetScreenState
      state={{
        data: refreshError ? undefined : access,
        error: refreshError ?? null,
        isFetching: isRefreshing ?? false,
      }}
      onRetry={unlock.retry}
      skeleton={null}
      dataWithNotice={(shownAccess) => (
        <EvidenceSheetBody
          access={shownAccess}
          title={messages.evidenceSheetTitle}
          targetTags={tags ?? []}
          target={sentence}
          sections={sections}
          loading={isRefreshing ?? false}
          unlockTag={unlockTag}
          onWatchAd={isAdReady ? () => void unlock.watchAd() : undefined}
          onPass={onPass}
        />
      )}
    />
  );
}

const hasSomething = ({ texts = [], emptyText }: EvidenceSectionContent): boolean =>
  texts.length > 0 || emptyText !== undefined;

function useNotifyEmpty(isEmpty: boolean | undefined, onEmpty: (() => void) | undefined): void {
  const notify = useEffectEvent(() => onEmpty?.());
  useEffect(() => {
    if (isEmpty) notify();
  }, [isEmpty]);
}

/** 시트가 열려 있는 동안 흐름을 돌리고, 광고를 봤는데 열지 못하면 토스트로 알립니다. */
function useUnlockFlow(unlock: EvidenceUnlock, { access, canWatchAd }: EvidenceStatus): void {
  const messages = useMessages();
  const showToast = useToast();
  const notify = useEffectEvent((error: AppError | null) => {
    showToast(error ? errorMessage(messages, error) : messages.evidenceSheetUnlockFailed);
  });
  useEffect(
    () =>
      unlock.start((error) => {
        notify(error);
      }),
    [unlock],
  );
  useEffect(() => {
    unlock.follow({ access, canWatchAd });
  }, [unlock, access, canWatchAd]);
}

/** 언제까지 열려 있는지. 열린 뒤 권한을 모르면 한 번 묻고, 한 번 알면 시트를 닫을 때까지 바꾸지 않습니다. */
function useUnlockTag(insight: InsightService, isUnlocked: boolean): string | undefined {
  const messages = useMessages();
  const language = useLanguage();
  const { timezone } = useClock();
  const [{ uses24hourClock }] = useCalendars();
  const current = useStore(insight.current);
  const [known, setKnown] = useState<components['schemas']['Insight'] | null>(null);
  if (isUnlocked && known === null && current !== null) setKnown(current);

  const isUnknown = isUnlocked && known === null && current === null;
  useEffect(() => {
    // 묻지 못하면 꼬리표를 그리지 않습니다.
    if (isUnknown) insight.ask().catch(() => undefined);
  }, [insight, isUnknown]);

  if (!isUnlocked || !known) return undefined;
  const is24Hour = uses24hourClock ?? false;
  return unlockUntilText(known, { messages, language, timezone, is24Hour }) ?? undefined;
}
