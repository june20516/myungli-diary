import { OPENAPI_PATH, parseOpenApi } from '../../tool/api/openapi-spec';
import { readContract } from '../support/contract-files';

import { type AppLanguage, messagesByLanguage } from '@/core/l10n/messages';
import { problemMessage, problemMessageKey } from '@/core/l10n/problem-messages';

/** 사용자에게 보이지 않아 문구가 필요 없는 code. */
const NOT_USER_FACING = [
  // 고른 오늘의 질문이 그날 후보에 없을 때입니다. 다시 읽고 일반 저장 실패 문구를 보입니다(A115).
  'diary.guide_invalid',
  // web의 셀프 테스트만 부릅니다(S175).
  'quiz.not_found',
  // AdMob이 server에 부르는 웹훅에서만 나옵니다.
  'reward.invalid_signature',
  'reward.expired',
  // 화면 없이 부르는 기기 해제에서만 나옵니다(A66).
  'device.not_found',
  // 토스판만 부르는 콘텐츠, 티켓, 리포트 API(`/v1/content`)에서만 나옵니다(D164).
  'birth.too_young',
  'toss.code_invalid',
  'order.not_found',
  'order.pending',
  'order.refunded',
  'ticket.not_found',
  'report.not_found',
];

/** 화면이 상황에 맞는 문구를 직접 고르는 code(계정 합치기, writing W42). */
const SCREEN_MESSAGES = {
  'merge.same_account': 'accountMergeNotOtherBodySelf',
  'merge.no_account': 'accountMergeNotOtherBodyNone',
} as const;

const codeNode = parseOpenApi(readContract(OPENAPI_PATH)).components?.schemas?.Problem?.properties
  ?.code;
const codes = Object.keys(codeNode?.['x-problem-codes'] as object);
const withoutCommonMessage = [...NOT_USER_FACING, ...Object.keys(SCREEN_MESSAGES)];
const languages = Object.keys(messagesByLanguage) as AppLanguage[];

test.each([
  ['auth.exchange_invalid', 'errorAuthExchangeInvalid'],
  ['not_implemented', 'errorNotImplemented'],
  ['app_check.invalid', 'errorAppCheckInvalid'],
])('%s의 문구 키는 %s입니다', (code, key) => {
  expect(problemMessageKey(code)).toBe(key);
});

test('예외 목록의 code는 모두 계약에 있습니다', () => {
  expect(codes).toEqual(expect.arrayContaining(withoutCommonMessage));
});

test.each(languages)('%s: 문구가 없는 code는 예외 목록과 같습니다', (language) => {
  const missing = codes.filter((code) => !problemMessage(messagesByLanguage[language], code));

  expect(missing.sort()).toEqual([...withoutCommonMessage].sort());
});

test.each(languages)('%s: 화면이 고르는 문구가 있습니다', (language) => {
  for (const key of Object.values(SCREEN_MESSAGES)) {
    expect(messagesByLanguage[language][key]).not.toBe('');
  }
});
