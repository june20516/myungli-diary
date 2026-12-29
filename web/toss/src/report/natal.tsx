import { t } from "../copy/ko.ts";
import { Paragraphs, Part } from "./text.tsx";
import type { Natal, Pillar } from "./types.ts";
import { BRANCHES, STEMS, type Letter } from "./words.ts";

/** 앱과 같이 왼쪽부터 시간, 날, 달, 해 */
const COLUMNS = ["hour", "day", "month", "year"] as const;

function Chip({ letter: [hanja, reading, element] }: { readonly letter: Letter }) {
  return <span className={`chip ${element}`}><b lang="ko-Hani" aria-hidden="true">{hanja}</b>{reading}</span>;
}

function Letters({ pillar }: { readonly pillar: Pillar | undefined }) {
  if (pillar === undefined) return <span className="chip none">{t("toss-report.nature.time-unknown.label")}</span>;
  return <><Chip letter={STEMS[pillar.stem]} /><Chip letter={BRANCHES[pillar.branch]} /></>;
}

export function Pillars({ pillars }: { readonly pillars: Natal["pillars"] }) {
  return (
    <div className="pillars">
      {COLUMNS.map((column) => (
        <div key={column}><span className="pillar-name">{t(`toss-report.nature.pillar.label.${column}`)}</span><Letters pillar={pillars[column]} /></div>
      ))}
    </div>
  );
}

export function NatalPart({ natal }: { readonly natal: Natal }) {
  return (
    <Part id="year" title={t("toss-report.nature.section.head")}>
      <Pillars pillars={natal.pillars} />
      <Paragraphs texts={natal.paragraphs} />
    </Part>
  );
}
