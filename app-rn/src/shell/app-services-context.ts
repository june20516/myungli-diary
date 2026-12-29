import { createContext, use } from 'react';

import type { AppServices } from './app-services';

export const AppServicesContext = createContext<AppServices | null>(null);

/** 앱이 떠 있는 동안 쓰는 것들. 라우트와 앱 뿌리가 꺼내 화면에 넘깁니다. */
export function useAppServices(): AppServices {
  const services = use(AppServicesContext);
  if (!services) throw new Error('App 아래에서 불러야 합니다');
  return services;
}
