// design이 준 열두 달 판의 형식. 값과 동작은 docs/identity/design/web/toss/board가 기준입니다.
declare module "@design/web/toss/board/board.js" {
  interface Run {
    readonly start: string;
    readonly end: string;
  }
  /** 한 덩이가 한 달의 칸에서 보일 모습. 달을 넘으면 칸마다 from, through, to로 나뉘고 start와 end는 덩이 전체의 것입니다. */
  interface Piece extends Run {
    readonly shape: "whole" | "from" | "through" | "to";
    readonly length: number;
    /** 11, 11~12. through이면 비어 있습니다. */
    readonly days: string;
    readonly weekdays: readonly { readonly name: string; readonly weekend: boolean }[];
    /** 같은 날짜에 드는 것 모두 */
    readonly ids: readonly string[];
  }
  interface BoardMonth {
    /** 2027-02 */
    readonly key: string;
    readonly month: number;
    /** 해를 적을 칸에만 있습니다. */
    readonly year: string | null;
    /** 리포트를 만들기 전에 끝난 달 */
    readonly gone: boolean;
    readonly pieces: readonly Piece[];
  }
  export type { BoardMonth, Piece, Run };
  /** 잇따르는 날을 한 덩이로 */
  export function runsOf(dates: readonly string[]): readonly Run[];
  export function boardOf(from: string, kinds: readonly { readonly id: string; readonly runs: readonly Run[] }[]): readonly BoardMonth[];
  /** 날이 든 첫 줄부터 마지막 줄까지. 사이의 빈 줄도 있습니다. */
  export function rowsBetween(months: readonly BoardMonth[]): readonly BoardMonth[];
  export function touches(run: Run, periods: readonly Run[]): boolean;
}
