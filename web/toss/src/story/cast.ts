// 첫머리에 나오는 양의 자세와 소품. 짝은 가안이고 design 명세가 오면 바꿉니다(#1989).
import type { ReportTag } from "../report/types.ts";

export type Pose = "front" | "side" | "back" | "curl" | "star" | "trip" | "friends" | "letter" | "wow" | "jump";

/** 특별한 날마다 자기 소품 하나(AQ9-R6). 열쇠는 이름표의 종류이고, 값은 그림 파일의 이름입니다. */
const PROP_OF = {
  best: "cup",
  trip: "suitcase",
  jaeseong_day: "piggybank",
  siksin_jaeseong: "medal",
  gwanseong_day: "certificate",
  jeonggwan_inseong: "checklist",
  inseong_day: "book",
  siksang_day: "pot",
  bigyeop_day: "tandem",
  samhap: "puzzle",
  samhap_with_year: "mugs",
  gwiin_virtue: "lantern",
  gwiin_year: "clover",
  yeokma: "compass",
  dohwa: "hat",
  hwagae: "moon",
  good_days_run: "balloons",
  no_caution_run: "umbrella",
  good_months_run: "sprout",
  cheonsa: "wave",
} as const;

export type Prop = (typeof PROP_OF)[keyof typeof PROP_OF];

/** 모르는 종류의 이름표에는 소품이 없습니다. */
export function propOf(kind: string): readonly Prop[] {
  return Object.entries(PROP_OF).filter(([known]) => known === kind).map(([, prop]) => prop);
}

/** 이만큼 드문 이름표에는 양이 놀랍니다. */
const WOW_FROM = 20;
const FRIENDS = ["bigyeop_day", "samhap", "samhap_with_year"];
const JUMP = ["gwiin_virtue", "gwiin_year"];

export function tagPose({ kind, family, rarity }: ReportTag): Pose {
  if (FRIENDS.includes(kind)) return "friends";
  if (JUMP.includes(kind)) return "jump";
  if (rarity !== undefined && rarity.oneIn >= WOW_FROM) return "wow";
  return family === "expression" ? "letter" : "side";
}
