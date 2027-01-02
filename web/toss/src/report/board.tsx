// 열두 달 판(design README "기간을 그리는 부품"). 한 줄이 세 달이고, 드는 날을 몇이든 날짜와 요일로 모두 적습니다.
import { boardOf, type BoardMonth, type Piece } from "@design/web/toss/board/board.js";
import type { CSSProperties, ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { groundLook, type Ground } from "./band.tsx";
import type { Stretch, When } from "./when.ts";
import { spokenStretch, stretchDays, stretchWeekdays } from "./when-words.ts";
import { weekdaysNote } from "./words.ts";

/** 날짜 표의 바탕: 이름표의 띠 색, 막(가장 좋은 날과 여행), 먹색(약속의 날) */
export type DateLook = { readonly ground: Ground } | "film" | "ink";

/** 날짜 표가 이어받을 색 */
function inherited(look: DateLook): { readonly className: string; readonly style?: CSSProperties } {
  if (look === "film") return { className: "board" };
  if (look === "ink") return { className: "board", style: { "--ground": "var(--ink)" } as CSSProperties };
  const { className, style } = groundLook(look.ground);
  return { className: `board ${className}`, style };
}

const ROW = 3;

/** 세 달씩 한 줄 */
export function boardRows(months: readonly BoardMonth[]): readonly (readonly BoardMonth[])[] {
  return Array.from({ length: Math.ceil(months.length / ROW) }, (_, row) => months.slice(row * ROW, (row + 1) * ROW));
}

/** 날이 든 첫 줄부터 마지막 줄까지. 사이의 빈 줄을 빼면 달이 건너뛰어 빠진 것으로 읽힙니다(AQ12-R13). */
export function datedRows(months: readonly BoardMonth[]): readonly BoardMonth[] {
  const rows = boardRows(months);
  const isDated = rows.map((row) => row.some(({ pieces }) => pieces.length > 0));
  return rows.slice(isDated.indexOf(true), isDated.lastIndexOf(true) + 1).flat();
}

/** 달마다 놓일 날짜. from은 리포트를 만든 날입니다. */
export function whenMonths({ key, stretches }: When, from: string): readonly BoardMonth[] {
  return datedRows(boardOf(from, [{ id: key, runs: stretches }]));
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

function DateMark({ piece, stretch, look }: { readonly piece: Piece; readonly stretch: Stretch | undefined; readonly look: DateLook }) {
  const names = ["date", piece.shape, ...(look === "film" ? ["film"] : []), ...(stretch?.isPast === true ? ["past"] : [])];
  return <span className={names.join(" ")}><PieceText piece={piece} /></span>;
}

function MonthName({ month: { month, year } }: { readonly month: BoardMonth }) {
  return <p className="month">{year !== null && <small>{year}년</small>}{month}월</p>;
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
export function StretchDate({ stretch }: { readonly stretch: Stretch }) {
  return <>{stretchDays(stretch)}<small>{stretchWeekdays(stretch)}</small></>;
}

/** 특별한 날 하나의 판. months는 whenMonths이고, 파일은 줄을 나누어 그립니다. */
export function WhenBoard({ when: { stretches }, months, look }: { readonly when: When; readonly months: readonly BoardMonth[]; readonly look: DateLook }) {
  const stretchAt = new Map(stretches.map((stretch) => [stretch.start, stretch]));
  return (
    <div {...inherited(look)} aria-hidden="true">
      {months.map((month) => (
        <MonthPlace key={month.key} month={month}>
          <div className="dates">{month.pieces.map((piece) => <DateMark key={piece.start} piece={piece} stretch={stretchAt.get(piece.start)} look={look} />)}</div>
        </MonthPlace>
      ))}
    </div>
  );
}

/** 낭독기로는 드는 날을 차례대로 읽습니다. */
export function SpokenDates({ when: { stretches } }: { readonly when: When }) {
  return <ul className="spoken">{stretches.map((stretch) => <li key={stretch.start}>{spokenStretch(stretch)}</li>)}</ul>;
}
