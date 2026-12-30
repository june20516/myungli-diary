import { MonthLabel } from "./text.tsx";
import { dayNumber, groupByMonth } from "./words.ts";

/** 날짜를 달마다 한 줄로 모두 적습니다. */
export function FoundDates({ dates }: { readonly dates: readonly string[] }) {
  return (
    <div className="found">
      {groupByMonth(dates.map((date) => ({ date }))).map(({ key, days }) => <p key={key}><span><MonthLabel month={key} /></span><span>{days.map((day) => `${String(dayNumber(day))}일`).join(", ")}</span></p>)}
    </div>
  );
}
