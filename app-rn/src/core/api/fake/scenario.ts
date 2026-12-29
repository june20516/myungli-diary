import { type CalendarDate, parseCalendarDate } from '../../clock/calendar-date';

import { isObject, type JsonObject } from './fake-problem';

const REWARDED_AD_RESULTS = ['earned', 'dismissed', 'unavailable', 'failed'] as const;
/** 보상형 광고 대역의 결과. 끝까지 봄, 보상 전에 닫음, 볼 광고 없음, 표시 실패입니다. */
export type RewardedAdResult = (typeof REWARDED_AD_RESULTS)[number];

/** 대역 서버의 시나리오. 표는 `fixtures/README.md`에 있습니다. */
export interface Scenario {
  /** fixture 폴더 이름. */
  readonly id: string;
  /** 앱이 보게 될 오늘(`timezone` 기준). */
  readonly today: CalendarDate;
  readonly timezone: string;
  /** true면 모든 요청이 연결 오류입니다. */
  readonly offline: boolean;
  /** 답하기 전에 기다리는 시간. */
  readonly delayMs: number;
  /** 앱을 켰을 때 로그인 상태인지. */
  readonly signedIn: boolean;
  /** 흉내 낼 기기 언어와 지역(`en-US`). null이면 실제 기기 값을 씁니다. */
  readonly locale: string | null;
  /** 이어받지 않고 시나리오마다 정합니다. */
  readonly rewardedAd: RewardedAdResult;
  /** fixture를 찾는 순서. 자기 자신, `extends` 부모, 조상입니다. */
  readonly lineage: readonly string[];
}

/** `scenarios.json`이 잘못됐습니다. */
export class ScenarioFormatError extends Error {
  override readonly name = 'ScenarioFormatError';
}

type Entry = JsonObject & { readonly id: string };

/** `scenarios.json`의 내용을 읽습니다. */
export function parseScenarios(source: unknown): Scenario[] {
  if (!Array.isArray(source)) throw new ScenarioFormatError('scenarios.json은 배열이어야 합니다.');
  const entries = new Map<string, Entry>();
  for (const entry of source as unknown[]) {
    if (!isEntry(entry)) throw new ScenarioFormatError('시나리오에는 문자열 id가 필요합니다.');
    if (entries.has(entry.id)) throw new ScenarioFormatError(`id가 겹칩니다: ${entry.id}`);
    entries.set(entry.id, entry);
  }
  return [...entries.values()].map((entry) => ({
    ...readEntry(entry),
    lineage: lineageOf(entry.id, entries),
  }));
}

const isEntry = (value: unknown): value is Entry => isObject(value) && typeof value.id === 'string';

function lineageOf(id: string, entries: ReadonlyMap<string, Entry>): string[] {
  const lineage: string[] = [];
  let current: unknown = id;
  while (typeof current === 'string') {
    if (lineage.includes(current)) {
      throw new ScenarioFormatError(`extends가 순환합니다: ${[...lineage, current].join(' -> ')}`);
    }
    const entry = entries.get(current);
    if (!entry) throw new ScenarioFormatError(`${id}: 없는 시나리오를 extends합니다: ${current}`);
    lineage.push(current);
    current = entry.extends;
  }
  return lineage;
}

function readEntry(entry: Entry): Omit<Scenario, 'lineage'> {
  const { id, timezone, delayMs = 0, network = 'online', locale = null, signedIn = false } = entry;
  const { rewardedAd = 'earned' } = entry;
  const fail = (rule: string) => new ScenarioFormatError(`${id}: ${rule}`);

  const today = typeof entry.today === 'string' ? parseCalendarDate(entry.today) : null;
  if (today === null) throw fail('today는 있는 YYYY-MM-DD 날짜여야 합니다.');
  if (typeof timezone !== 'string') throw fail('timezone이 필요합니다.');
  if (typeof delayMs !== 'number' || !Number.isInteger(delayMs) || delayMs < 0) {
    throw fail('delayMs는 0 이상의 정수여야 합니다.');
  }
  if (network !== 'online' && network !== 'offline') {
    throw fail('network는 online이나 offline이어야 합니다.');
  }
  if (typeof signedIn !== 'boolean') throw fail('signedIn은 불리언이어야 합니다.');
  if (locale !== null && !isLocale(locale)) throw fail('locale은 ko나 en-US 모양이어야 합니다.');
  if (!isRewardedAdResult(rewardedAd)) {
    throw fail(`rewardedAd는 ${REWARDED_AD_RESULTS.join(', ')} 중 하나여야 합니다.`);
  }
  return {
    id,
    today,
    timezone,
    offline: network === 'offline',
    delayMs,
    signedIn,
    locale,
    rewardedAd,
  };
}

const isLocale = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-z]{2,3}(-[A-Z]{2})?$/.test(value);

const isRewardedAdResult = (value: unknown): value is RewardedAdResult =>
  REWARDED_AD_RESULTS.some((result) => result === value);
