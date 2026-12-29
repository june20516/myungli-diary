import { IA_PATH, type IaContract } from '../../tool/ia/generate-ia';
import { readContract } from '../support/contract-files';

import { iaScreens } from '@/core/ia/gen/ia-screens';
import { isScreenId, screenIdOfSlot } from '@/core/ia/ia';

const { screens } = JSON.parse(readContract(IA_PATH)) as IaContract;

test('계약의 화면과 슬롯이 순서대로 모두 있습니다', () => {
  expect(iaScreens.map(({ id, slots }) => ({ id, slots }))).toEqual(
    screens.map(({ id, slots }) => ({ id, slots: slots.map((slot) => slot.id) })),
  );
});

test('슬롯은 자기 화면에 속하고, 나가는 길은 있는 화면으로 갑니다', () => {
  for (const { id, slots, exits } of iaScreens) {
    expect(new Set(slots.map(screenIdOfSlot))).toEqual(new Set(slots.length > 0 ? [id] : []));
    expect(exits.filter((exit) => !isScreenId(exit))).toEqual([]);
  }
});
