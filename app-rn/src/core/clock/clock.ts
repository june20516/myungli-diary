import { AppState } from 'react-native';

import type { CalendarDate } from './calendar-date';
import { dateIn, noonOf } from './timezone';

const MS_PER_MINUTE = 60_000;

/** 현재 시각의 출처. 시험과 fake 모드가 고정된 시계를 넣습니다. */
export interface Clock {
  now(): Date;
  /** 시간이 흐르는 시계인지. */
  readonly advances: boolean;
}

export const systemClock: Clock = { now: () => new Date(), advances: true };

export const fixedClock = (instant: Date): Clock => ({ now: () => instant, advances: false });

/** `date`의 현지 정오에 고정된 시계. fake 모드가 시나리오의 오늘로 씁니다. */
export const noonClockOn = (date: CalendarDate, timezone: string): Clock =>
  fixedClock(noonOf(date, timezone));

export const todayIn = (clock: Clock, timezone: string): CalendarDate =>
  dateIn(clock.now(), timezone);

/**
 * 분이 바뀔 때와 앱이 앞으로 돌아올 때 알립니다. 돌려준 함수를 부르면 멈춥니다.
 *
 * 시계가 아직 같은 분인데 일찍 깨어나면 남은 만큼 다시 기다립니다.
 */
export function subscribeToMinutes(clock: Clock, onChange: () => void): () => void {
  if (!clock.advances) return () => undefined;

  let timer: ReturnType<typeof setTimeout>;
  const schedule = () => {
    timer = setTimeout(
      () => {
        schedule();
        onChange();
      },
      MS_PER_MINUTE - (clock.now().getTime() % MS_PER_MINUTE),
    );
  };
  schedule();
  // 뒤에 있는 동안에는 타이머가 멈출 수 있습니다.
  const appState = AppState.addEventListener('change', (state) => {
    if (state !== 'active') return;
    clearTimeout(timer);
    schedule();
    onChange();
  });

  return () => {
    clearTimeout(timer);
    appState.remove();
  };
}
