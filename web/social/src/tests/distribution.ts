// 결과 분포 측정(AQ6 E3): 무작위 응답으로 결과마다 나온 비율과 고른 정도(최대와 최소 비, 표준편차)를 셉니다.
// 점수표를 바꾸기 앞뒤를 같은 seed로 재어 "지금과 같은 수준"인지 견줍니다. 브라우저에서 쓰지 않지만 Node API는 쓰지 않습니다.
import { STEMS } from "@myungli/saju";
import { judgeGoal, mulberry32, simulate, type GoalModel, type ScoringModel } from "@myungli/quiz";
import { yearLuck } from "./new-year-resolution/luck.ts";

export interface DistributionStats {
  readonly runs: number;
  /** 결과 id → 비율(%). 한 번도 안 나온 결과도 0으로 둡니다. */
  readonly shares: Readonly<Record<string, number>>;
  readonly min: number;
  readonly max: number;
  /** 최대 ÷ 최소. 안 나온 결과가 있으면 Infinity. */
  readonly ratio: number;
  /** 비율(%)의 모표준편차. */
  readonly stdev: number;
}

export interface Distribution {
  readonly testId: string;
  readonly seed: number;
  readonly noBirth: DistributionStats;
  readonly birth: DistributionStats;
}

/** 결과 id 목록과 센 수로 비율과 고른 정도를 냅니다. */
export function distributionStats(ids: readonly string[], counts: ReadonlyMap<string, number>, runs: number): DistributionStats {
  const shares = Object.fromEntries(ids.map((id) => [id, ((counts.get(id) ?? 0) / runs) * 100]));
  const values = Object.values(shares);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const stdev = Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length);
  return { runs, shares, min, max, ratio: min === 0 ? Infinity : max / min, stdev };
}

/** 신년 목표: 무작위 답, 생년월일 있음은 일간 10개를 고르게 돌려 올해 기운 대상을 넣습니다(도달 시험과 같은 방식). */
export function goalDistribution(testId: string, model: GoalModel, ids: readonly string[], runs: number, seed: number): Distribution {
  const measure = (withBirth: boolean): DistributionStats => {
    const random = mulberry32(seed);
    const counts = new Map<string, number>();
    for (let index = 0; index < runs; index += 1) {
      const answers = model.questions.map((question) => Math.floor(random() * question.length));
      const stem = STEMS[index % STEMS.length];
      if (stem === undefined) throw new Error("천간");
      const { resultId } = judgeGoal(model, answers, withBirth ? yearLuck(stem).targets : null);
      counts.set(resultId, (counts.get(resultId) ?? 0) + 1);
    }
    return distributionStats(ids, counts, runs);
  };
  return { testId, seed, noBirth: measure(false), birth: measure(true) };
}

/** 신년 취미: 보정값까지 넣은 모델로 `simulate`(생년월일 있음은 부족한 오행을 무작위로). */
export function hobbyDistribution(testId: string, model: ScoringModel, runs: number, seed: number): Distribution {
  const ids = model.results.map((result) => result.id);
  const measure = (withSaju: boolean): DistributionStats => distributionStats(ids, simulate(model, runs, seed, withSaju).counts, runs);
  return { testId, seed, noBirth: measure(false), birth: measure(true) };
}

/** JSON으로 저장하면 Infinity가 null이 되므로 수가 아닌 값도 ∞로 봅니다. */
const fixed = (value: number | null): string => (typeof value === "number" && Number.isFinite(value) ? value.toFixed(2) : "∞");
const percent = fixed;
const times = fixed;

/** 앞뒤 분포를 PR에 붙일 Markdown 표로 냅니다. 요약(최소, 최대, 비, 표준편차) 뒤에 결과마다 비율. */
export function compareTable(before: Distribution, after: Distribution, names: ReadonlyMap<string, string>): string {
  const cases = [
    { label: "생년월일 없음", pick: (entry: Distribution) => entry.noBirth },
    { label: "생년월일 있음", pick: (entry: Distribution) => entry.birth },
  ] as const;
  const summary = [
    "| 경우 | 최소 % (앞 → 뒤) | 최대 % | 최대÷최소 | 표준편차 %p |",
    "| --- | --- | --- | --- | --- |",
    ...cases.map(({ label, pick }) => {
      const [a, b] = [pick(before), pick(after)];
      return `| ${label} | ${percent(a.min)} → ${percent(b.min)} | ${percent(a.max)} → ${percent(b.max)} | ${times(a.ratio)} → ${times(b.ratio)} | ${a.stdev.toFixed(3)} → ${b.stdev.toFixed(3)} |`;
    }),
  ];
  const ids = Object.keys(after.noBirth.shares);
  const rows = [
    "| 결과 | 없음 앞 % | 없음 뒤 % | 있음 앞 % | 있음 뒤 % |",
    "| --- | --- | --- | --- | --- |",
    ...ids.map(
      (id) =>
        `| ${names.get(id) ?? id} (\`${id}\`) | ${percent(before.noBirth.shares[id] ?? 0)} | ${percent(after.noBirth.shares[id] ?? 0)} | ${percent(before.birth.shares[id] ?? 0)} | ${percent(after.birth.shares[id] ?? 0)} |`,
    ),
  ];
  return [`무작위 응답 ${after.noBirth.runs.toLocaleString("en-US")}회, seed ${after.seed}`, "", ...summary, "", ...rows].join("\n");
}
