import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Period, RenderedText } from "./types.ts";
import { isNextYear, leadAndRest, monthOf, periodText, plain, yearOf } from "./words.ts";

/** 굵은 첫 문장과 풀이. 나눌 자리를 모르면(전에 만든 리포트) 한 단락입니다. */
export function Read({ text }: { readonly text: RenderedText }) {
  const split = leadAndRest(text);
  if (split === null) return <p className="rest">{plain(text)}</p>;
  return <><p className="first">{split.lead}</p>{split.rest !== "" && <p className="rest">{split.rest}</p>}</>;
}

export function Paragraphs({ texts }: { readonly texts: readonly RenderedText[] }) {
  return texts.map((text, index) => <div key={index}><Read text={text} /></div>);
}

/** 기간을 크게 적을 때. 줄이 바뀌어도 날짜 하나가 둘로 쪼개지지 않습니다. */
export function PeriodTitle({ period }: { readonly period: Period }) {
  const [start, end] = periodText(period).split(" ~ ");
  return <><span className="unbroken">{start} ~</span> <span className="unbroken">{end}</span></>;
}

/** 좁은 칸의 달 이름. 2028년의 달에는 해를 작게 붙입니다. month는 2027-02 모양입니다. */
export function MonthLabel({ month }: { readonly month: string }) {
  const first = `${month}-01`;
  return <>{isNextYear(first) && <><small>{yearOf(first)}년</small> </>}{monthOf(first)}월</>;
}

/** 항목 하나. 화면에 처음 들어올 때 안의 그림이 한 번 자랍니다(body.css의 .seen). */
export function Section({ id, children }: { readonly id?: string; readonly children: ReactNode }) {
  const section = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (section.current === null) return;
    const watching = new IntersectionObserver((entries) => {
      if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
      setSeen(true);
      watching.disconnect();
    });
    watching.observe(section.current);
    return () => { watching.disconnect(); };
  }, []);
  return <section ref={section} id={id} className={seen ? "seen" : undefined}>{children}</section>;
}
