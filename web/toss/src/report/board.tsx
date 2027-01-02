// 열두 달 판(design README "기간을 그리는 부품"). 한 줄이 세 달이고, 드는 날을 몇이든 날짜와 요일로 모두 적습니다.
import { boardOf, rowsBetween, type BoardMonth, type Piece } from "@design/web/toss/board/board.js";
import type { ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { groupOf } from "./groups.ts";
import type { Stretch, When } from "./when.ts";
import { spokenStretch, stretchDays, stretchWeekdays, type Dates } from "./when-words.ts";
import { weekdaysNote } from "./words.ts";

const ROW = 3;

/** 세 달씩 한 줄 */
export function boardRows(months: readonly BoardMonth[]): readonly (readonly BoardMonth[])[] {
  return Array.from({ length: Math.ceil(months.length / ROW) }, (_, row) => months.slice(row * ROW, (row + 1) * ROW));
}

/** 달마다 놓일 날짜. from은 리포트를 만든 날입니다. */
export function whenMonths({ key, stretches }: When, from: string): readonly BoardMonth[] {
  return rowsBetween(boardOf(from, [{ id: key, runs: stretches }]));
}

/** 21~24(금~월), 10~11(목, 금), 24(일) */
function Weekdays({ piece: { weekdays, length } }: { readonly piece: Piece }) {
  return <small>{weekdaysNote(weekdays.map(({ name }) => name), length)}</small>;
}

/** unit은 숫자 뒤의 낱말입니다. 판에서는 칸이 좁아 붙이지 않습니다. */
export function PieceText({ piece, unit = "" }: { readonly piece: Piece; readonly unit?: string }) {
  const { shape, days } = piece;
  return shape === "whole" ? <>{days}{unit}<Weekdays piece={piece} /></> : t(`toss-report.special.when.span.label.${shape}`, { d: days });
}

function DateMark({ piece, stretch }: { readonly piece: Piece; readonly stretch: Stretch | undefined }) {
  const names = ["date", piece.shape, "film", ...(stretch?.isPast === true ? ["past"] : [])];
  return <span className={names.join(" ")}><PieceText piece={piece} /></span>;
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

/** 때가 하나이고 이레까지면 이름 아래의 날짜로 충분합니다(AQ13). */
export const hasBoard = (when: When) => when.span !== "year" && (when.stretches.length > 1 || groupOf(when) === "long");

/** 특별한 날 하나의 판. months는 whenMonths이고, 파일은 줄을 나누어 그립니다. */
export function WhenBoard({ when: { stretches }, months }: { readonly when: When; readonly months: readonly BoardMonth[] }) {
  const stretchAt = new Map(stretches.map((stretch) => [stretch.start, stretch]));
  return (
    <div className="board" aria-hidden="true">
      {months.map((month) => (
        <MonthPlace key={month.key} month={month}>
          <div className="dates">{month.pieces.map((piece) => <DateMark key={piece.start} piece={piece} stretch={stretchAt.get(piece.start)} />)}</div>
        </MonthPlace>
      ))}
    </div>
  );
}

/** 달 이름을 곁에 두고 짧게 적은 날짜. 낭독기로는 달과 날을 온전히 읽습니다. */
export function ShortDate({ spoken, children }: { readonly spoken: string; readonly children: ReactNode }) {
  return <><span aria-hidden="true">{children}</span><span className="spoken">{spoken} </span></>;
}

/** 낭독기로는 드는 날을 차례대로 읽습니다. */
export function SpokenDates({ when: { stretches } }: { readonly when: When }) {
  return <ul className="spoken">{stretches.map((stretch) => <li key={stretch.start}>{spokenStretch(stretch)}</li>)}</ul>;
}
