import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from 'react';

import type { CalendarDate } from './calendar-date';
import { type Clock, subscribeToMinutes, todayIn } from './clock';
import { pickKnownTimezone, type WallTime, wallTimeIn } from './timezone';

interface ClockValue {
  readonly clock: Clock;
  /** "오늘"의 기준 시간대. */
  readonly timezone: string;
}

const ClockContext = createContext<ClockValue | null>(null);

/**
 * 아래 화면의 시계와 시간대를 정합니다.
 *
 * 시간대는 프로필, 기기, `FALLBACK_TIMEZONE` 순서입니다(A18). 모르는 이름은 건너뛰고 알립니다.
 */
export function ClockProvider({
  clock,
  profileTimezone,
  deviceTimezone,
  onUnknownTimezone,
  children,
}: {
  clock: Clock;
  /** 프로필 사본의 시간대. 사본이 없으면 null입니다. */
  profileTimezone: string | null;
  /** 기기 시간대를 읽습니다. 앱이 앞으로 돌아올 때 다시 읽습니다. */
  deviceTimezone: () => string | null;
  onUnknownTimezone: () => void;
  children: ReactNode;
}) {
  const device = useSyncExternalStore(useMinuteSubscription(clock), deviceTimezone);
  const { timezone, skippedUnknown } = pickKnownTimezone([profileTimezone, device]);

  useEffect(() => {
    if (skippedUnknown) onUnknownTimezone();
  }, [skippedUnknown, onUnknownTimezone]);

  const value = useMemo(() => ({ clock, timezone }), [clock, timezone]);
  return <ClockContext value={value}>{children}</ClockContext>;
}

export function useClock(): ClockValue {
  const value = use(ClockContext);
  if (value === null) throw new Error('ClockProvider 아래에서 불러야 합니다');
  return value;
}

/** 프로필 시간대의 오늘. 자정에 스스로 바뀝니다. */
export function useToday(): CalendarDate {
  const { clock, timezone } = useClock();
  return useSyncExternalStore(useMinuteSubscription(clock), () => todayIn(clock, timezone));
}

/** 초를 뗀 지금. 분마다 바뀝니다. */
export function useMinute(): Date {
  const { clock } = useClock();
  const minute = useSyncExternalStore(useMinuteSubscription(clock), () =>
    new Date(clock.now()).setUTCSeconds(0, 0),
  );
  return useMemo(() => new Date(minute), [minute]);
}

/** 지금이 `instant` 전인지. 그 순간에 바뀝니다(분 단위). */
export function useIsBefore(instant: Date): boolean {
  const { clock } = useClock();
  return useSyncExternalStore(useMinuteSubscription(clock), () => new Date(clock.now()) < instant);
}

/** 프로필 시간대의 벽시계. 분마다 바뀝니다. */
export function useWallTime(): WallTime {
  const { timezone } = useClock();
  const minute = useMinute();
  return useMemo(() => wallTimeIn(minute, timezone), [minute, timezone]);
}

const useMinuteSubscription = (clock: Clock) =>
  useCallback((onChange: () => void) => subscribeToMinutes(clock, onChange), [clock]);
