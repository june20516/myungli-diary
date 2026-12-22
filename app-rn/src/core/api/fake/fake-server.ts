import { noonClockOn } from '../../clock/clock';
import { matchRoute, pathParametersOf } from '../api-route';
import { OfflineError } from '../app-error';
import type { components, operations } from '../gen/schema';

import { createFakeAccountStore } from './fake-account-store';
import { createFakeDiaryStore } from './fake-diary-store';
import { createFakeIdentityStore } from './fake-identity-store';
import { FakeProblem, objectOf } from './fake-problem';
import { createFakeScheduleStore } from './fake-schedule-store';
import { type FakeResponse, findFixture, type ReadFixture } from './fixtures';
import type { Scenario } from './scenario';

type Schemas = components['schemas'];

interface FakeRequest {
  readonly path: Readonly<Record<string, string>>;
  readonly query: URLSearchParams;
  readonly idempotencyKey: string | null;
  /** JSON이면 읽은 값, 아니면 보낸 글자 그대로입니다. */
  readonly body: unknown;
}

/** 받은 요청의 기록. */
export interface ReceivedRequest {
  readonly headers: Headers;
  readonly body: unknown;
}

/** undefined를 돌려주면 fixture가 답합니다. */
type Answer = (request: FakeRequest, fixture?: FakeResponse) => FakeResponse | undefined;

export type FakeServer = ReturnType<typeof createFakeServer>;

/**
 * `fixtures/`의 JSON으로 답하는 대역 서버. `createAppApi`의 `send`에 끼웁니다.
 *
 * 쓴 것이 남아야 하는 operation(일정, 일기, 로그인 수단, 프로필, 기기)은 메모리 저장소가 답합니다.
 * 그 처음 상태는 fixture의 200 응답이고, 시나리오가 오류 fixture를 두면 그 파일이 먼저입니다.
 */
export function createFakeServer(scenario: Scenario, readFixture: ReadFixture) {
  const calls = new Map<string, number>();
  const received = new Map<string, ReceivedRequest[]>();
  const answers = createAnswers(scenario, readFixture);

  /** `sequence`는 부를 때마다 다음 응답이고, 끝나면 마지막 응답을 되풀이합니다. */
  const nextFixture = (operationId: string, parameters: readonly string[]) => {
    const names = [
      ...(parameters.length > 0 ? [`${operationId}__${parameters.join('-')}`] : []),
      operationId,
    ];
    const file = findFixture(readFixture, scenario.lineage, names);
    if (!file) return undefined;
    const count = calls.get(file.path) ?? 0;
    calls.set(file.path, count + 1);
    return file.responses[Math.min(count, file.responses.length - 1)];
  };

  return {
    async send(request: Request): Promise<Response> {
      if (scenario.offline) throw new OfflineError();
      if (scenario.delayMs > 0) await wait(scenario.delayMs);

      const url = new URL(request.url);
      const route = matchRoute(request.method, url.pathname);
      if (!route) {
        return problemResponse(
          new FakeProblem(404, 'route.not_found', `${request.method} ${url.pathname}`),
        );
      }
      const { operationId } = route;
      const body = parseBody(await request.text());
      received.set(operationId, [
        ...(received.get(operationId) ?? []),
        { headers: request.headers, body },
      ]);

      const path = pathParametersOf(route, url.pathname) ?? {};
      const fixture = nextFixture(operationId, Object.values(path));
      const answer = answers[operationId as keyof operations];
      try {
        const response =
          answer?.(
            {
              path,
              query: url.searchParams,
              idempotencyKey: request.headers.get('Idempotency-Key'),
              body,
            },
            fixture,
          ) ?? fixture;
        if (response) return toResponse(response);
      } catch (error) {
        if (error instanceof FakeProblem) return problemResponse(error);
        throw error;
      }
      return problemResponse(
        new FakeProblem(
          501,
          'not_implemented',
          `${scenario.id} 시나리오에 ${operationId} fixture가 없습니다.`,
        ),
      );
    },

    /** 그 operation으로 받은 요청을 순서대로 돌려줍니다. 시험이 씁니다. */
    requestsOf: (operationId: keyof operations): readonly ReceivedRequest[] =>
      received.get(operationId) ?? [],
  };
}

function createAnswers(
  scenario: Scenario,
  readFixture: ReadFixture,
): Partial<Record<keyof operations, Answer>> {
  const clock = noonClockOn(scenario.today, scenario.timezone);
  const now = () => clock.now();
  const responsesOf = (operationId: keyof operations): readonly FakeResponse[] =>
    findFixture(readFixture, scenario.lineage, [operationId])?.responses ?? [];
  /** 저장소의 처음 상태로 쓸 응답 본문. */
  const seedOf = (operationId: keyof operations): unknown => {
    const [first] = responsesOf(operationId);
    return first?.status === 200 ? first.body : undefined;
  };

  const account = createFakeAccountStore();
  const schedules = once(() => {
    const seed = seedOf('listSchedules') as Schemas['ScheduleList'] | undefined;
    return createFakeScheduleStore(seed?.items ?? [], now);
  });
  const diaries = once(() => {
    const list = seedOf('listDiaries') as Schemas['DiaryList'] | undefined;
    const diary = seedOf('getDiary') as Schemas['Diary'] | undefined;
    return createFakeDiaryStore({
      summaries: list?.items ?? [],
      diaries: diary ? [diary] : [],
      daily: (seedOf('getDaily') as Schemas['Daily'] | undefined) ?? {},
      today: scenario.today,
      now,
    });
  });
  const identities = once(() => {
    const seed = seedOf('listIdentities') as Schemas['IdentityList'] | undefined;
    return seed && createFakeIdentityStore(seed.items, now);
  });

  return {
    listSchedules: unlessStatus([200], ({ query }) => ok(schedules().list(query))),
    createSchedule: unlessFixture(({ body, idempotencyKey }) => {
      const schedule = schedules().create(body, idempotencyKey);
      return created(schedule, `/v1/schedules/${schedule.id}`);
    }),
    updateSchedule: unlessFixture(({ path, body }) => ok(schedules().update(idIn(path), body))),
    deleteSchedule: unlessFixture(({ path }) => {
      schedules().remove(idIn(path));
      return NO_CONTENT;
    }),

    listDiaries: unlessStatus([200], ({ query }) => ok(diaries().list(query))),
    getDiaryStats: unlessStatus([200], () => ok(diaries().stats())),
    // 404 fixture는 "처음에는 없음"이라는 뜻입니다.
    getDiary: unlessStatus([200, 404], ({ path }) => ok(diaries().get(idIn(path)))),
    createDiary: unlessFixture(({ body, idempotencyKey }) => {
      const diary = diaries().create(body, idempotencyKey);
      return created(diary, `/v1/diaries/${diary.id}`);
    }),
    updateDiary: unlessFixture(({ path, body }) => ok(diaries().update(idIn(path), body))),
    deleteDiary: unlessFixture(({ path }) => {
      diaries().remove(idIn(path));
      return NO_CONTENT;
    }),

    listIdentities: unlessStatus([200], () => {
      const store = identities();
      return store && ok(store.list());
    }),
    linkIdentity: unlessFixture(({ path }) => {
      const store = identities();
      if (!store) return undefined;
      const isNew = store.link(path.provider ?? '');
      return { status: isNew ? 201 : 200, body: store.list() };
    }),
    unlinkIdentity: unlessFixture(({ path }) => {
      const store = identities();
      if (!store) return undefined;
      store.unlink(path.provider ?? '');
      return NO_CONTENT;
    }),
    // 인증이 통과하면 요약은 fixture가 답합니다.
    previewMerge: (request, fixture) => {
      if (fixture?.status === 200) {
        identities()?.checkMergeable(objectOf(request.body).provider);
      }
      return undefined;
    },

    createProfile: (_request, fixture) => {
      if (fixture?.status === 200) account.rememberCreated(fixture);
      return undefined;
    },
    updateProfile: ({ body }, fixture) =>
      fixture?.status === 200 ? account.updateProfile(body, fixture) : undefined,
    getProfile: unlessFixture(() => {
      const profile = account.savedProfile(responsesOf('updateProfile'));
      return profile && ok(profile);
    }),

    registerDevice: unlessStatus([200, 201], ({ body }, fixture) => ({
      status: 201,
      body: account.registerDevice(body, fixture),
    })),
    updateDeviceNotification: unlessStatus([200], ({ path, body }) =>
      ok(account.updateDeviceNotification(path.id, body)),
    ),
  };
}

/** 시나리오에 그 operation의 fixture가 있으면 fixture가 답합니다. */
const unlessFixture =
  (answer: Answer): Answer =>
  (request, fixture) =>
    fixture ? undefined : answer(request);

/** fixture의 status가 `statuses` 밖이면(오류 시나리오) fixture가 답합니다. */
const unlessStatus =
  (statuses: readonly number[], answer: Answer): Answer =>
  (request, fixture) =>
    fixture && !statuses.includes(fixture.status) ? undefined : answer(request, fixture);

const NO_CONTENT: FakeResponse = { status: 204 };
const ok = (body: unknown): FakeResponse => ({ status: 200, body });
const created = (body: unknown, location: string): FakeResponse => ({
  status: 201,
  headers: { Location: location },
  body,
});

const idIn = (path: FakeRequest['path']): string => path.id ?? '';

function toResponse({ status, headers = {}, body }: FakeResponse): Response {
  const mediaType = status >= 400 ? 'application/problem+json' : 'application/json';
  // 204와 304는 빈 글자도 본문으로 받지 않습니다.
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': mediaType, ...headers },
  });
}

const problemResponse = ({ status, code, detail, errors }: FakeProblem): Response =>
  toResponse({
    status,
    body: {
      type: `https://api.myungli-diary.app/problems/${code}`,
      title: code,
      status,
      code,
      traceId: 'fake-server',
      detail,
      ...(errors.length > 0 && { errors }),
    },
  });

function parseBody(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** 처음 부를 때 한 번만 만듭니다. */
function once<Value>(create: () => Value): () => Value {
  let made: { value: Value } | undefined;
  return () => (made ??= { value: create() }).value;
}
