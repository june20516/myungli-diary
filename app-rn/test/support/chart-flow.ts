import { fireEvent, screen, within } from 'expo-router/testing-library';

import { settleApp } from './scenario-app';

import type { ScreenId } from '@/core/ia/ia';
import { messagesByLanguage } from '@/core/l10n/messages';

const { ko } = messagesByLanguage;

export const openMySajuTab = async (): Promise<void> => {
  await fireEvent.press(within(screen.getByTestId('bottom-bar')).getByLabelText(ko.tabMe));
  await settleApp();
};

/** 열려 있는 화면이나 시트의 안. */
export const inside = (id: ScreenId) => within(screen.getByTestId(id));

/** 용어 칩을 누릅니다. 같은 이름이 여럿이면 `index`번째입니다. */
export async function pressTerm(within: ReturnType<typeof inside>, label: string, index = 0) {
  const chip = within.getAllByLabelText(ko.termTokenSemantics({ term: label }))[index];
  if (!chip) throw new Error(`${label} 칩이 ${String(index + 1)}개보다 적습니다.`);
  await fireEvent.press(chip);
  await settleApp();
}

/** 풀이 시트의 "근거 보기"를 누릅니다. */
export async function openEvidenceFromExplain(): Promise<void> {
  await fireEvent.press(inside('explain-sheet').getByRole('button', { name: / 근거 보기$/ }));
  await settleApp();
}
