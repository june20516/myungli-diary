import { createStore } from 'zustand/vanilla';

import { type DailyRepository, likedReactionOf } from '../data/daily-repository';

import type { components } from '@/core/api/gen/schema';
import type { CalendarDate } from '@/core/clock/calendar-date';
import { type CrashReporter, guardUnexpected } from '@/core/platform/crash-reporter';
import type { SajuView } from '@/core/query/saju-queries';
import { writeCacheOrReport } from '@/core/storage/cache-first';

type Schemas = components['schemas'];
type SlotText = Pick<Schemas['SlotText'], 'slot' | 'reaction'>;

/** 눌러서 바뀐 문장의 좋아요 여부. 키는 날짜와 슬롯입니다. */
export type Likes = Readonly<Record<string, boolean>>;

/** 화면에 보일 좋아요 여부. 누른 적이 없으면 응답이 준 값입니다. */
export const isLiked = (likes: Likes, date: CalendarDate, text: SlotText): boolean =>
  likes[keyOf(date, text.slot)] ?? text.reaction === 'like';

const keyOf = (date: CalendarDate, slot: string): string => `${date}/${slot}`;

/** 누른 문장 하나. */
interface Pressed {
  readonly key: string;
  readonly date: CalendarDate;
  readonly slot: string;
  /** server가 가장 최근에 확인한 값. */
  confirmed: boolean;
  /** 사용자가 마지막으로 바란 값. */
  wanted: boolean;
  /** `confirmed`를 요청으로 확인한 때의 `epoch`. 요청한 적이 없으면 0입니다. */
  confirmedEpoch: number;
  isSending: boolean;
  /** 요청이 끝나면 버릴지. 요청 중에 오늘 화면이 그 날짜를 떠났습니다. */
  isLeft: boolean;
}

export type Reactions = ReturnType<typeof createReactions>;

/**
 * 문장 반응(좋아요). 누르면 바로 바꿔 보이고 server에 맞춥니다(A25).
 *
 * - 문장마다 요청은 한 번에 하나이고 마지막으로 바란 값만 보냅니다. 켰다 끄고 다시 켜면 더 보내지 않습니다.
 * - 실패하면 가장 최근에 확인한 값으로 돌아갑니다. 성공하면 그날 캐시의 반응도 고칩니다.
 * - 새 응답이 오면 그 응답을 따릅니다. 다만 응답이 받기 시작한 뒤에 확인한 반응은 응답이 모를 수 있어 지킵니다.
 */
export function createReactions(options: {
  repository: Pick<DailyRepository, 'setReaction' | 'patchCachedReaction'>;
  /** 그 날짜 응답의 캐시 키. 캐시가 없으면 null입니다. */
  cacheKeyOf: (date: CalendarDate) => string | null;
  reporter: CrashReporter;
}) {
  const { repository, cacheKeyOf, reporter } = options;
  const store = createStore<Likes>(() => ({}));
  const pressed = new Map<string, Pressed>();
  let epoch = 0;
  let shownDate: CalendarDate | null = null;

  const show = ({ key }: Pressed, liked: boolean) => {
    store.setState({ [key]: liked });
  };

  function drop({ key }: Pressed): void {
    pressed.delete(key);
    const { [key]: _dropped, ...others } = store.getState();
    store.setState(others, true);
  }

  const patchCache = ({ date, slot }: Pressed, liked: boolean): Promise<void> =>
    writeCacheOrReport(async () => {
      const cacheKey = cacheKeyOf(date);
      if (cacheKey !== null) await repository.patchCachedReaction(cacheKey, slot, liked);
    }, reporter);

  /** 바란 값과 server의 값이 같아질 때까지 보냅니다. */
  async function send(item: Pressed): Promise<void> {
    item.isSending = true;
    try {
      while (item.wanted !== item.confirmed) {
        const target = item.wanted;
        await repository.setReaction(item.date, item.slot, target);
        item.confirmed = target;
        epoch += 1;
        item.confirmedEpoch = epoch;
        await patchCache(item, target);
      }
    } catch (error) {
      item.wanted = item.confirmed;
      show(item, item.confirmed);
      throw error;
    } finally {
      item.isSending = false;
      if (item.isLeft) drop(item);
    }
  }

  return {
    store,
    /** 반응이 확인된 횟수. 응답이 어느 반응까지 아는지 가립니다. */
    epoch: () => epoch,

    /** 반응을 뒤집습니다. 이미 보내는 중이면 바란 값만 적고 끝냅니다. 실패하면 `AppError`를 던집니다. */
    async toggle(date: CalendarDate, text: SlotText): Promise<void> {
      const key = keyOf(date, text.slot);
      const confirmed = text.reaction === 'like';
      const item = pressed.get(key) ?? {
        ...{ key, date, slot: text.slot, confirmed, wanted: confirmed },
        ...{ confirmedEpoch: 0, isSending: false, isLeft: false },
      };
      pressed.set(key, item);
      item.wanted = !item.wanted;
      show(item, item.wanted);
      if (!item.isSending) await guardUnexpected(reporter, () => send(item));
    },

    /** 오늘 화면이 새 응답을 받았습니다. 그 날짜와 막 떠난 날짜의 문장만 맞춥니다. */
    received(date: CalendarDate, view: SajuView<Schemas['Daily']>): void {
      const leftDate = shownDate === date ? null : shownDate;
      shownDate = date;
      for (const item of [...pressed.values()]) {
        if (item.date === leftDate) {
          if (item.isSending) item.isLeft = true;
          else drop(item);
        }
        if (item.date === date) follow(item, view);
      }
    },
  };

  function follow(item: Pressed, view: SajuView<Schemas['Daily']>): void {
    if (item.confirmedEpoch > view.epoch) {
      // 이 응답이 캐시를 덮었을 수 있어 다시 고칩니다.
      if (!item.isSending) void patchCache(item, item.confirmed);
    } else if (!item.isSending) {
      drop(item);
    } else if (!view.fromCache) {
      item.confirmed = likedReactionOf(view.response, item.slot) ?? item.confirmed;
    }
  }
}
