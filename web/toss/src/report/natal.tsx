import type { CSSProperties } from "react";
import { t } from "../copy/ko.ts";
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

/** 네 기둥에 든 다섯 기운의 수. 폭이 수입니다. */
function FiveElements({ pillars }: { readonly pillars: Natal["pillars"] }) {
  const elements = COLUMNS.flatMap((column) => {
    const pillar = pillars[column];
    return pillar === undefined ? [] : [STEMS[pillar.stem][2], BRANCHES[pillar.branch][2]];
  });
  return (
    <div className="five">
      {ELEMENTS.map(([element, name]) => {
        const count = elements.filter((each) => each === element).length;
        return count > 0 && <span key={element} className={element} style={{ "--n": count } as CSSProperties}>{name} {count}</span>;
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

export function NatalPart({ natal }: { readonly natal: Natal }) {
  return (
    <Section id="year">
      <div className="text">
        <h2 className="big">{t("toss-report.nature.section.head")}</h2>
        <NatalFigure pillars={natal.pillars} />
        <Paragraphs texts={natal.paragraphs} />
      </div>
    </Section>
  );
}

const THIS_YEAR = 2027;
const ORDINALS = ["첫째", "둘째", "셋째", "넷째", "다섯째", "여섯째", "일곱째", "여덟째", "아홉째", "열째"] as const;

/** 막대 열 개에서 올해만 높습니다. */
export function DecadeFigure({ period }: { readonly period: NonNullable<Daeun["period"]> }) {
  const { startYear, endYear } = period;
  const ordinal = ORDINALS[THIS_YEAR - startYear];
  const lookOf = (year: number) => (year === THIS_YEAR ? "now" : year < THIS_YEAR ? "gone" : undefined);
  return (
    <>
      <p className="small quiet">{decadeText(period)}</p>
      <div aria-hidden="true">
        <div className="ten">{ORDINALS.map((each, index) => <i key={each} className={lookOf(startYear + index)} style={{ "--k": index } as CSSProperties} />)}</div>
        <p className="ends"><span>{startYear}년</span><span>{endYear}년</span></p>
      </div>
      {ordinal !== undefined && <p className="small quiet">{t("toss-report.decade.place.note", { n: ordinal })}</p>}
    </>
  );
}

export function DaeunPart({ daeun: { period, paragraphs } }: { readonly daeun: Daeun }) {
  return (
    <Section>
      <div className="text">
        <h2 className="big">{t("toss-report.decade.section.head")}</h2>
        {period !== undefined && <DecadeFigure period={period} />}
        <Paragraphs texts={paragraphs} />
      </div>
    </Section>
  );
}
