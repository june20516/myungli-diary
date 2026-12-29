import type { components } from '../../../src/core/api/gen/schema';

/**
 * staging E2E relay의 요청 처리.
 *
 * 기기의 앱은 이 relay에 닿고, relay만 staging 비밀(`TEST_LOGIN_SECRET`)을 메모리에 들고 server의 staging 전용
 * 경로를 부릅니다. 로그에는 `METHOD path → status`만 남기고 비밀, 토큰, 본문은 남기지 않습니다.
 */

type SendRequest = (request: Request) => Promise<Response>;

export interface RelayResponse {
  readonly status: number;
  readonly body: string;
  readonly contentType: string;
}

/** staging 요청 하나를 기다리는 시간. 넘으면 502(정리에서는 실패 label)입니다. */
export const STAGING_REQUEST_TIMEOUT_MS = 20_000;

const JSON_TYPE = 'application/json';
const TEST_LOGIN = 'POST /test/v1/auth/login';

/** 이 relay가 만든 계정만 건드리려고 `e2e`로 시작하는 label만 받습니다. */
export const isRelayLabel = (label: unknown): label is string =>
  typeof label === 'string' && /^e2e[A-Za-z0-9]{0,29}$/.test(label);

/** `/session`이 넣는 프로필. */
const FIXED_PROFILE: components['schemas']['ProfileInput'] = {
  honorific: '별님',
  language: 'ko',
  currentTimezone: 'Asia/Seoul',
  birth: {
    calendar: 'solar',
    date: { year: 1990, month: 5, day: 15 },
    isLeapMonth: false,
    time: { status: 'known', value: '10:30' },
    gender: 'female',
    timezone: 'Asia/Seoul',
    place: { status: 'not_asked' },
  },
  notification: { status: 'not_asked' },
};

/** staging 단계(`METHOD path`) 하나가 실패했습니다. `response`는 앱에 돌려줄 답입니다. */
class StagingStepError extends Error {
  constructor(
    readonly step: string,
    readonly response: RelayResponse,
  ) {
    super(`${step} 실패`);
  }
}

/**
 * staging server를 대신 부르는 relay. 만든 label을 기억해 `/cleanup`에서 지웁니다.
 *
 * - `GET /ready`: 200 `{"ok":true}`
 * - `POST /login` `{label}`: staging 테스트 로그인의 응답 그대로
 * - `POST /session` `{label, profile, adFreeDays}`: 로그인, 동의, 프로필, 광고 제거 기간 뒤 200 `{refreshToken}`
 * - `POST /cleanup`: 기억한 label의 계정을 지우고 200 `{deleted, failed}`
 */
export class StagingRelay {
  readonly #apiBase: string;
  readonly #secret: string;
  readonly #send: SendRequest;
  readonly #timeoutMs: number;
  readonly #log: (line: string) => void;
  readonly #labels = new Set<string>();
  /** 정리가 겹치면 지운 label로 다시 로그인해 계정을 새로 만들 수 있어 차례로 돕니다. */
  #cleaning: Promise<unknown> = Promise.resolve();

  constructor(options: {
    apiBase: string;
    secret: string;
    send: SendRequest;
    timeoutMs?: number;
    log?: (line: string) => void;
  }) {
    this.#apiBase = options.apiBase;
    this.#secret = options.secret;
    this.#send = options.send;
    this.#timeoutMs = options.timeoutMs ?? STAGING_REQUEST_TIMEOUT_MS;
    this.#log = options.log ?? (() => undefined);
  }

  /** staging에 보낸 label 중 아직 지우지 않은 것. */
  get labels(): string[] {
    return [...this.#labels];
  }

  /** 요청 하나를 처리합니다. `body`는 JSON으로 읽은 본문입니다. */
  async handle(method: string, path: string, body?: unknown): Promise<RelayResponse> {
    const route = `${method} ${path}`;
    try {
      const response = await this.#route(route, body);
      this.#log(`${route} → ${String(response.status)}`);
      return response;
    } catch (error) {
      if (!(error instanceof StagingStepError)) throw error;
      const step = route === 'POST /session' ? ` (${error.step})` : '';
      this.#log(`${route} → ${String(error.response.status)}${step}`);
      return error.response;
    }
  }

  #route(route: string, body: unknown): Promise<RelayResponse> | RelayResponse {
    switch (route) {
      case 'GET /ready':
        return json(200, { ok: true });
      case 'POST /login':
        return this.#login(body);
      case 'POST /session':
        return this.#session(body);
      case 'POST /cleanup':
        return this.#cleanupInTurn();
      default:
        return json(404, { error: 'unknown route' });
    }
  }

  async #login(body: unknown): Promise<RelayResponse> {
    const label = isRecord(body) ? body.label : undefined;
    if (!isRelayLabel(label)) return badRequest();
    return this.#testLogin(label);
  }

  async #session(body: unknown): Promise<RelayResponse> {
    const request = parseSessionRequest(body);
    if (!request) return badRequest();

    const login = parseLogin(await this.#testLogin(request.label));
    const bearer = { Authorization: `Bearer ${login.accessToken}` };

    const me =
      login.consentRequired || request.adFreeDays > 0
        ? parseMe(await this.#call('GET /v1/me', bearer))
        : undefined;
    // 동의할 문서가 없으면 보내지 않습니다. 정말 필요하면 다음 요청이 403으로 드러냅니다.
    if (login.consentRequired && me && me.requiredConsents.length > 0) {
      await this.#call('POST /v1/me/consents', bearer, { documents: me.requiredConsents });
    }
    if (request.profile) await this.#call('PUT /v1/me/profile', bearer, FIXED_PROFILE);
    if (me && request.adFreeDays > 0) {
      await this.#call('POST /test/v1/billing/ad-free', this.#secretHeader, {
        accountId: me.accountId,
        days: request.adFreeDays,
      });
    }
    return json(200, { refreshToken: login.refreshToken });
  }

  #cleanupInTurn(): Promise<RelayResponse> {
    const result = this.#cleaning.then(() => this.#cleanup());
    this.#cleaning = result.catch(() => undefined);
    return result;
  }

  /** 지운 label은 잊고, 실패한 label은 남겨 다음 정리에서 다시 시도합니다. */
  async #cleanup(): Promise<RelayResponse> {
    let deleted = 0;
    const failed: string[] = [];
    for (const label of this.labels) {
      try {
        const { accessToken } = parseLogin(await this.#testLogin(label));
        await this.#call('DELETE /v1/me', { Authorization: `Bearer ${accessToken}` });
        this.#labels.delete(label);
        deleted += 1;
      } catch (error) {
        if (!(error instanceof StagingStepError)) throw error;
        failed.push(label);
      }
    }
    return json(200, { deleted, failed });
  }

  /** 부르기 전에 label을 기억해, 응답을 못 받아도 정리 대상이 됩니다. */
  #testLogin(label: string): Promise<RelayResponse> {
    this.#labels.add(label);
    return this.#call(TEST_LOGIN, this.#secretHeader, { label });
  }

  get #secretHeader() {
    return { 'X-Test-Login-Secret': this.#secret };
  }

  /** staging 단계 하나를 부릅니다. 성공(2xx)이 아니면 `StagingStepError`입니다. */
  async #call(
    step: string,
    headers: Record<string, string>,
    body?: unknown,
  ): Promise<RelayResponse> {
    const [method = '', path = ''] = step.split(' ');
    const request = new Request(new URL(path, this.#apiBase), {
      method,
      headers: { ...headers, ...(body !== undefined && { 'Content-Type': JSON_TYPE }) },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });

    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new StagingStepError(step, json(502, { error: 'staging timeout' })));
      }, this.#timeoutMs);
    });
    let response: RelayResponse;
    try {
      response = await Promise.race([this.#receive(request), timeout]);
    } catch (error) {
      // 예외 내용에는 요청 값이 섞일 수 있어 싣지 않습니다.
      throw error instanceof StagingStepError
        ? error
        : new StagingStepError(step, json(502, { error: 'staging unreachable' }));
    } finally {
      clearTimeout(timer);
    }
    if (response.status < 200 || response.status >= 300) throw new StagingStepError(step, response);
    return response;
  }

  async #receive(request: Request): Promise<RelayResponse> {
    const response = await this.#send(request);
    return {
      status: response.status,
      body: await response.text(),
      contentType: response.headers.get('content-type') ?? JSON_TYPE,
    };
  }
}

const json = (status: number, value: unknown): RelayResponse => ({
  status,
  body: JSON.stringify(value),
  contentType: JSON_TYPE,
});

const badRequest = () => json(400, { error: 'invalid request' });

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** 계약과 모양이 다른 성공 응답. 본문은 싣지 않습니다. */
const unexpected = (step: string) =>
  new StagingStepError(step, json(502, { error: 'unexpected staging response' }));

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function parseLogin({ body }: RelayResponse) {
  const login = parseJson(body);
  if (isRecord(login) && isRecord(login.tokens)) {
    const { accessToken, refreshToken } = login.tokens;
    const { consentRequired } = login;
    if (
      typeof accessToken === 'string' &&
      typeof refreshToken === 'string' &&
      typeof consentRequired === 'boolean'
    ) {
      return { accessToken, refreshToken, consentRequired };
    }
  }
  throw unexpected(TEST_LOGIN);
}

function parseMe({ body }: RelayResponse) {
  const me = parseJson(body);
  if (isRecord(me)) {
    const { accountId, requiredConsents } = me;
    if (typeof accountId === 'string' && Array.isArray(requiredConsents)) {
      return { accountId, requiredConsents: requiredConsents as unknown[] };
    }
  }
  throw unexpected('GET /v1/me');
}

/** 형식이 틀리면 undefined입니다. */
function parseSessionRequest(body: unknown) {
  if (!isRecord(body)) return undefined;
  const { label, profile = false, adFreeDays = 0 } = body;
  if (!isRelayLabel(label) || typeof profile !== 'boolean') return undefined;
  if (typeof adFreeDays !== 'number' || !Number.isInteger(adFreeDays) || adFreeDays < 0) {
    return undefined;
  }
  return { label, profile, adFreeDays };
}
