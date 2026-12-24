import { jsonResponse, pathOfRequest } from './fake-server';
import { KOREAN_DEVICE } from './onboarding';
import { openScenario } from './scenario-app';

import type { FakeServer } from '@/core/api/fake/fake-server';
import type { components } from '@/core/api/gen/schema';
import type { AppEnvironment } from '@/shell/app-environment';

type Schemas = components['schemas'];

/** `null`이면 대역 server가 답합니다. */
export type Answer = (request: Request, server: FakeServer) => Response | Promise<Response> | null;

/** 요청을 가로챌 수 있는 앱. `network.answer`는 띄운 뒤에도 바꿀 수 있습니다. */
export async function openWithNetwork(
  scenario = 'member',
  answer: Answer = () => null,
  change: Partial<AppEnvironment> = {},
) {
  const paths: string[] = [];
  const network = {
    answer,
    /** 그 경로로 지금까지 온 요청의 수. */
    countOf: (path: string) => paths.filter((item) => item === path).length,
  };
  const app = await openScenario(scenario, (server) => ({
    device: KOREAN_DEVICE,
    ...change,
    send: async (request) => {
      paths.push(pathOfRequest(request));
      return (await network.answer(request, server)) ?? server.send(request);
    },
  }));
  return { ...app, network };
}

export const isGet = (request: Request, path: string): boolean =>
  request.method === 'GET' && pathOfRequest(request) === path;

/** 일기를 하나 더 써 둡니다. 대역 server는 그날의 성격과 질문을 함께 기록합니다. */
export async function writeDiary(
  server: FakeServer,
  diary: { date: string; body: string; guideQuestionId?: string },
): Promise<Schemas['Diary']> {
  const response = await server.send(
    new Request('http://localhost/v1/diaries', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'Idempotency-Key': diary.date },
      body: JSON.stringify(diary),
    }),
  );
  return (await response.json()) as Schemas['Diary'];
}

/** 대역 server가 준 프로필을 바꿔 답합니다. */
export const changingProfile =
  (change: (profile: Schemas['Profile']) => Schemas['Profile']): Answer =>
  async (request, server) => {
    const response = await server.send(request);
    if (pathOfRequest(request) !== '/v1/me/profile' || !response.ok) return response;
    const body = (await response.json()) as { profile: Schemas['Profile'] };
    return jsonResponse({ ...body, profile: change(body.profile) });
  };
