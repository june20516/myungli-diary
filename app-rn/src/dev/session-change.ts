import { devProductsOf } from './dev-purchases';
import type { DevSession } from './dev-session';

import { OfflineError } from '@/core/api/app-error';
import type { Clock } from '@/core/clock/clock';

/**
 * 시나리오에 없는 화면 상태를 만들려고 바꾸는 것. 시나리오 링크의 query로 적습니다. 요청은 `GET:/v1/me`처럼 적습니다.
 * 이름과 뜻은 기준 그림을 찍는 Flutter 앱(`tool/baseline/flutter_capture_main.dart`)과 같습니다.
 */
export interface SessionChange {
  /** 답하지 않을 요청(받는 중). */
  readonly hold?: string | undefined;
  /** 503으로 답할 요청. */
  readonly fail?: string | undefined;
  /** 연결 오류로 끊을 요청(오프라인). */
  readonly cut?: string | undefined;
  /** 빈 목록으로 답할 요청. */
  readonly empty?: string | undefined;
  /** 스토어 상품을 받는 결과(`none`, `hold`, `fail`, `cut`). */
  readonly products?: string | undefined;
  /** 기기 언어와 지역(예: `en-US`). */
  readonly locale?: string | undefined;
  /** 앱 버전. */
  readonly version?: string | undefined;
  /** 이 시각부터 흐르는 시계(예: `2026-10-13T14:59:50Z`). 없으면 시나리오의 정오에 멈춰 있습니다. */
  readonly clock?: string | undefined;
  /** 첫 화면 위에 바로 열 경로. */
  readonly open?: string | undefined;
}

export function changeSession(session: DevSession, change: SessionChange): DevSession {
  const { locale, version, clock, open, products } = change;
  const answerProducts = devProductsOf(products);
  return {
    ...session,
    ...(version !== undefined && { appVersion: version }),
    ...(clock !== undefined && { clock: clockFrom(new Date(clock)) }),
    ...(locale !== undefined && { device: { ...session.device, locale: deviceLocaleOf(locale) } }),
    ...(answerProducts && { products: answerProducts }),
    ...(open !== undefined && { openPath: open }),
    send: (request) => answerOf(change, request) ?? session.send(request),
  };
}

function clockFrom(start: Date): Clock {
  const offset = start.getTime() - Date.now();
  return { now: () => new Date(Date.now() + offset), advances: true };
}

function deviceLocaleOf(locale: string) {
  const [languageCode = null, languageRegionCode = null] = locale.split('-');
  return { languageCode, languageRegionCode };
}

function answerOf(
  { hold, fail, cut, empty }: SessionChange,
  request: Request,
): Promise<Response> | undefined {
  switch (`${request.method}:${new URL(request.url).pathname}`) {
    case hold:
      return new Promise(() => undefined);
    case cut:
      return Promise.reject(new OfflineError());
    case fail:
      return Promise.resolve(serviceUnavailable());
    case empty:
      return Promise.resolve(jsonResponse(200, 'application/json', { items: [] }));
    default:
      return undefined;
  }
}

const serviceUnavailable = () =>
  jsonResponse(503, 'application/problem+json', {
    type: 'about:blank',
    title: 'Unavailable',
    status: 503,
    code: 'service.unavailable',
    traceId: 'capture',
  });

const jsonResponse = (status: number, contentType: string, body: object): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': contentType } });
