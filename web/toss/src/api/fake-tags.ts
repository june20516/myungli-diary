// 시험용 이름표 넷. 계약의 견본에 아직 이름표가 없어 모양마다 하나씩 둡니다(날, 날, 기간, 한 해).
import type { Day, RenderedText, ReportTag } from "../report/types.ts";

const say = (lead: string, rest: string): RenderedText => ({ leadCount: 1, segments: [{ text: lead }, { text: ` ${rest}` }] });
const title = (text: string): RenderedText => ({ leadCount: 1, segments: [{ text }] });

/** 잘 풀리는 날에서 고르게 뽑은 count일 */
function spread(days: readonly Day[], count: number, from: number): readonly string[] {
  const good = days.filter(({ luckLevel }) => luckLevel === "very_good" || luckLevel === "good");
  return Array.from({ length: count }, (_, index) => good[Math.floor(((index + from) / count) * good.length)]?.date ?? "");
}

export function fakeTags(days: readonly Day[]): readonly ReportTag[] {
  const trips = spread(days, 28, 0.3);
  const works = spread(days, 17, 0.6);
  return [
    {
      kind: "yeokma", family: "movement", title: title("훌쩍 떠나기 좋은 날"), count: { value: 28, unit: "day" }, allDates: trips, dates: [1, 14, 26].map((index) => trips[index] ?? ""), rarity: { oneIn: 14 },
      text: say("길을 나서거나 늘 있던 자리를 바꾸기 좋아요.", "사주에 있는 역마, 곧 먼 길을 달리는 말에서 온 글자가 이날에도 와요. 멀리 가지 못하면 안 가 본 골목도 좋아요."),
    },
    {
      kind: "gwanseong_day", family: "work", title: title("해낸 일을 내보이는 날"), count: { value: 17, unit: "day" }, allDates: works, dates: [2, 9].map((index) => works[index] ?? ""), rarity: { oneIn: 12 },
      text: say("맡은 일을 보여 주고 약속을 지키기 좋아요.", "사주가 반기는 일과 책임의 기운이 그날의 두 글자에 모두 들어 있어요. 조용히 해 온 일을 이날 꺼내 보세요."),
    },
    {
      kind: "no_caution_run", family: "timing", title: title("조심할 날이 없는 기간"), count: { value: 32, unit: "day" }, dates: [], period: { start: "2027-09-02", end: "2027-10-03" }, rarity: { oneIn: 9 },
      text: say("마음 편히 계획을 잡기 좋아요.", "달력에서 조심할 날이 3주 이상 한 번도 없어요. 여행이나 모임 날짜를 고른다면 여기부터 살펴보세요."),
    },
    {
      kind: "gwiin_year", family: "helper", title: title("귀인이 드는 해"), dates: [], rarity: { oneIn: 3 },
      text: say("한 해 동안 먼저 도움을 청해 볼 만해요.", "태어난 날의 글자로 귀인을 찾으면 올해 땅의 글자인 미가 나와요. 옛 책도 귀인이 드는 해를 반갑게 여겼어요."),
    },
  ];
}
