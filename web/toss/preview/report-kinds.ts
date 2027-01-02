// 시험 화면에서 고르는 리포트의 이름. 본문은 reports.ts에 있습니다.
export const REPORT_LABELS = {
  early: "1월에 만듦",
  july: "7월 1일에 만듦",
  november: "11월 15일에 만듦",
  noGoodLeft: "11월 15일, 남은 달에 좋은 달이 없음",
  earth: "1월에 만듦, 용신이 토인 사람",
  busy: "1월에 만듦, 특별한 날이 가장 많음",
  overlap: "1월에 만듦, 특별한 날이 가장 겹침",
  twoTags: "1월에 만듦, 이름표가 둘",
  sameDates: "1월에 만듦, 날짜가 모두 같은 이름이 둘",
  beforeIpchun: "1월에 만듦, 입춘 앞에 태어난 사람",
  sparse: "2028년 1월 15일에 만듦, 이름표가 없음",
  nothingSpecial: "특별한 날이 없음",
  similar: "비슷한 달, 이어지는 때, 한마디가 모두 있음",
  noBest: "가장 좋은 날이 없음",
  bestIn2028: "가장 좋은 날이 2028년",
  old: "한눈에가 없는 앞 리포트",
} as const;
export type ReportKind = keyof typeof REPORT_LABELS;
