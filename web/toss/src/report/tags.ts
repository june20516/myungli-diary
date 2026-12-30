// 사람마다 다른 이름표(0~4개)를 읽는 말로. 본문, 첫머리, 파일이 함께 씁니다.
import { t } from "../copy/ko.ts";
import { TAG_FAMILIES, type Day, type ReportTag } from "./types.ts";
import { datesWithin } from "./words.ts";

/** 화면이 아는 갈래의 이름표만(계약 1.21.0). 전에 만든 리포트에는 tags가 없습니다. */
export function knownTags(tags: readonly ReportTag[] = []): readonly ReportTag[] {
  return tags.filter(({ family }) => TAG_FAMILIES.some((name) => name === family));
}

/** 28일 있어요, 32일 이어져요, 한 해 내내 */
export function countText({ count, period }: ReportTag): string {
  if (count === undefined) return t("toss-report.special.tag.count.label.year");
  const unit = count.unit === "month" ? "months" : period === undefined ? "times" : "days";
  return t(`toss-report.special.tag.count.label.${unit}`, { n: count.value });
}

/** 이보다 흔하면 드물다고 하지 않습니다(AQ10). 앞서 만든 리포트에는 더 흔한 값이 들어 있습니다. */
const RARE_FROM = 5;

export function rarityText({ rarity }: ReportTag): string | null {
  return rarity === undefined || rarity.oneIn < RARE_FROM ? null : t("toss-report.special.tag.rare.label", { n: rarity.oneIn.toLocaleString("ko") });
}

/** 드는 날 모두. 한 해 내내이거나 날을 다 모르면 null입니다. */
export function datesOfTag({ period, allDates }: ReportTag, days: readonly Day[]): readonly string[] | null {
  if (period !== undefined) return datesWithin(period, days);
  return allDates === undefined || allDates.length === 0 ? null : allDates;
}
