/**
 * staging E2E relay의 진입점. `tool/e2e/run.sh <기기> --staging`이 띄웁니다.
 *
 * 비밀은 stdin 첫 줄로만 받아(명령줄, 환경 변수, 파일에 두지 않음) 메모리에만 둡니다. `127.0.0.1`에만 열고,
 * SIGINT나 SIGTERM을 받으면 만든 계정을 지운 뒤 끝납니다.
 *
 * 사용: tsx tool/e2e/staging/relay.ts <staging server 주소>
 * 종료 코드: 0 정상, 2 인자 오류, 3 비밀 없음이나 포트 사용 중.
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { createInterface } from 'node:readline';
import { text } from 'node:stream/consumers';

import { type RelayResponse, StagingRelay } from './relay-core';

/** 앱(`src/dev/staging-session.ts`)과 `run.sh`가 같은 번호를 씁니다. */
const PORT = 47283;

const say = (line: string) => process.stderr.write(`[relay] ${line}\n`);

function fail(message: string, code: number): never {
  say(message);
  process.exit(code);
}

async function readSecret(): Promise<string> {
  for await (const line of createInterface({ input: process.stdin })) return line.trim();
  return '';
}

async function answer(relay: StagingRelay, request: IncomingMessage): Promise<RelayResponse> {
  const { method = '', url = '' } = request;
  const source = await text(request);
  let body: unknown;
  try {
    body = source ? JSON.parse(source) : undefined;
  } catch {
    say(`${method} ${url} → 400`);
    return { status: 400, body: '{"error":"invalid json"}', contentType: 'application/json' };
  }
  return relay.handle(method, url, body);
}

async function serve(relay: StagingRelay, request: IncomingMessage, response: ServerResponse) {
  try {
    const { status, body, contentType } = await answer(relay, request);
    response.writeHead(status, { 'Content-Type': contentType, 'Cache-Control': 'no-store' });
    response.end(body);
  } catch (error) {
    // 예외 내용에 요청 값이 섞일 수 있어 종류만 남깁니다.
    say(`${request.url ?? ''} → 500 (${error instanceof Error ? error.name : typeof error})`);
    response.writeHead(500).end();
  }
}

async function main() {
  const [apiBase = ''] = process.argv.slice(2);
  if (!/^https?:\/\//.test(apiBase)) fail('사용법: relay.ts https://...', 2);
  const secret = await readSecret();
  if (!secret) fail('stdin에서 비밀을 읽지 못했습니다', 3);

  const relay = new StagingRelay({ apiBase, secret, send: (request) => fetch(request), log: say });
  const server = createServer((request, response) => void serve(relay, request, response));
  server.on('error', () =>
    fail(`127.0.0.1:${String(PORT)}를 열지 못했습니다(이미 쓰는 중일 수 있음)`, 3),
  );
  server.listen(PORT, '127.0.0.1', () => {
    say('준비됨');
  });

  let stopping = false;
  const stop = async () => {
    if (stopping) return;
    stopping = true;
    server.close();
    const { body } = await relay.handle('POST', '/cleanup');
    say(`정리 결과 ${body}`);
    process.exit(0);
  };
  process.on('SIGINT', () => void stop());
  process.on('SIGTERM', () => void stop());
}

void main();
