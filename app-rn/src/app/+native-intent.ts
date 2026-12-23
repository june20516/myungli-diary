import { pathOf } from '@/core/ia/ia';

/**
 * 앱은 늘 launch에서 시작하고, 밖에서 온 링크로는 화면을 옮기지 않습니다(#1254). 로그인 복귀 같은 링크는 각 모듈이
 * 직접 받습니다.
 */
export const redirectSystemPath = ({ initial }: { initial: boolean }): string | null =>
  initial ? pathOf('launch') : null;
