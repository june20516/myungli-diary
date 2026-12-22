import { iaScreens } from './gen/ia-screens';

/** IA 화면 한 개. 계약은 `docs/ia/screens.json`입니다. */
export interface IaScreen {
  readonly id: string;
  /** 속한 탭. 탭에 속하지 않으면 null. */
  readonly tab: 'today' | 'calendar' | 'diary' | 'me' | null;
  readonly presentation: 'page' | 'half-sheet' | 'full-sheet' | 'system';
  /** 볼 수 있는 인증 상태. guest는 로그인 전만, member는 로그인 후만입니다. */
  readonly auth: 'guest' | 'member' | 'any';
  readonly states: readonly string[];
  readonly slots: readonly string[];
  readonly components: readonly string[];
  /** 나가는 화면 id. */
  readonly exits: readonly string[];
}

type GeneratedScreen = (typeof iaScreens)[number];

export type ScreenId = GeneratedScreen['id'];
/** 화면 안 글과 버튼 자리. 예: `today.fortune.body` */
export type SlotId = GeneratedScreen['slots'][number];
export type ComponentId = GeneratedScreen['components'][number];

const screensById: ReadonlyMap<string, IaScreen> = new Map(
  iaScreens.map((screen) => [screen.id, screen]),
);

export function isScreenId(value: string): value is ScreenId {
  return screensById.has(value);
}

export function findScreen(id: string): IaScreen | undefined {
  return screensById.get(id);
}

/** 화면의 경로. */
export function pathOf<Id extends ScreenId>(id: Id): `/${Id}` {
  return `/${id}`;
}

/** 슬롯이 속한 화면. */
export function screenIdOfSlot(slotId: SlotId): ScreenId {
  // 슬롯 id의 첫 마디는 늘 화면 id입니다(계약 시험이 확인).
  return slotId.slice(0, slotId.indexOf('.')) as ScreenId;
}

export function screenHasComponent(id: ScreenId, component: ComponentId): boolean {
  return findScreen(id)?.components.includes(component) ?? false;
}
