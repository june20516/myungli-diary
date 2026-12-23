import type { ScreenId } from '@/core/ia/ia';

/** 옮긴 화면이나 시트가 IA 명세를 어디까지 지키는지. */
export interface ScreenSpec {
  /** 직접 처리하는 IA 상태 id. */
  readonly states: readonly string[];
  /** 실제로 여는 화면 id. */
  readonly exits: readonly ScreenId[];
}

/** 옮긴 화면과 시트. 화면을 옮기는 PR이 하나씩 더하고, 계약 시험이 IA와 견줍니다. */
export const screenSpecs: Partial<Record<ScreenId, ScreenSpec>> = {
  launch: {
    states: ['loading', 'offline'],
    exits: [
      'today',
      'notify-ask',
      'ad-consent',
      'consent',
      'onboard-call',
      'welcome',
      'force-update',
    ],
  },
  'force-update': { states: [], exits: [] },
};
