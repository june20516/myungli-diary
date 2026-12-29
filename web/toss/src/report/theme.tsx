// 올해의 제목과, 올해의 두 글자(정미)가 내 사주와 만나는 이야기.
import { Fragment } from "react";
import { t } from "../copy/ko.ts";
import { Band, THEME_GROUND } from "./band.tsx";
import { Chip } from "./natal.tsx";
import { Read, Section } from "./text.tsx";
import type { Meeting, Natal, Theme } from "./types.ts";
import { BRANCHES, STEMS, plain, type Letter } from "./words.ts";

const YEAR_STEM = STEMS.jeong;
const YEAR_BRANCH = BRANCHES.mi;

export function ThemeBand({ theme }: { readonly theme: Theme }) {
  return (
    <Band ground={THEME_GROUND}>
      <p className="name">{t("toss-report.year.section.head")}</p>
      <h2 className="big">{plain(theme.title)}</h2>
      <div className="letters" lang="ko-Hani" aria-hidden="true"><b>{YEAR_STEM[0]}</b><b>{YEAR_BRANCH[0]}</b></div>
    </Band>
  );
}

/** 앞의 두 단락은 올해 하늘의 글자와 땅의 글자 이야기입니다. */
const LETTER_LABELS = ["stem", "branch"] as const;

export function LetterLabel({ index }: { readonly index: number }) {
  const letter = LETTER_LABELS[index];
  return letter !== undefined && <p className="small quiet">{t(`toss-report.year.letter.label.${letter}`)}</p>;
}

const PLACES = ["year", "month", "day", "hour"] as const;

/** 만나는 두 글자. 모르는 자리면 null입니다. */
function lettersOf({ natalPosition }: Meeting, pillars: Natal["pillars"]): { readonly year: Letter; readonly mine: Letter; readonly place: (typeof PLACES)[number] } | null {
  const [name, part] = natalPosition.split("_");
  const place = PLACES.find((each) => each === name);
  const pillar = place === undefined ? undefined : pillars[place];
  if (place === undefined || pillar === undefined) return null;
  return part === "stem" ? { place, year: YEAR_STEM, mine: STEMS[pillar.stem] } : { place, year: YEAR_BRANCH, mine: BRANCHES[pillar.branch] };
}

/** 합은 이어진 선, 나머지(충, 형)는 끊긴 선입니다. */
export function MeetingFigure({ meeting, pillars }: { readonly meeting: Meeting; readonly pillars: Natal["pillars"] }) {
  const letters = lettersOf(meeting, pillars);
  if (letters === null) return null;
  const joined = meeting.kind.endsWith("hap");
  return (
    <div className="pair">
      <Chip letter={letters.year} />
      <svg viewBox="0 0 72 40" aria-hidden="true" stroke="currentColor" strokeWidth="4">
        {joined ? <line x1="0" y1="20" x2="72" y2="20" /> : (
          <><line x1="0" y1="20" x2="26" y2="20" /><line x1="46" y1="20" x2="72" y2="20" /><line x1="30" y1="4" x2="42" y2="36" /></>
        )}
      </svg>
      <Chip letter={letters.mine} />
      <p className="name">{t(`toss-report.year.meet.label.${letters.place}`)}</p>
    </div>
  );
}

export function ThemePart({ theme, pillars }: { readonly theme: Theme; readonly pillars: Natal["pillars"] }) {
  return (
    <Section>
      <ThemeBand theme={theme} />
      <div className="text">
        {theme.paragraphs.map((text, index) => <div key={index}><LetterLabel index={index} /><Read text={text} /></div>)}
        {theme.meetings.map((meeting, index) => (
          <Fragment key={index}><MeetingFigure meeting={meeting} pillars={pillars} /><div><Read text={meeting.text} /></div></Fragment>
        ))}
      </div>
    </Section>
  );
}
