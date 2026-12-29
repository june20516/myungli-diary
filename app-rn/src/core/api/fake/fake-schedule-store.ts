import { randomUUID } from 'expo-crypto';

import { addDays, type CalendarDate } from '../../clock/calendar-date';
import type { components } from '../gen/schema';

import {
  dateRangeOf,
  FakeProblem,
  invalid,
  type JsonObject,
  objectOf,
  requiredDate,
} from './fake-problem';
import { createIdempotency } from './idempotency';

type Schedule = components['schemas']['Schedule'];

/** `listSchedules` 범위의 최대 일수(양 끝 포함). */
const MAX_LIST_DAYS = 62;
const MAX_TITLE_LENGTH = 100;
const MAX_MEMO_LENGTH = 2000;
const TIME = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
/** 요청으로 바꿀 수 있는 필드. `id`, `createdAt` 같은 server 필드는 무시합니다. */
const INPUT_FIELDS = ['date', 'allDay', 'time', 'title', 'memo'];

/** 대역 서버의 일정 저장소. 계약의 일정 규칙을 따르고, 앱을 다시 켜면 처음 목록으로 돌아갑니다. */
export function createFakeScheduleStore(seed: readonly Schedule[], now: () => Date) {
  const schedules = new Map(seed.map((schedule) => [schedule.id, schedule]));
  const once = createIdempotency<Schedule>();
  const timestamp = () =>
    now()
      .toISOString()
      .replace(/\.\d+Z$/, 'Z');

  const find = (id: string): Schedule => {
    const schedule = schedules.get(id);
    // 앱은 404와 이 code가 함께 올 때만 일정이 없어진 것으로 봅니다(A41).
    if (!schedule) throw new FakeProblem(404, 'schedule.not_found', `일정이 없습니다: ${id}`);
    return schedule;
  };
  const save = (schedule: Schedule): Schedule => {
    schedules.set(schedule.id, schedule);
    return schedule;
  };

  return {
    list(query: URLSearchParams): { items: Schedule[] } {
      const { from, to } = dateRangeOf(query);
      if (from === null) throw invalid('from', 'required', 'from이 없습니다.');
      if (to === null) throw invalid('to', 'required', 'to가 없습니다.');
      if (to > addDays(from, MAX_LIST_DAYS - 1)) {
        throw new FakeProblem(
          422,
          'range.too_long',
          `범위는 ${String(MAX_LIST_DAYS)}일 이내여야 합니다.`,
        );
      }
      const items = [...schedules.values()]
        .filter(({ date }) => date >= from && date <= to)
        .sort(compareSchedules);
      return { items };
    },

    create(body: unknown, idempotencyKey: string | null): Schedule {
      const input = inputFieldsOf(body);
      return once(idempotencyKey, input, () => {
        for (const field of ['date', 'allDay', 'title']) {
          if (!(field in input)) throw invalid(`/${field}`, 'required', `${field}가 없습니다.`);
        }
        const createdAt = timestamp();
        return save({ ...validated(input), id: randomUUID(), createdAt, updatedAt: createdAt });
      });
    },

    /** merge-patch. `allDay`를 true로 바꾸면 `time`이, 빈 `memo`를 보내면 `memo`가 지워집니다. */
    update(id: string, body: unknown): Schedule {
      const current = find(id);
      const { time, ...rest } = current;
      const patch = inputFieldsOf(body);
      const base = patch.allDay === true ? rest : { ...rest, ...(time && { time }) };
      return save({
        ...validated({ ...inputFieldsOf(base), ...patch }),
        id,
        createdAt: current.createdAt,
        updatedAt: timestamp(),
      });
    },

    remove(id: string): void {
      find(id);
      schedules.delete(id);
    },
  };
}

/** 날짜, 하루 종일 먼저, 시각, 만든 순서. 시계가 멈춰 있어 모두 같으면 넣은 순서를 지킵니다. */
function compareSchedules(a: Schedule, b: Schedule): number {
  const orderOf = ({ date, time, createdAt }: Schedule) => [date, time ?? '', createdAt].join(' ');
  const [first, second] = [orderOf(a), orderOf(b)];
  if (first === second) return 0;
  return first < second ? -1 : 1;
}

const inputFieldsOf = (body: unknown): JsonObject =>
  Object.fromEntries(
    Object.entries(objectOf(body)).filter(([field]) => INPUT_FIELDS.includes(field)),
  );

/** 계약의 필드 규칙을 확인합니다. */
function validated(input: JsonObject): components['schemas']['ScheduleInput'] {
  const date: CalendarDate = requiredDate(input, 'date');
  const { allDay, time } = input;
  if (typeof allDay !== 'boolean') {
    throw invalid('/allDay', 'type', 'allDay는 불리언이어야 합니다.');
  }
  const title = textOf(input, 'title', 1, MAX_TITLE_LENGTH);
  if (time !== undefined && typeof time !== 'string') {
    throw invalid('/time', 'type', 'time은 문자열이어야 합니다.');
  }
  if (time !== undefined && !TIME.test(time)) {
    throw invalid('/time', 'pattern', 'time은 HH:MM이어야 합니다.');
  }
  const memo = input.memo === undefined ? '' : textOf(input, 'memo', 0, MAX_MEMO_LENGTH);
  if (allDay && time !== undefined) {
    throw inconsistentTime('forbidden_by_status', '하루 종일 일정에는 time이 없어야 합니다.');
  }
  if (!allDay && time === undefined) {
    throw inconsistentTime('required_by_status', '시각 일정에는 time이 있어야 합니다.');
  }
  return { date, allDay, title, ...(time !== undefined && { time }), ...(memo && { memo }) };
}

const inconsistentTime = (code: string, detail: string) =>
  new FakeProblem(422, 'request.inconsistent', detail, [{ field: '/time', code }]);

function textOf(input: JsonObject, field: string, min: number, max: number): string {
  const value = input[field];
  if (typeof value !== 'string') {
    throw invalid(`/${field}`, 'type', `${field}은 문자열이어야 합니다.`);
  }
  if (value.length < min) {
    throw invalid(`/${field}`, 'minLength', `${field}은 ${String(min)}자 이상입니다.`);
  }
  if (value.length > max) {
    throw invalid(`/${field}`, 'maxLength', `${field}은 ${String(max)}자 이하입니다.`);
  }
  return value;
}
