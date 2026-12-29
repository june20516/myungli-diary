import type { ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { Part } from "./text.tsx";
import type { RenderedText, SpecialDays } from "./types.ts";
import { dayText, periodText, plain, weekdayText } from "./words.ts";

function Special({ title, when, text }: { readonly title: string; readonly when: ReactNode; readonly text: RenderedText }) {
  return <article className="special"><h3 className="label">{title}</h3><div className="display">{when}</div><p className="read-s">{plain(text)}</p></article>;
}

/** 원고에 이름이 있는 방향. 엔진은 다섯 방향만 냅니다(AQ8-R5). */
const DIRECTIONS = ["n", "e", "s", "w", "sw"] as const;

function tripText(trip: NonNullable<SpecialDays["trip"]>): string {
  const direction = DIRECTIONS.find((name) => name === trip.direction);
  return direction === undefined ? periodText(trip) : `${periodText(trip)}, ${t(`toss-report.special.travel.direction.label.${direction}`)}`;
}

export function hasSpecialDays({ best, trip, promise, sameName }: SpecialDays): boolean {
  return [best, trip, promise, sameName].some((each) => each !== undefined);
}

export function SpecialPart({ days: { best, trip, promise, sameName } }: { readonly days: SpecialDays }) {
  return (
    <Part id="days" title={t("toss-report.special.section.head")}>
      {best !== undefined && <Special title={t("toss-report.special.best.title")} when={weekdayText(best.date)} text={best.text} />}
      {trip !== undefined && (
        <Special title={t("toss-report.special.travel.title")} when={tripText(trip)} text={trip.text} />
      )}
      {promise !== undefined && (
        <Special title={t("toss-report.special.promise.title")} when={<ul className="dates">{promise.dates.map((date) => <li key={date}>{dayText(date)}</li>)}</ul>} text={promise.text} />
      )}
      {sameName !== undefined && <Special title={t("toss-report.special.jeongmi.title")} when={weekdayText(sameName.date)} text={sameName.text} />}
    </Part>
  );
}
