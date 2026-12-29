import { iaKey } from '../../src/core/ia/ia-key';

export const IA_PATH = 'docs/ia/screens.json';
export const IA_HEADER = '// 생성 코드: npm run gen:ia. 손으로 고치지 않습니다.';

/** 생성기가 읽는 만큼만 적은 `screens.json`. */
export interface IaContract {
  screens: {
    id: string;
    tab: string | null;
    presentation: string;
    auth: string;
    states: { id: string }[];
    slots: { id: string }[];
    components: string[];
    exits: { to: string }[];
  }[];
}

/** 화면 목록 소스를 만듭니다. 화면과 슬롯 id 타입은 `ia.ts`가 이 목록에서 끌어냅니다. */
export function generateIaSource({ screens }: IaContract): string {
  checkUniqueKeys(screens.flatMap(({ id, slots }) => [id, ...slots.map((slot) => slot.id)]));

  const list = screens.map(({ id, tab, presentation, auth, states, slots, components, exits }) => ({
    id,
    tab,
    presentation,
    auth,
    states: states.map((state) => state.id),
    slots: slots.map((slot) => slot.id),
    components,
    exits: [...new Set(exits.map((exit) => exit.to))],
  }));
  return [
    IA_HEADER,
    "import type { IaScreen } from '../ia';",
    '',
    '/** IA 화면 목록. */',
    `export const iaScreens = ${JSON.stringify(list)} as const satisfies readonly IaScreen[];`,
  ].join('\n');
}

/** 화면과 슬롯 id가 문구 키로 바뀐 뒤에도 겹치지 않는지 확인합니다. */
function checkUniqueKeys(ids: readonly string[]): void {
  const idByKey = new Map<string, string>();
  for (const id of ids) {
    const key = iaKey(id);
    const previous = idByKey.get(key);
    if (previous !== undefined) {
      throw new Error(`id '${previous}'와 '${id}'가 같은 이름 '${key}'가 됩니다.`);
    }
    idByKey.set(key, id);
  }
}
