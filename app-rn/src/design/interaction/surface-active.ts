import { createContext, use } from 'react';

/**
 * 이 화면이나 시트가 다 들어왔고 위에 덮인 것이 없는지. 화면 전환 틀과 시트가 알려 주고, 되풀이하는 움직임이 이
 * 값을 보고 멈춥니다.
 */
export const SurfaceActiveContext = createContext(true);

export const useSurfaceActive = (): boolean => use(SurfaceActiveContext);
