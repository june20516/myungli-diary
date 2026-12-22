import { supportedLanguageOf } from '../l10n/app-locale';

import { type AppError, type FieldProblem, ProblemError } from './app-error';

/** 프로필 입력 칸의 위치(JSON Pointer). */
export const PROFILE_POINTERS = {
  honorific: '/honorific',
  birthDate: '/birth/date',
  birthTime: '/birth/time',
  birthPlace: '/birth/place',
} as const;

/** 위치가 `pointer`이거나 그 아래인 첫 필드 오류. `/birth/time/value`는 `/birth/time` 칸에 붙습니다. */
export function fieldProblemAt(error: AppError, pointer: string): FieldProblem | undefined {
  if (!(error instanceof ProblemError)) return undefined;
  return error.fieldErrors.find(
    (problem) => problem.pointer === pointer || problem.pointer.startsWith(`${pointer}/`),
  );
}

/** 호칭의 글자 수 상한. 스키마 상한은 20이지만 server 규칙(`name.too_long`)이 ko와 ja는 10입니다. */
export const honorificMaxLength = (language: string): number =>
  supportedLanguageOf(language) === 'en' ? 20 : 10;
