type Answer = (request: Request) => Response | Promise<Response>;

/** 요청을 기록하고 `answer`로 답하는 전송. */
export function createRecordingServer(answer: Answer) {
  const requests: Request[] = [];
  return {
    requests,
    send: async (request: Request): Promise<Response> => {
      requests.push(request);
      return answer(request);
    },
    count: (path: string) => requests.filter((request) => pathOfRequest(request) === path).length,
  };
}

export const pathOfRequest = (request: Request): string => new URL(request.url).pathname;

export const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

export const problemResponse = (status: number, code: string): Response =>
  new Response(JSON.stringify({ type: 'about:blank', title: code, status, code, traceId: 't' }), {
    status,
    headers: { 'Content-Type': 'application/problem+json' },
  });

export const tokenPair = (accessToken: string, refreshToken: string) => ({
  accessToken,
  accessTokenExpiresAt: '2026-10-14T00:00:00Z',
  refreshToken,
  refreshTokenExpiresAt: '2026-11-01T00:00:00Z',
});
