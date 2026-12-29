import { type Href, router } from 'expo-router';
import { act, fireEvent, screen } from 'expo-router/testing-library';

import { mockBackButton } from './back-button';
import { setFontScale } from './design-harness';
import { measureAt } from './measure-layout';
import { settleApp } from './scenario-app';

import { pathOf, type ScreenId } from '@/core/ia/ia';
import { type AppLanguage, messagesByLanguage } from '@/core/l10n/messages';
import { problemMessage } from '@/core/l10n/problem-messages';
import type { DevSession } from '@/dev/dev-session';
import { createOnboardingDraftStore } from '@/features/onboarding/data/onboarding-draft-store';
import type { OnboardingDraft } from '@/features/onboarding/model/onboarding-draft';
import type { DeviceSettings } from '@/shell/app-environment';

export const KOREAN_DEVICE: DeviceSettings = {
  locale: { languageCode: 'ko', languageRegionCode: 'KR' },
  timezone: () => 'Asia/Seoul',
};

/** 한국 기기에서 다 받은 입력. */
export const FULL_DRAFT: OnboardingDraft = {
  honorific: '별님',
  calendar: 'solar',
  date: { year: 1990, month: 5, day: 15 },
  isLeapMonth: false,
  time: { status: 'known', value: '14:30' },
  gender: 'female',
  city: null,
};

/** 앱을 띄우기 전에 기기에 남겨 둘 입력. `openScenario`의 `prepare`에 넘깁니다. */
export const withDraft =
  (draft: OnboardingDraft = FULL_DRAFT) =>
  ({ database }: Pick<DevSession, 'database'>): Promise<void> =>
    createOnboardingDraftStore(database).write(draft);

export const savedDraft = ({ database }: Pick<DevSession, 'database'>) =>
  createOnboardingDraftStore(database).read();

/** 앱 전체를 띄우는 시험의 준비. 돌려준 것으로 시스템 뒤로 가기를 누릅니다. */
export function prepareFlowTest(): ReturnType<typeof mockBackButton> {
  jest.useFakeTimers();
  setFontScale(1);
  measureAt(700);
  return mockBackButton();
}

export function endFlowTest(): void {
  jest.restoreAllMocks();
  jest.useRealTimers();
}

export async function openPath(path: Href): Promise<void> {
  await act(() => {
    router.push(path);
  });
  await settleApp();
}

export const goTo = (screenId: ScreenId): Promise<void> => openPath(pathOf(screenId));

export async function press(testID: string): Promise<void> {
  await fireEvent.press(screen.getByTestId(testID));
  await settleApp();
}

/** 화면이 바뀌기 전에 한 번 더 누릅니다. */
export async function pressTwice(target: ReturnType<typeof screen.getByTestId>): Promise<void> {
  await fireEvent.press(target);
  await fireEvent.press(target);
  await settleApp();
}

/** server 오류 code의 문구. */
export function problemText(language: AppLanguage, code: string): string {
  const text = problemMessage(messagesByLanguage[language], code);
  if (text === undefined) throw new Error(`문구가 없는 code입니다: ${code}`);
  return text;
}

export const nextButton = (label = messagesByLanguage.ko.onboardingNext) =>
  screen.getByRole('button', { name: label });

export async function pressNext(label?: string): Promise<void> {
  await fireEvent.press(nextButton(label));
  await settleApp();
}
