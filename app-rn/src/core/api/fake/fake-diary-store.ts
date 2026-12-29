import { randomUUID } from 'expo-crypto';

import type { CalendarDate } from '../../clock/calendar-date';
import type { components } from '../gen/schema';

import { diaryPage } from './fake-diary-list';
import { fakeDiaryStats } from './fake-diary-stats';
import {
  FakeProblem,
  invalid,
  isObject,
  type JsonObject,
  objectOf,
  requiredDate,
} from './fake-problem';
import { createIdempotency } from './idempotency';

type Schemas = components['schemas'];
type Diary = Schemas['Diary'];
type DiarySummary = Schemas['DiarySummary'];
type Tag = Schemas['Tag'];

/** 그날 첫 편을 쓸 때 정해져 같은 날 일기에 똑같이 붙는 값. */
type DayRecord = Pick<Diary, 'tags' | 'rulesetVersion' | 'guideQuestion' | 'dayKind'>;

/** 하루에 살아 있을 수 있는 일기 수(D83 ②). */
export const DIARY_DAY_LIMIT = 10;
const MAX_BODY_LENGTH = 10_000;
const EXCERPT_LENGTH = 100;
const EMPTY_TAGS: Schemas['DayTags'] = { featured: [], all: [] };

/** 전체 태그 키에는 길흉이 없어, 받은 적 없는 키는 이 표로 채웁니다(server `fortune/polarity.go`). */
const ENGINE_POLARITIES: Readonly<Record<string, Tag['polarity']>> = {
  clash_day_branch: 'bad',
  clash_month_branch: 'bad',
  clash: 'bad',
  harmony: 'good',
  'ten_god_rush.gwanseong': 'bad',
  'ten_god_rush.jaeseong': 'good',
  'ten_god_rush.inseong': 'good',
  'ten_god_rush.siksang': 'good',
  'ten_god_rush.bigyeop': 'neutral',
  cheoneul_gwiin: 'good',
  dohwa: 'neutral',
  yeokma: 'neutral',
  hwagae: 'neutral',
  gongmang: 'bad',
  gosin: 'bad',
  gwasuk: 'bad',
  wonjin: 'bad',
  yongsin_day: 'good',
  gwiin_day: 'good',
};

export interface FakeDiarySeed {
  readonly summaries: readonly DiarySummary[];
  /** 전체 일기. 같은 id의 요약보다 앞섭니다. */
  readonly diaries: readonly Diary[];
  /** 새 일기의 태그와 질문을 가져올 `getDaily` 응답. 날짜마다 다른 일진을 계산하지 않습니다. */
  readonly daily: Partial<Schemas['Daily']>;
  readonly today: CalendarDate;
  readonly now: () => Date;
}

/** 대역 서버의 일기 저장소. 계약의 일기 규칙을 따르고, 앱을 다시 켜면 처음 상태로 돌아갑니다. */
export function createFakeDiaryStore({ summaries, diaries, daily, today, now }: FakeDiarySeed) {
  const stored = new Map<string, Diary>();
  /** 그날 일기를 다 지워도 남습니다. */
  const dayRecords = new Map<string, DayRecord>();
  const polarities = new Map(Object.entries(ENGINE_POLARITIES));
  const once = createIdempotency<Diary>();
  let latestCreatedAt = 0;

  const rememberPolarities = (tags: readonly Tag[]) => {
    for (const { key, polarity } of tags) polarities.set(key, polarity);
  };
  const seed = (diary: Diary) => {
    stored.set(diary.id, diary);
    if (!dayRecords.has(diary.date)) dayRecords.set(diary.date, recordOf(diary));
    latestCreatedAt = Math.max(latestCreatedAt, Date.parse(diary.createdAt));
  };

  for (const { tags } of [daily, ...diaries]) rememberPolarities(tags?.featured ?? []);
  // 전체 일기를 먼저 넣어, 그날의 기록이 요약에서 만든 것보다 앞서게 합니다.
  diaries.forEach(seed);
  for (const summary of summaries) {
    if (stored.has(summary.id)) continue;
    rememberPolarities(summary.featuredTags);
    rememberPolarities(tagsOf(summary));
    seed({
      id: summary.id,
      date: summary.date,
      body: summary.excerpt,
      tags: { featured: summary.featuredTags, all: tagsOf(summary).map(({ key }) => key) },
      rulesetVersion: daily.rulesetVersion ?? 'fake',
      createdAt: summary.createdAt,
      updatedAt: summary.createdAt,
    });
  }

  const find = (id: string): Diary => {
    const diary = stored.get(id);
    if (!diary) throw new FakeProblem(404, 'diary.not_found', `일기가 없습니다: ${id}`);
    return diary;
  };

  const dayRecordOf = (date: string): DayRecord => {
    const record = dayRecords.get(date) ?? {
      tags: daily.tags ?? EMPTY_TAGS,
      rulesetVersion: daily.rulesetVersion ?? 'fake',
      ...(daily.guide && { guideQuestion: daily.guide.text }),
      ...(daily.dayKind && { dayKind: daily.dayKind }),
    };
    dayRecords.set(date, record);
    return record;
  };

  /** 시계가 멈춰 있어도 1ms씩 밀어, 쓴 순서가 목록 순서가 되게 합니다. */
  const nextCreatedAt = (): string => {
    latestCreatedAt = Math.max(now().getTime(), latestCreatedAt + 1);
    return new Date(latestCreatedAt).toISOString();
  };

  /** 대표 태그를 앞에 두고 나머지를 엔진 순서로 잇습니다(D115). */
  const allTagsOf = ({ featured, all }: Schemas['DayTags']): Tag[] => {
    const rest = all.filter((key) => !featured.some((tag) => tag.key === key));
    return [
      ...featured,
      ...rest.map((key) => ({ key, polarity: polarities.get(key) ?? ('neutral' as const) })),
    ];
  };

  const summaryOf = (diary: Diary): DiarySummary => {
    const dayKind = dayRecords.get(diary.date)?.dayKind;
    return {
      ...(dayKind && { dayKind }),
      id: diary.id,
      date: diary.date,
      createdAt: diary.createdAt,
      excerpt: Array.from(diary.body).slice(0, EXCERPT_LENGTH).join(''),
      featuredTags: diary.tags.featured,
      allTags: allTagsOf(diary.tags),
    };
  };

  return {
    get: find,

    list(query: URLSearchParams): Schemas['DiaryList'] {
      const tag = query.get('tag');
      const entries = [...stored.values()].filter(({ tags }) => !tag || tags.all.includes(tag));
      return diaryPage(entries.map(summaryOf), query);
    },

    stats: (): Schemas['DiaryStats'] => fakeDiaryStats([...stored.values()].map(summaryOf)),

    create(body: unknown, idempotencyKey: string | null): Diary {
      const input = objectOf(body);
      return once(idempotencyKey, input, () => {
        const text = bodyOf(input);
        const date = requiredDate(input, 'date');
        if (date > today) {
          throw new FakeProblem(
            422,
            'diary.future_date',
            '오늘 이후 날짜의 일기는 쓸 수 없습니다.',
          );
        }
        const sameDay = [...stored.values()].filter((diary) => diary.date === date);
        if (sameDay.length >= DIARY_DAY_LIMIT) {
          throw fieldProblem('diary.day_full', '/date', '그 날짜에는 더 쓸 수 없습니다.');
        }
        const isWithoutQuestion = withoutQuestionOf(input);
        const chosenQuestion = chosenQuestionOf(input, daily);

        const { guideQuestion: defaultQuestion, ...record } = dayRecordOf(date);
        const guideQuestion = isWithoutQuestion ? undefined : (chosenQuestion ?? defaultQuestion);
        const createdAt = nextCreatedAt();
        const diary: Diary = {
          id: randomUUID(),
          date,
          body: text,
          ...record,
          ...(guideQuestion && { guideQuestion }),
          createdAt,
          updatedAt: createdAt,
        };
        stored.set(diary.id, diary);
        return diary;
      });
    },

    /** 본문만 바꿉니다. */
    update(id: string, body: unknown): Diary {
      const diary = {
        ...find(id),
        body: bodyOf(objectOf(body)),
        updatedAt: now().toISOString(),
      };
      stored.set(id, diary);
      return diary;
    },

    remove(id: string): void {
      find(id);
      stored.delete(id);
    },
  };
}

/** `allTags`는 뒤에 생긴 필드라 옛 fixture에는 없습니다. */
const tagsOf = (summary: DiarySummary): readonly Tag[] =>
  (summary as Partial<DiarySummary>).allTags ?? summary.featuredTags;

const recordOf = ({ tags, rulesetVersion, guideQuestion, dayKind }: Diary): DayRecord => ({
  tags,
  rulesetVersion,
  ...(guideQuestion && { guideQuestion }),
  ...(dayKind && { dayKind }),
});

function bodyOf({ body }: JsonObject): string {
  if (body === undefined) throw invalid('/body', 'required', 'body가 없습니다.');
  if (typeof body !== 'string') throw invalid('/body', 'type', 'body는 문자열이어야 합니다.');
  if (body === '') throw invalid('/body', 'minLength', 'body가 비어 있습니다.');
  if (Array.from(body).length > MAX_BODY_LENGTH) {
    throw invalid('/body', 'maxLength', `body는 ${String(MAX_BODY_LENGTH)}자 이하입니다.`);
  }
  return body;
}

/** 질문을 뗀 편인지(D116). */
function withoutQuestionOf({ withoutGuideQuestion = false, guideQuestion }: JsonObject): boolean {
  const field = '/withoutGuideQuestion';
  if (typeof withoutGuideQuestion !== 'boolean') {
    throw invalid(field, 'type', 'withoutGuideQuestion은 불리언이어야 합니다.');
  }
  if (withoutGuideQuestion && guideQuestion !== undefined) {
    throw invalid(field, 'request.invalid', '질문을 고르면서 뗄 수 없습니다.');
  }
  return withoutGuideQuestion;
}

/** 고른 질문. 그날 후보에 있어야 합니다(A115). */
function chosenQuestionOf(
  { guideQuestion: choice }: JsonObject,
  daily: FakeDiarySeed['daily'],
): Diary['guideQuestion'] {
  if (choice === undefined) return undefined;
  const candidates = daily.guideCandidates ?? (daily.guide ? [daily.guide] : []);
  const chosen = candidates.find(
    ({ messageKey, variant }) =>
      isObject(choice) && choice.messageKey === messageKey && choice.variant === variant,
  );
  if (!chosen) {
    throw fieldProblem('diary.guide_invalid', '/guideQuestion', '고른 질문이 후보에 없습니다.');
  }
  return chosen.text;
}

const fieldProblem = (code: string, field: string, detail: string) =>
  new FakeProblem(422, code, detail, [{ field, code }]);
