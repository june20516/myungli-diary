import type { CSSProperties } from "react";
import { t } from "../copy/ko.ts";
import { ChapterSheep, DECADE_GROUND, Head } from "./band.tsx";
import { decadeYears } from "./figures.ts";
import { Paragraphs, Section } from "./text.tsx";
import type { Daeun, Natal, Pillar } from "./types.ts";
import { BRANCHES, ELEMENTS, STEMS, decadeText, type Letter } from "./words.ts";

/** 앱과 같이 왼쪽부터 시간, 날, 달, 해 */
const COLUMNS = ["hour", "day", "month", "year"] as const;

export function Chip({ letter: [hanja, reading, element] }: { readonly letter: Letter }) {
  return <span className={`chip ${element}`}><b lang="ko-Hani" aria-hidden="true">{hanja}</b>{reading}</span>;
}

function Letters({ pillar }: { readonly pillar: Pillar | undefined }) {
  if (pillar === undefined) return <span className="chip none">{t("toss-report.nature.time-unknown.label")}</span>;
  return <><Chip letter={STEMS[pillar.stem]} /><Chip letter={BRANCHES[pillar.branch]} /></>;
}

/** 없는 기운의 칸 폭 */
const ZERO_WIDTH = 0.6;

/** 네 기둥에 든 다섯 기운의 수. 폭이 수이고, 없는 기운도 0으로 적습니다. */
function FiveElements({ pillars }: { readonly pillars: Natal["pillars"] }) {
  const elements = COLUMNS.flatMap((column) => {
    const pillar = pillars[column];
    return pillar === undefined ? [] : [STEMS[pillar.stem][2], BRANCHES[pillar.branch][2]];
  });
  return (
    <div className="five">
      {ELEMENTS.map(([element, name]) => {
        const count = elements.filter((each) => each === element).length;
        return <span key={element} className={count === 0 ? `${element} zero` : element} style={{ "--n": count === 0 ? ZERO_WIDTH : count } as CSSProperties}>{name} {count}</span>;
      })}
    </div>
  );
}

export function NatalFigure({ pillars }: { readonly pillars: Natal["pillars"] }) {
  return (
    <>
      <div className="pillars">
        {COLUMNS.map((column) => (
          <div key={column}><span className="pillar-name">{t(`toss-report.nature.pillar.label.${column}`)}</span><Letters pillar={pillars[column]} /></div>
        ))}
      </div>
      <FiveElements pillars={pillars} />
    </>
  );
}

export function NatalHead() {
  return <Head cut="born" sheep={<ChapterSheep chapter="born" />}><h2 className="big">{t("toss-report.nature.section.head")}</h2></Head>;
}

export function NatalPart({ natal }: { readonly natal: Natal }) {
  return (
    <Section id="year">
      <NatalHead />
      <div className="text">
        <NatalFigure pillars={natal.pillars} />
        <Paragraphs texts={natal.paragraphs} />
      </div>
    </Section>
  );
}

const ORDINALS = ["첫째", "둘째", "셋째", "넷째", "다섯째", "여섯째", "일곱째", "여덟째", "아홉째", "열째"] as const;

const PLACE_LOOKS = { gone: "gone", now: "now", ahead: undefined } as const;

/** 칸 열 개. 높이는 모두 같고 올해만 먹색과 세모로 가립니다. 높으면 좋은 해로 읽힙니다(V171). */
export function DecadeFigure({ period }: { readonly period: NonNullable<Daeun["period"]> }) {
  const { startYear, endYear } = period;
  const years = decadeYears(period);
  const ordinal = ORDINALS[years.findIndex(({ place }) => place === "now")];
  return (
    <>
      <p className="small quiet">{decadeText(period)}</p>
      <div aria-hidden="true">
        <div className="ten">{years.map(({ year, place }, index) => <i key={year} className={PLACE_LOOKS[place]} style={{ "--k": index } as CSSProperties} />)}</div>
        <p className="ends"><span>{startYear}년</span><span>{endYear}년</span></p>
      </div>
      {ordinal !== undefined && <p className="small quiet">{t("toss-report.decade.place.note", { n: ordinal })}</p>}
    </>
  );
}

export function DecadeHead() {
  return <Head ground={DECADE_GROUND} sheep={<ChapterSheep chapter="decade" />}><h2 className="big">{t("toss-report.decade.section.head")}</h2></Head>;
}

export function DaeunPart({ daeun: { period, paragraphs } }: { readonly daeun: Daeun }) {
  return (
    <Section>
      <DecadeHead />
      <div className="text">
        {period !== undefined && <DecadeFigure period={period} />}
        <Paragraphs texts={paragraphs} />
      </div>
    </Section>
  );
}
