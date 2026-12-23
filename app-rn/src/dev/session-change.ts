import type { DevSession } from './dev-session';

import { OfflineError } from '@/core/api/app-error';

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
  /** 기기 언어와 지역(예: `en-US`). */
  readonly locale?: string | undefined;
  /** 앱 버전. */
  readonly version?: string | undefined;
  /** 첫 화면 위에 바로 열 경로. */
  readonly open?: string | undefined;
}

export function changeSession(session: DevSession, change: SessionChange): DevSession {
  const { locale, version, open } = change;
  return {
    ...session,
    ...(version !== undefined && { appVersion: version }),
    ...(locale !== undefined && { device: { ...session.device, locale: deviceLocaleOf(locale) } }),
    ...(open !== undefined && { openPath: open }),
    send: (request) => answerOf(change, request) ?? session.send(request),
  };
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
      return Promise.resolve(Response.json({ items: [] }));
    default:
      return undefined;
  }
}

const serviceUnavailable = () =>
  Response.json(
    {
      type: 'about:blank',
      title: 'Unavailable',
      status: 503,
      code: 'service.unavailable',
      traceId: 'capture',
    },
    { status: 503, headers: { 'Content-Type': 'application/problem+json' } },
  );
