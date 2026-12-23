import { createContext, use } from 'react';

/** 화면 전환 틀이 화면마다 줍니다. 아래에 다른 화면이 없으면 undefined입니다. */
export const GoBackContext = createContext<(() => void) | undefined>(undefined);

/** 이 화면을 닫고 앞 화면으로 돌아가는 동작. 돌아갈 곳이 없으면 undefined라 뒤로 버튼을 그리지 않습니다. */
export const useGoBack = (): (() => void) | undefined => use(GoBackContext);
