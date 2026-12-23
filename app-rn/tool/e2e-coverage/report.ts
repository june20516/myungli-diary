import { COVER_KINDS, CoverageError, type CoverDeclaration, type CoverKind } from './declarations';

export interface CoverageIa {
  readonly screens: readonly {
    readonly id: string;
    readonly states: readonly { readonly id: string }[];
    readonly exits: readonly { readonly to: string }[];
  }[];
}

interface Section {
  readonly covered: number;
  readonly total: number;
  readonly uncovered: readonly string[];
  readonly coveredBy: Readonly<Record<string, readonly string[]>>;
}
type Counts = Pick<Section, 'covered' | 'total'>;

/** 제품 지도가 읽는 모양이라 Flutter 앱의 보고서와 같습니다. */
export type CoverageReport = Readonly<Record<CoverKind, Section>> & {
  readonly byScreen: Readonly<Record<string, { exits: Counts; states: Counts }>>;
};

/** 덮은 개수. */
export type Baseline = Readonly<Record<CoverKind, { readonly covered: number }>>;

/** 선언을 IA와 결정에 대조합니다. 없는 경로, 상태, 결정을 가리키면 `CoverageError`입니다. */
export function buildReport(options: {
  ia: CoverageIa;
  /** 덮어야 하는 결정. */
  decisionTargets: readonly string[];
  /** 결정 로그에 있는 모든 결정. 대상이 아니어도 선언할 수 있지만 세지 않습니다. */
  knownDecisions: ReadonlySet<string>;
  declarations: readonly CoverDeclaration[];
}): CoverageReport {
  const { ia, decisionTargets, knownDecisions, declarations } = options;
  const exitsOf = ({ id, exits }: CoverageIa['screens'][number]) =>
    exits.map(({ to }) => `${id}>${to}`);
  const statesOf = ({ id, states }: CoverageIa['screens'][number]) =>
    states.map((state) => `${id}:${state.id}`);

  const targets: Record<CoverKind, readonly string[]> = {
    exits: ia.screens.flatMap(exitsOf),
    states: ia.screens.flatMap(statesOf),
    decisions: decisionTargets,
  };
  const known: Record<CoverKind, ReadonlySet<string>> = {
    exits: new Set(targets.exits),
    states: new Set(targets.states),
    decisions: knownDecisions,
  };
  requireKnown(decisionTargets, knownDecisions, 'decision_targets.json');
  for (const declaration of declarations) {
    for (const kind of COVER_KINDS) {
      requireKnown(declaration[kind] ?? [], known[kind], declaration.origin);
    }
  }

  const section = (kind: CoverKind, keys: readonly string[] = targets[kind]): Section => {
    const all = [...new Set(keys)].sort();
    const originsOf = (key: string) =>
      declarations.filter((declaration) => declaration[kind]?.includes(key)).map((d) => d.origin);
    const covered = all.filter((key) => originsOf(key).length > 0);
    return {
      covered: covered.length,
      total: all.length,
      uncovered: all.filter((key) => !covered.includes(key)),
      coveredBy: Object.fromEntries(covered.map((key) => [key, originsOf(key)])),
    };
  };
  const counts = ({ covered, total }: Section): Counts => ({ covered, total });
  return {
    exits: section('exits'),
    states: section('states'),
    decisions: section('decisions'),
    byScreen: Object.fromEntries(
      ia.screens.map((screen) => [
        screen.id,
        {
          exits: counts(section('exits', exitsOf(screen))),
          states: counts(section('states', statesOf(screen))),
        },
      ]),
    ),
  };
}

function requireKnown(values: readonly string[], known: ReadonlySet<string>, origin: string) {
  const unknown = values.find((value) => !known.has(value));
  if (unknown !== undefined) {
    throw new CoverageError(`${origin}: IA나 결정 로그에 없는 값 "${unknown}"`);
  }
}

/** 기준선보다 줄어든 종류(`exits: 2 → 1`). 개수만 보므로 덮는 항목이 바뀌어도 개수가 같으면 통과합니다. */
export const regressionsFrom = (baseline: Baseline, report: Baseline): string[] =>
  COVER_KINDS.filter((kind) => report[kind].covered < baseline[kind].covered).map(
    (kind) => `${kind}: ${String(baseline[kind].covered)} → ${String(report[kind].covered)}`,
  );
