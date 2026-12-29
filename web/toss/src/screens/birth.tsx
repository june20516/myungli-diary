import { useRef, useState, type RefObject } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
import { koreanToday } from "../birth/age.ts";
import { digits, enteredDate, enteredTime, toForm, type BirthEntry } from "../birth/entry.ts";
import { validateBirth } from "../birth/validate.ts";
import { dateText, timeText } from "../copy/format.ts";
import { t, type CopyKey } from "../copy/ko.ts";
import { sameBirthReports } from "../purchase/same-birth.ts";
import { useApp } from "../state/app-state.tsx";
import { FIELDS, problemErrors, rejectionErrors, type FieldErrors } from "./birth-errors.ts";

/** 구매 전 확인에서 server가 받지 않아 돌아올 때 넘기는 값. */
export interface BirthLocationState {
  readonly rejected?: string;
}

function ErrorNote({ id, text }: { readonly id: string; readonly text: CopyKey | undefined }) {
  return text === undefined ? null : <p className="error" id={id}>{t(text)}</p>;
}

function Choice<T extends string>({ name, options, value, onChange }: {
  readonly name: string;
  readonly options: readonly (readonly [T, CopyKey])[];
  readonly value: T | null;
  readonly onChange: (value: T) => void;
}) {
  return (
    <div className="pick">
      {options.map(([option, label]) => (
        <label key={option}><input type="radio" name={name} checked={value === option} onChange={() => { onChange(option); }} /><span>{t(label)}</span></label>
      ))}
    </div>
  );
}

function Check({ label, checked, onChange }: { readonly label: CopyKey; readonly checked: boolean; readonly onChange: (checked: boolean) => void }) {
  return <label className="check"><input type="checkbox" checked={checked} onChange={(event) => { onChange(event.target.checked); }} /><i />{t(label)}</label>;
}

interface FieldProps {
  readonly entry: BirthEntry;
  readonly change: (change: Partial<BirthEntry>) => void;
  readonly errors: FieldErrors;
}

function NameField({ entry, change, errors }: FieldProps) {
  return (
    <div className="field" data-field="name">
      <label className="label" htmlFor="name">{t("toss-birth.name.label")}</label>
      <input className="input" id="name" autoComplete="off" placeholder={t("toss-birth.name.hint")} value={entry.name}
        onChange={(event) => { change({ name: event.target.value }); }} aria-invalid={errors.name !== undefined} aria-describedby="name-error name-help" />
      <ErrorNote id="name-error" text={errors.name} />
      <p className="note under" id="name-help">{t("toss-birth.name.help")}</p>
    </div>
  );
}

function DateField({ entry, change, errors }: FieldProps) {
  const date = enteredDate(entry.date);
  const lunar = entry.calendar === "lunar";
  return (
    <fieldset className="field" data-field="date">
      <legend className="label">{t("toss-birth.date.label")}</legend>
      <Choice name="calendar" value={entry.calendar} onChange={(calendar) => { change({ calendar }); }}
        options={[["solar", "toss-birth.calendar.solar.label"], ["lunar", "toss-birth.calendar.lunar.label"]]} />
      <input className="input under" inputMode="numeric" autoComplete="off" aria-label={t("toss-birth.date.label")} placeholder={t("toss-birth.date.hint")}
        value={entry.date} onChange={(event) => { change({ date: digits(event.target.value, 8) }); }} aria-invalid={errors.date !== undefined} aria-describedby="date-error date-echo" />
      {lunar && <Check label="toss-birth.leap.label" checked={entry.isLeapMonth} onChange={(isLeapMonth) => { change({ isLeapMonth }); }} />}
      {date !== null && errors.date === undefined && <p className="echo" id="date-echo">{dateText({ calendar: entry.calendar, date, isLeapMonth: entry.isLeapMonth })}</p>}
      <ErrorNote id="date-error" text={errors.date} />
    </fieldset>
  );
}

function TimeField({ entry, change, errors }: FieldProps) {
  const time = enteredTime(entry.time);
  return (
    <div className="field" data-field="time">
      <label className="label" htmlFor="time">{t("toss-birth.time.label")}</label>
      <input className="input" id="time" inputMode="numeric" autoComplete="off" placeholder={t("toss-birth.time.hint")} disabled={entry.timeUnknown}
        value={entry.timeUnknown ? "" : entry.time} onChange={(event) => { change({ time: digits(event.target.value, 4) }); }}
        aria-invalid={errors.time !== undefined} aria-describedby="time-error time-echo" />
      {time !== null && !entry.timeUnknown && errors.time === undefined && <p className="echo" id="time-echo">{t("toss-birth.time.echo", { time: timeText(time) })}</p>}
      <ErrorNote id="time-error" text={errors.time} />
      <Check label="toss-birth.time.unknown.label" checked={entry.timeUnknown} onChange={(timeUnknown) => { change({ timeUnknown }); }} />
      {entry.timeUnknown && <p className="note">{t("toss-birth.time.unknown.note")}</p>}
    </div>
  );
}

function GenderField({ entry, change, errors }: FieldProps) {
  return (
    <fieldset className="field" data-field="gender" aria-describedby="gender-error">
      <legend className="label">{t("toss-birth.gender.label")}</legend>
      <Choice name="gender" value={entry.gender} onChange={(gender) => { change({ gender }); }}
        options={[["female", "toss-birth.gender.female.label"], ["male", "toss-birth.gender.male.label"]]} />
      <ErrorNote id="gender-error" text={errors.gender} />
      <p className="note under">{t("toss-birth.gender.help")}</p>
    </fieldset>
  );
}

function PlaceField({ entry, change }: Omit<FieldProps, "errors">) {
  const navigate = useNavigate();
  const choose = () => { void navigate("/birth/city"); };
  if (entry.city === null) {
    return (
      <div className="field">
        <p className="note">{t("toss-birth.place.help")}</p>
        <button type="button" className="text-btn" onClick={choose}>{t("toss-birth.place.abroad.cta")}</button>
      </div>
    );
  }
  return (
    <div className="field">
      <p className="label">{t("toss-birth.place.label")}</p>
      <p className="subtitle">{entry.city.label}</p>
      <div className="legal">
        <button type="button" className="text-btn" onClick={choose}>{t("toss-birth.place.change.cta")}</button>
        <button type="button" className="text-btn" onClick={() => { change({ city: null }); }}>{t("toss-birth.place.korea.cta")}</button>
      </div>
    </div>
  );
}

function focusFirstError(form: RefObject<HTMLFormElement | null>, errors: FieldErrors): void {
  const first = FIELDS.find((field) => errors[field] !== undefined);
  // 날짜 묶음의 첫 input은 양력 고르기라, 글자를 넣는 칸을 먼저 찾습니다.
  const field = form.current?.querySelector(`[data-field="${first ?? ""}"]`);
  (field?.querySelector<HTMLElement>(".input") ?? field?.querySelector<HTMLElement>("input"))?.focus();
}

export function BirthScreen() {
  const { deps, purchases, entry, setEntry, setPerson } = useApp();
  const navigate = useNavigate();
  const rejected = (useLocation().state as BirthLocationState | null)?.rejected;
  const [errors, setErrors] = useState<FieldErrors>(() => (rejected === undefined ? {} : (rejectionErrors(rejected, entry.calendar) ?? {})));
  const [checking, setChecking] = useState(false);
  const [checkFailed, setCheckFailed] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const hasTicket = purchases.status === "ready" && purchases.value.hasTicket;

  const change = (changed: Partial<BirthEntry>) => {
    setEntry({ ...entry, ...changed });
    setErrors({});
  };
  const showErrors = (found: FieldErrors) => {
    setErrors(found);
    focusFirstError(form, found);
  };

  const next = async () => {
    if (checking) return;
    setCheckFailed(false);
    const result = validateBirth(toForm(entry), koreanToday(new Date()));
    if (!result.ok) {
      showErrors(problemErrors(result.problems));
      return;
    }
    setChecking(true);
    try {
      const [checked, reports] = await Promise.all([deps.api.check(result.person), deps.api.reports()]);
      if (checked.kind === "rejected") {
        const found = rejectionErrors(checked.code, entry.calendar);
        if (found === null) setCheckFailed(true);
        else showErrors(found);
        return;
      }
      setPerson(entry.city === null ? result.person : { ...result.person, placeLabel: entry.city.label });
      const [same] = sameBirthReports(reports, { ...checked, birth: result.person.birth });
      // 이미 낸 돈으로 만드는 중이면 "새로 사기"를 묻지 않습니다.
      void navigate(same === undefined || hasTicket ? "/confirm" : `/same/${same.number}`);
    } catch {
      setCheckFailed(true);
    } finally {
      setChecking(false);
    }
  };

  const fields = { entry, change, errors };
  return (
    <>
      <main>
        <form className="form" id="birth" ref={form} noValidate onSubmit={(event) => { event.preventDefault(); void next(); }}>
          <h1 className="display">{t("toss-birth.title.head")}</h1>
          {hasTicket && <p className="under">{t("toss-birth.resume.note")}</p>}
          <NameField {...fields} />
          <DateField {...fields} />
          <TimeField {...fields} />
          <GenderField {...fields} />
          <PlaceField entry={entry} change={change} />
          <p className="note field">{t("toss-birth.privacy.note")}</p>
          <p className="note under">{t("toss-birth.others.note")}</p>
        </form>
      </main>
      <div className="dock">
        {checkFailed && <p className="error above" role="status">{t("toss-birth.check-failed.error")}</p>}
        <button type="submit" form="birth" className={checking ? "btn fill breathe" : "btn fill"} aria-busy={checking}>{t("toss-birth.next.cta")}</button>
      </div>
      <Outlet />
    </>
  );
}
