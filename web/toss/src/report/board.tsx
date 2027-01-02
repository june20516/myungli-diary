// 날짜를 적는 작은 조각과, 날짜로 찾기의 달 칸(design README "기간을 그리는 부품").
import type { BoardMonth, Piece } from "@design/web/toss/board/board.js";
import type { ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { stretchDays, stretchWeekdays, type Dates } from "./when-words.ts";
import { weekdaysNote } from "./words.ts";

/** 21~24(금~월), 10~11(목, 금), 24(일) */
export function PieceText({ piece: { days, weekdays, length } }: { readonly piece: Piece }) {
  return <>{days}<small>{weekdaysNote(weekdays.map(({ name }) => name), length)}</small></>;
}

function MonthName({ month: { month, year } }: { readonly month: BoardMonth }) {
  return <p className="month">{year !== null && <small>{year}년 </small>}{month}월</p>;
}

/** 판의 달 하나. 날짜가 없으면 "없음"을 적습니다. */
export function MonthPlace({ month, children }: { readonly month: BoardMonth; readonly children: ReactNode }) {
  const isEmpty = month.pieces.length === 0;
  return (
    <div className={[...(isEmpty ? ["empty"] : []), ...(month.gone ? ["gone"] : [])].join(" ")}>
      <MonthName month={month} />
      {isEmpty ? <span className="none">{t("toss-report.special.all.none.label.cell")}</span> : children}
    </div>
  );
}

/** 10월 24일(일). 요일은 작게 적습니다. */
export function StretchDate({ stretch }: { readonly stretch: Dates }) {
  return <>{stretchDays(stretch)}<small>{stretchWeekdays(stretch)}</small></>;
}

/** 달 이름을 곁에 두고 짧게 적은 날짜. 낭독기로는 달과 날을 온전히 읽습니다. */
export function ShortDate({ spoken, className, children }: { readonly spoken: string; readonly className?: string | undefined; readonly children: ReactNode }) {
  return <><span aria-hidden="true" className={className}>{children}</span><span className="spoken">{spoken} </span></>;
}
