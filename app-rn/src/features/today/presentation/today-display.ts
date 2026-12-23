import { virtueSlotId } from '../model/daily-slots';

import { luckyItemsOf, type TodayLuckyItem } from './lucky-items';

import type { components } from '@/core/api/gen/schema';
import { isBlankText } from '@/core/api/rendered-text';
import { ganjiTextOf } from '@/core/l10n/ganji';
import type { AppLanguage, Messages } from '@/core/l10n/messages';
import { dayKindName, type GanjiText } from '@/core/l10n/saju-labels';
import {
  dayVirtueGlyphs,
  tagGlyphs,
  tenGodGroupGlyphs,
} from '@/design/components/sentence/hanja-glyphs';
import type { GlossaryNames } from '@/features/glossary/model/glossary-names';

type Schemas = components['schemas'];
type Daily = Schemas['Daily'];
type RenderedText = Schemas['RenderedText'];

/** 오늘 화면에 보이는 대표 태그의 상한. */
const MAX_FEATURED_TAGS = 2;

/** 한자와 이름을 보이는 태그. */
export interface TagContent {
  readonly glyph: string;
  readonly label: string;
}

/** 대표 태그. `rank`는 응답에서의 순서로, 사주 기운 시트가 이 순서로 엽니다(A113). */
export interface FeaturedTag extends TagContent {
  readonly rank: number;
  readonly key: string;
}

/** 총운의 문장과 그 슬롯. */
export interface Sentence {
  readonly text: RenderedText;
  readonly slot: string;
}

/** 덕일 알약과 그 풀이 시트의 값(D124 ⑤, V119). */
export interface DayVirtueContent extends TagContent {
  readonly kind: string;
  readonly explain: RenderedText;
  readonly evidenceSlotId: string;
}

/**
 * 오늘 화면에 보이는 값.
 *
 * 받아 둔 응답을 새 응답으로 바꿀 때 보이는 내용이 달라졌는지를 이 값 전체로 견줍니다. 반응이나 근거처럼 여기서 그리지
 * 않는 것은 담지 않습니다.
 */
export interface TodayDisplay {
  /** 음력. 응답에 없으면 null입니다. */
  readonly lunar: string | null;
  readonly iljin: GanjiText;
  readonly virtues: readonly DayVirtueContent[];
  readonly dayKind: { readonly kind: Schemas['DayKind']; readonly label: string };
  /** 일진 천간의 십성 묶음. 응답이나 사전에 없으면 null입니다. */
  readonly tenGodGroup: (TagContent & { readonly termId: string }) | null;
  readonly isTimeUnknown: boolean;
  /** 총운 첫 문장. 빈 문장이면 null입니다. */
  readonly head: (Sentence & { readonly isReactable: boolean }) | null;
  /** 보조 문장과 그 문장을 정한 태그(대표 태그 1순위). 대표 태그가 없는 날에는 없습니다(D112). */
  readonly body: (Sentence & { readonly tag: FeaturedTag | null }) | null;
  readonly featured: readonly FeaturedTag[];
  /** 대표 태그가 하나도 없는 날(D112)인지. 태그가 왔지만 그리지 못한 날은 아닙니다. */
  readonly hasNoFeatured: boolean;
  readonly lucky: readonly TodayLuckyItem[];
  readonly guide: RenderedText;
}

export function todayDisplayOf(options: {
  daily: Daily;
  names: GlossaryNames;
  messages: Messages;
  language: AppLanguage;
  timezone: string;
  isBeforeDayStart: boolean;
}): TodayDisplay {
  const { daily, names, messages } = options;
  const { fortune, tags, dayKind } = daily;
  const iljin = ganjiTextOf(messages, daily.dayPillar);
  const featured = tags.featured
    .slice(0, MAX_FEATURED_TAGS)
    .flatMap(({ key }, rank) => featuredTagOf(key, rank, names) ?? []);
  const { head, tag: body } = fortune;
  return {
    lunar: lunarTextOf(daily, messages),
    iljin: {
      shown: messages.todayDateIljin({ pillar: iljin.shown }),
      spoken: messages.todayDateIljin({ pillar: iljin.spoken }),
    },
    virtues: dayVirtuesOf(daily, messages),
    dayKind: { kind: dayKind, label: dayKindName(messages, dayKind) },
    tenGodGroup: tenGodGroupOf(daily, names),
    isTimeUnknown: daily.notices.some(({ code }) => code === 'time_unknown'),
    head: isBlankText(head.text)
      ? null
      : { text: head.text, slot: head.slot, isReactable: head.reactable },
    body:
      body && tags.featured.length > 0 && !isBlankText(body.text)
        ? {
            text: body.text,
            slot: body.slot,
            tag: featured.find(({ rank }) => rank === 0) ?? null,
          }
        : null,
    featured,
    hasNoFeatured: tags.featured.length === 0,
    lucky: luckyItemsOf({ ...options, cards: daily.cards }),
    guide: daily.guide.text,
  };
}

/** 이름이나 한자를 몰라 그리지 못한 용어의 id(D76, A112). 사전과 계약이 어긋난 것을 알도록 보고합니다. */
export function todayDictionaryGapsOf(daily: Daily, names: GlossaryNames): string[] {
  const group = daily.dayStemTenGodGroup;
  return [
    ...daily.tags.featured
      .filter(({ key }, rank) => featuredTagOf(key, rank, names) === null)
      .map(({ key }) => `tag.${key}`),
    ...(group && !tenGodGroupOf(daily, names) ? [`ten_god_group.${group}`] : []),
  ];
}

/** 대표 태그. 사전에 이름이 없거나 한자 표에 없으면 null입니다. */
export function featuredTagOf(key: string, rank: number, names: GlossaryNames): FeaturedTag | null {
  const label = names.valueName('tag', key);
  const glyph = tagGlyphs.get(key);
  return label !== null && glyph !== undefined ? { rank, key, glyph, label } : null;
}

function tenGodGroupOf({ dayStemTenGodGroup: group }: Daily, names: GlossaryNames) {
  if (!group) return null;
  const label = names.valueName('ten_god_group', group);
  return label === null
    ? null
    : { glyph: tenGodGroupGlyphs[group], label, termId: `ten_god_group.${group}` };
}

function lunarTextOf({ lunar }: Daily, messages: Messages): string | null {
  if (!lunar) return null;
  return lunar.isLeapMonth ? messages.todayDateLunarLeap(lunar) : messages.todayDateLunar(lunar);
}

/** 덕일을 천덕일, 월덕일 순서로. 모르는 덕은 건너뛰고, 같은 덕이 두 번 오면 하나만 둡니다. */
function dayVirtuesOf({ dayVirtues }: Daily, messages: Messages): DayVirtueContent[] {
  const labels = {
    cheondeok_day: messages.todayDateVirtueCheondeok,
    woldeok_day: messages.todayDateVirtueWoldeok,
  };
  return Object.entries(labels).flatMap(([kind, label]) => {
    const virtue = dayVirtues.find((received) => received.kind === kind);
    const glyph = dayVirtueGlyphs.get(kind);
    if (!virtue || glyph === undefined) return [];
    return {
      ...{ kind, label, glyph },
      explain: virtue.text.text,
      evidenceSlotId: virtueSlotId(virtue),
    };
  });
}
