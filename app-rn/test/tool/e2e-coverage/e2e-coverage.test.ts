import { decisionIdsIn } from '../../../tool/common/decisions';
import {
  CoverageError,
  type Covers,
  declarationsInFlow,
  declarationsInTest,
} from '../../../tool/e2e-coverage/declarations';
import { buildReport, regressionsFrom } from '../../../tool/e2e-coverage/report';

const ia = {
  screens: [
    {
      id: 'launch',
      states: [{ id: 'loading' }, { id: 'offline' }],
      exits: [{ to: 'today' }, { to: 'welcome' }],
    },
    { id: 'welcome', states: [], exits: [{ to: 'onboard-call' }] },
  ],
};
const report = (...covers: Covers[]) =>
  buildReport({
    ia,
    decisionTargets: ['D49', 'D50'],
    knownDecisions: new Set(['D49', 'D50', 'D99', 'A13']),
    declarations: covers.map((declared) => ({ origin: 'x.test.tsx:1', ...declared })),
  });

describe('buildReport', () => {
  test('덮은 것과 덮지 않은 것을 셉니다', () => {
    const { exits, states, decisions, byScreen } = report(
      { exits: ['launch>welcome'], decisions: ['D50'] },
      { states: ['launch:offline'], decisions: ['D99'] },
    );
    expect(exits).toEqual({
      covered: 1,
      total: 3,
      uncovered: ['launch>today', 'welcome>onboard-call'],
      coveredBy: { 'launch>welcome': ['x.test.tsx:1'] },
    });
    expect(states).toMatchObject({ covered: 1, uncovered: ['launch:loading'] });
    // D99는 대상이 아니라 세지 않습니다.
    expect(decisions).toMatchObject({ covered: 1, total: 2, uncovered: ['D49'] });
    expect(byScreen).toEqual({
      launch: { exits: { covered: 1, total: 2 }, states: { covered: 1, total: 2 } },
      welcome: { exits: { covered: 0, total: 1 }, states: { covered: 0, total: 0 } },
    });
  });

  test.each<Covers>([
    { exits: ['nowhere>welcome'] },
    { exits: ['launch>onboard-call'] },
    { states: ['launch:missing'] },
    { decisions: ['D777'] },
  ])('없는 값을 가리키면 오류입니다: %j', (covers) => {
    expect(() => report(covers)).toThrow(CoverageError);
  });
});

test('기준선보다 줄어든 종류만 알립니다', () => {
  const counts = (exits: number, states: number, decisions: number) => ({
    exits: { covered: exits },
    states: { covered: states },
    decisions: { covered: decisions },
  });
  const baseline = counts(2, 2, 3);
  expect(regressionsFrom(baseline, counts(1, 2, 2))).toEqual(['exits: 2 → 1', 'decisions: 3 → 2']);
  expect(regressionsFrom(baseline, counts(3, 2, 3))).toEqual([]);
});

describe('선언 읽기', () => {
  test('Jest 흐름의 covers를 자리와 함께 읽습니다', () => {
    const source = `test('도착합니다', () => {
      covers({ exits: ['launch>welcome'], decisions: ['D50'] });
    });`;
    expect(declarationsInTest(source, 'a.test.tsx')).toEqual([
      { origin: 'a.test.tsx:2', exits: ['launch>welcome'], decisions: ['D50'] },
    ]);
  });

  test('Maestro 흐름의 주석을 읽습니다', () => {
    const source = '# 첫 실행\n# covers: {"exits": ["launch>welcome"]}\nappId: x';
    expect(declarationsInFlow(source, 'a.yaml')).toEqual([
      { origin: 'a.yaml:2', exits: ['launch>welcome'] },
    ]);
  });

  test.each([
    'covers({ exits: [path] })',

    'covers({ exits: [`a>${b}`] })',
    'covers({ exits })',
    'covers(declared)',
    'covers({ screens: ["launch"] })',
    'covers({ exits: "launch>welcome" })',
  ])('리터럴 목록이 아니면 오류입니다: %s', (source) => {
    expect(() => declarationsInTest(source, 'a.test.tsx')).toThrow(CoverageError);
  });

  test('Maestro 주석이 JSON이 아니거나 모르는 종류면 오류입니다', () => {
    expect(() => declarationsInFlow('# covers: launch>welcome', 'a.yaml')).toThrow(CoverageError);
    expect(() => declarationsInFlow('# covers: {"to": []}', 'a.yaml')).toThrow(CoverageError);
  });
});

test('결정 로그 표에서 결정 id를 읽습니다', () => {
  expect(decisionIdsIn('| D49 | 2026 | x |\n| A13 | y |\n본문 D50')).toEqual(['D49', 'A13']);
});
