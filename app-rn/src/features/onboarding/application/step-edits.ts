import type { BirthDate } from '../data/birth-checks-repository';

import type { components } from '@/core/api/gen/schema';

type Schemas = components['schemas'];

/** 온보딩 입력 화면이 정보 수정에서 열렸을 때 돌려주는 값(A19). */
export interface StepValues {
  'onboard-call': string;
  'onboard-birth': BirthDate;
  'onboard-time': Schemas['BirthTime'];
  'onboard-gender': Schemas['Birth']['gender'];
  birthplace: Schemas['City'];
}

export type StepId = keyof StepValues;

/** 고칠 값 하나를 입력 화면에 맡기는 것. */
export interface StepEdit<Id extends StepId = StepId> {
  /** 시작할 값. 출생지는 도시 이름을 다시 찾으므로 늘 null입니다. */
  readonly initial: StepValues[Id] | null;
  /** 시진을 확인할 때 쓸, 아직 저장하지 않은 생일(D58). */
  readonly birthDate?: BirthDate;
  /** 고른 값을 받고 다음 화면으로 갑니다. */
  readonly finish: (value: StepValues[Id]) => void;
}

export type StepEdits = ReturnType<typeof createStepEdits>;

/**
 * 입력 화면에 넘기는 수정. 경로에는 `?mode=edit`만 남기고 개인 정보는 메모리로만 넘깁니다. 앱을 다시 켰거나 경로로
 * 바로 열었으면 없습니다.
 */
export function createStepEdits() {
  let waiting: { id: StepId; edit: unknown } | null = null;
  return {
    handOver<Id extends StepId>(id: Id, edit: StepEdit<Id>): void {
      waiting = { id, edit };
    },
    received: <Id extends StepId>(id: Id): StepEdit<Id> | null =>
      waiting?.id === id ? (waiting.edit as StepEdit<Id>) : null,
  };
}
