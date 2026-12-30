// 사람마다 다른 이름표(0~4개)를 읽는 말로. 본문, 첫머리, 파일이 함께 씁니다.
import { t } from "../copy/ko.ts";
import { TAG_FAMILIES, type Day, type Period, type ReportTag } from "./types.ts";
import { datesWithin, dayText, periodText } from "./words.ts";

/** 화면이 아는 갈래의 이름표만(계약 1.21.0). 전에 만든 리포트에는 tags가 없습니다. */
export function knownTags(tags: readonly ReportTag[] = []): readonly ReportTag[] {
  return tags.filter(({ family }) => TAG_FAMILIES.some((name) => name === family));
}

/** 28일 있어요, 32일 이어져요, 8일 이어지는 때가 3번 있어요, 한 해 내내 */
export function countText(tag: ReportTag): string {
  const { count, period } = tag;
  if (count === undefined) return t("toss-report.special.tag.count.label.year");
  const runs = periodsOf(tag).length;
  if (count.unit === "day" && runs > 1) return t("toss-report.special.tag.count.label.runs", { n: count.value, k: runs });
  const unit = count.unit === "month" ? "months" : period === undefined ? "times" : "days";
  return t(`toss-report.special.tag.count.label.${unit}`, { n: count.value });
}

/** 이보다 흔하면 드물다고 하지 않습니다(AQ10). 앞서 만든 리포트에는 더 흔한 값이 들어 있습니다. */
const RARE_FROM = 5;

export function rarityText({ rarity }: ReportTag): string | null {
  return rarity === undefined || rarity.oneIn < RARE_FROM ? null : t("toss-report.special.tag.rare.label", { n: rarity.oneIn.toLocaleString("ko") });
}

/** 이만큼까지는 드는 날을 모두 적습니다(V171). server가 이름표의 한마디(note)를 셀 때 쓰는 수와 짝이라, 바꾸면 server도 함께 바꿉니다(AQ11-R7). */
const WRITTEN_ALL = 5;

/** 이어지는 때 모두. 앞서 만든 리포트는 첫째 때만 압니다. */
export const periodsOf = ({ period, allPeriods }: ReportTag): readonly Period[] => allPeriods ?? (period === undefined ? [] : [period]);

export interface Written {
  readonly texts: readonly string[];
  /** 많아서 일부만 적었으면 무엇을 골랐는지 */
  readonly picked: "days" | "period" | null;
}

/** 글로 적을 날이나 때. 많으면 server가 고른 것만입니다. */
export function writtenTimes(tag: ReportTag): Written {
  const { period, dates, allDates = [] } = tag;
  if (period !== undefined) {
    const periods = periodsOf(tag);
    return periods.length <= WRITTEN_ALL ? { texts: periods.map(periodText), picked: null } : { texts: [periodText(period)], picked: "period" };
  }
  if (allDates.length > WRITTEN_ALL) return { texts: dates.map(dayText), picked: "days" };
  return { texts: (allDates.length > 0 ? allDates : dates).map(dayText), picked: null };
}

/** 드는 날 모두. 한 해 내내이거나 날을 다 모르면 null입니다. */
export function datesOfTag(tag: ReportTag, days: readonly Day[]): readonly string[] | null {
  const { period, allDates } = tag;
  if (period !== undefined) return periodsOf(tag).flatMap((one) => datesWithin(one, days));
  return allDates === undefined || allDates.length === 0 ? null : allDates;
}
