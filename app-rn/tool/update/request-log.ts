/**
 * 앱과 server 사이에서 요청마다 `METHOD path → status` 한 줄만 적는 중계. 업데이트 시험이 띄웁니다.
 *
 * 토큰, 본문, 헤더, query는 적지 않습니다. `127.0.0.1`에만 엽니다.
 * 사용: tsx tool/update/request-log.ts <server 주소>
 */
import { createServer } from 'node:http';
import { request as openRequest } from 'node:https';

/** `tool/update/session.sh`와 같은 번호입니다. */
const PORT = 47284;

const [target = ''] = process.argv.slice(2);
const server = new URL(target);
const say = (line: string) => process.stdout.write(`${line}\n`);

createServer((incoming, outgoing) => {
  const { method = '', url = '' } = incoming;
  const [path = ''] = url.split('?');
  const forwarded = openRequest(
    new URL(url, server),
    { method, headers: { ...incoming.headers, host: server.host } },
    (answer) => {
      say(`${method} ${path} → ${String(answer.statusCode)}`);
      outgoing.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(outgoing);
    },
  );
  forwarded.on('error', () => {
    say(`${method} ${path} → 연결 실패`);
    outgoing.writeHead(502).end();
  });
  incoming.pipe(forwarded);
}).listen(PORT, '127.0.0.1');
