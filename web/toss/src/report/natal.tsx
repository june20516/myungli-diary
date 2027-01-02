import type { CSSProperties } from "react";
import { t } from "../copy/ko.ts";
import { ChapterSheep, Head } from "./band.tsx";
import { DecadeCells } from "./cells.tsx";
import { decadeYears } from "./figures.ts";
import { Paragraphs, Section } from "./text.tsx";
import type { Daeun, Natal, Pillar } from "./types.ts";
import { BRANCHES, ELEMENTS, STEMS, decadeText, plain, type Letter } from "./words.ts";

/** 앱과 같이 왼쪽부터 시간, 날, 달, 해 */
const COLUMNS = ["hour", "day", "month", "year"] as const;

export function Chip({ letter: [hanja, reading, element] }: { readonly letter: Letter }) {
  return <span className={`chip ${element}`}><b lang="ko-Hani" aria-hidden="true">{hanja}</b>{reading}</span>;
}

function Letters({ pillar }: { readonly pillar: Pillar | undefined }) {
  if (pillar === undefined) return <span className="chip none">{t("toss-report.nature.time-unknown.label")}</span>;
  return <><Chip letter={STEMS[pillar.stem]} /><Chip letter={BRANCHES[pillar.branch]} /></>;
}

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
        return <span key={element} className={count === 0 ? `${element} zero` : element} style={{ "--n": count } as CSSProperties}>{name} {count}</span>;
      })}
    </div>
  );
}

/** 네 기둥과 다섯 기운. 평소 아는 띠와 다를 수 있는 사람에게만 그 까닭이 붙습니다(AQ13-S2). */
export function NatalFigure({ natal: { pillars, yearNote } }: { readonly natal: Natal }) {
  return (
    <>
      <div className="pillars">
        {COLUMNS.map((column) => (
          <div key={column}><span className="pillar-name">{t(`toss-report.nature.pillar.label.${column}`)}</span><Letters pillar={pillars[column]} /></div>
        ))}
      </div>
      <FiveElements pillars={pillars} />
      {yearNote !== undefined && <p className="small">{plain(yearNote)}</p>}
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
        <NatalFigure natal={natal} />
        <Paragraphs texts={natal.paragraphs} />
      </div>
    </Section>
  );
}

const ORDINALS = ["첫째", "둘째", "셋째", "넷째", "다섯째", "여섯째", "일곱째", "여덟째", "아홉째", "열째"] as const;

/** 올해만 먹색인 해 칸 열과, 기간과 몇째 해인지 */
export function DecadeFigure({ period }: { readonly period: NonNullable<Daeun["period"]> }) {
  const ordinal = ORDINALS[decadeYears(period).findIndex(({ place }) => place === "now")];
  return (
    <>
      <DecadeCells period={period} />
      <p className="name">{decadeText(period)}</p>
      {ordinal !== undefined && <p className="small quiet">{t("toss-report.decade.place.note", { n: ordinal })}</p>}
    </>
  );
}

export function DecadeHead() {
  return <Head cut="decade" sheep={<ChapterSheep chapter="decade" />}><h2 className="big">{t("toss-report.decade.section.head")}</h2></Head>;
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
