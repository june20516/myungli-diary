import type { ScreenId } from '@/core/ia/ia';

/** 화면이나 시트가 지키는 IA 명세. */
export interface ScreenSpec {
  /** 직접 처리하는 IA 상태 id. */
  readonly states: readonly string[];
  /** 실제로 여는 화면 id. */
  readonly exits: readonly ScreenId[];
}

/** 앱의 화면과 시트. 계약 시험이 IA와 견줍니다. */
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
  welcome: { states: [], exits: ['onboard-call', 'login'] },
  // 정보 수정에서 열면 고친 값을 돌려주며 닫습니다.
  'onboard-call': { states: [], exits: ['onboard-birth', 'profile-edit'] },
  'onboard-birth': { states: ['out-of-range'], exits: ['onboard-time', 'profile-edit'] },
  'onboard-time': { states: ['time-unknown'], exits: ['onboard-gender', 'profile-edit'] },
  'onboard-gender': {
    states: [],
    exits: ['preview', 'birthplace', 'notify-ask', 'profile-edit'],
  },
  birthplace: {
    states: ['loading', 'empty', 'error'],
    exits: ['calc-basis', 'preview', 'notify-ask', 'profile-edit', 'settings'],
  },
  preview: {
    states: ['loading', 'error', 'offline', 'time-unknown'],
    exits: ['login', 'onboard-call'],
  },
  login: {
    states: ['error'],
    exits: ['consent', 'today', 'ad-consent', 'notify-ask', 'onboard-call'],
  },
  consent: { states: ['error'], exits: ['notify-ask', 'onboard-call', 'legal'] },
  'notify-ask': { states: [], exits: ['ad-consent', 'today'] },
  today: {
    states: ['loading', 'error', 'offline', 'time-unknown'],
    exits: [
      'day-sheet',
      'diary-edit',
      'diary-view',
      'explain-sheet',
      'evidence-sheet',
      'tag-sheet',
      'share-preview',
    ],
  },
  calendar: {
    states: ['loading', 'error', 'offline'],
    exits: ['day-sheet', 'event-edit', 'color-rule-sheet'],
  },
  'day-sheet': {
    states: ['loading', 'empty', 'error'],
    exits: ['event-edit', 'diary-view', 'diary-edit', 'explain-sheet'],
  },
  'color-rule-sheet': { states: [], exits: [] },
  'explain-sheet': { states: ['loading', 'error'], exits: ['evidence-sheet', 'tag-diary'] },
  'evidence-sheet': {
    states: ['loading', 'error'],
    exits: ['system-rewarded-ad', 'ad-free'],
  },
  'share-preview': { states: [], exits: ['system-share'] },
  'tag-sheet': { states: ['empty'], exits: ['tag-diary', 'evidence-sheet'] },
  'diary-list': {
    states: ['loading', 'empty', 'error', 'offline'],
    exits: ['diary-view', 'diary-edit', 'explain-sheet'],
  },
  'diary-view': { states: ['loading', 'error'], exits: ['diary-edit', 'explain-sheet'] },
  'diary-edit': { states: ['loading', 'error', 'offline', 'draft'], exits: ['diary-view'] },
  'tag-diary': {
    states: ['loading', 'empty', 'error'],
    exits: ['diary-view', 'explain-sheet'],
  },
  'event-edit': { states: ['loading', 'error', 'offline'], exits: [] },
  'my-saju': {
    states: ['loading', 'error', 'time-unknown'],
    exits: ['saju-chart', 'explain-sheet', 'settings'],
  },
  'saju-chart': {
    states: ['loading', 'error', 'time-unknown'],
    exits: ['explain-sheet', 'evidence-sheet'],
  },
  'calc-basis': { states: [], exits: [] },
  legal: { states: [], exits: [] },
  settings: {
    states: [],
    exits: [
      'ad-free',
      'login-methods',
      'profile-edit',
      'birthplace',
      'calc-basis',
      'account-delete',
      'legal',
      'contact',
      'welcome',
    ],
  },
  'profile-edit': {
    states: ['error'],
    exits: ['onboard-call', 'onboard-birth', 'onboard-time', 'onboard-gender', 'birthplace'],
  },
  contact: { states: ['error'], exits: ['settings'] },
  'ad-free': {
    states: ['loading', 'empty', 'error', 'offline'],
    exits: ['system-purchase', 'purchase-history', 'legal'],
  },
  'purchase-history': { states: ['loading', 'empty', 'error', 'offline'], exits: ['contact'] },
  'login-methods': { states: ['error'], exits: ['account-merge'] },
  'account-merge': { states: ['loading', 'error'], exits: ['login-methods'] },
  'account-delete': { states: ['error'], exits: ['welcome'] },
};
