// 올해(2027 정미년) 기운: 천간 정(丁)과 지지 미(未)의 본기 기(己)가 일간에게 어떤 십성인지, 그 십성이 가리키는 대상.
import { tenGod, type Stem, type TenGod } from "@myungli/saju";
import { TEN_GOD_TARGET, type TargetId } from "./mapping.ts";

export interface YearLuck {
  readonly ding: TenGod;
  readonly ji: TenGod;
  /** [정(丁) 쪽 대상, 기(己) 쪽 대상]. 판정이 동점일 때 앞쪽을 씁니다. */
  readonly targets: readonly [ding: TargetId, ji: TargetId];
}

export function yearLuck(dayStem: Stem): YearLuck {
  const ding = tenGod(dayStem, "丁");
  const ji = tenGod(dayStem, "己");
  return { ding, ji, targets: [TEN_GOD_TARGET[ding], TEN_GOD_TARGET[ji]] };
}
