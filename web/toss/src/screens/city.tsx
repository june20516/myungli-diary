import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import type { City } from "../api/port.ts";
import { t } from "../copy/ko.ts";
import { Modal } from "../parts/basics.tsx";
import type { Loaded } from "../state/app-state.tsx";
import { useApp } from "../state/app-state.tsx";

const TYPING_MS = 250;

const region = ({ countryName, regionName }: City) => (regionName === undefined ? countryName : `${countryName} ${regionName}`);

export function CitySheet() {
  const { deps: { api }, entry, setEntry } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [found, setFound] = useState<Loaded<readonly City[]> | null>(null);
  const word = query.trim();

  useEffect(() => {
    if (word === "") return;
    const request = new AbortController();
    const timer = setTimeout(() => {
      api.cities(word, request.signal).then(
        (value) => { if (!request.signal.aborted) setFound({ status: "ready", value }); },
        () => { if (!request.signal.aborted) setFound({ status: "failed" }); },
      );
    }, TYPING_MS);
    return () => { clearTimeout(timer); request.abort(); };
  }, [api, word, attempt]);

  const close = () => { void navigate(-1); };
  const choose = (city: City) => {
    setEntry({ ...entry, city: { id: city.id, timezone: city.timezone, label: `${city.countryName} ${city.name}` } });
    close();
  };
  const shown = word === "" ? null : found;

  return (
    <Modal sheet label={t("toss-city.title.head")} onClose={close}>
      <div className="sheet-top">
        <h2 className="title">{t("toss-city.title.head")}</h2>
        <button type="button" className="text-btn" onClick={close}>{t("toss-city.close.label")}</button>
      </div>
      <input className="input" autoFocus autoComplete="off" aria-label={t("toss-city.search.hint")} placeholder={t("toss-city.search.hint")}
        value={query} onChange={(event) => { setQuery(event.target.value); }} />
      {shown?.status === "failed" && (
        <>
          <p className="under" role="status">{t("toss-city.error.body")}</p>
          <button type="button" className="btn soft under" onClick={() => { setAttempt(attempt + 1); }}>{t("toss-city.retry.cta")}</button>
        </>
      )}
      {shown?.status === "ready" && shown.value.length === 0 && <p className="under" role="status">{t("toss-city.empty.body")}</p>}
      {shown?.status === "ready" && (
        <ul className="cities">
          {shown.value.map((city) => (
            <li key={city.id}><button type="button" onClick={() => { choose(city); }}><span className="subtitle">{city.name}</span><span className="note">{region(city)}</span></button></li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
