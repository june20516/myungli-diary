// 만드는 중인 리포트의 상태를 다시 묻습니다. 2초부터 늘려 최대 10초 간격이고, 화면이 가려지면 멈춥니다.
import { useCallback, useEffect, useState } from "react";
import { ApiError } from "../api/error.ts";
import type { ContentApi, ReportSummary } from "../api/port.ts";
import type { LuckLevel } from "../report/types.ts";

const FIRST_MS = 2_000;
const GROWTH = 1.5;
const LONGEST_MS = 10_000;
const SLOW_MS = 30_000;

export interface ReportProgress {
  readonly summary: ReportSummary | null;
  /** 완성된 리포트의 날마다 등급 */
  readonly levels: readonly LuckLevel[] | null;
  /** 지웠거나 볼 수 없는 리포트 */
  readonly gone: boolean;
  readonly offline: boolean;
  /** 오래 걸리거나 server가 오류로 답함 */
  readonly slow: boolean;
  /** 다시 만들기를 보내는 중 */
  readonly retrying: boolean;
  /** 다시 만들었는데 또 만들지 못했거나, server가 다시 만들기를 받지 않음 */
  readonly retryFailed: boolean;
  readonly retry: () => Promise<void>;
}

function visible(): Promise<void> {
  if (!document.hidden) return Promise.resolve();
  return new Promise((resolve) => { document.addEventListener("visibilitychange", () => { resolve(); }, { once: true }); });
}

export function useReportProgress(api: ContentApi, number: string): ReportProgress {
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [levels, setLevels] = useState<readonly LuckLevel[] | null>(null);
  const [gone, setGone] = useState(false);
  const [offline, setOffline] = useState(false);
  const [slow, setSlow] = useState(false);
  const [round, setRound] = useState(0);
  const [retrying, setRetrying] = useState(false);
  const [retried, setRetried] = useState(false);

  const showTrouble = useCallback((error: unknown) => {
    const answered = error instanceof ApiError;
    setOffline(!answered);
    if (answered) setSlow(true);
  }, []);

  useEffect(() => {
    const stop = new AbortController();
    const stopped = () => stop.signal.aborted;
    const slowTimer = setTimeout(() => { setSlow(true); }, SLOW_MS);
    const watch = async () => {
      for (let wait = FIRST_MS; !stopped(); wait = Math.min(wait * GROWTH, LONGEST_MS)) {
        try {
          const report = await api.report(number);
          if (stopped()) return;
          setOffline(false);
          if (report === null) {
            setGone(true);
            return;
          }
          setSummary(report.summary);
          setLevels(report.body?.calendar.days.map((day) => day.luckLevel) ?? null);
          if (report.summary.status !== "making") return;
        } catch (error) {
          if (stopped()) return;
          showTrouble(error);
        }
        await new Promise((resolve) => { setTimeout(resolve, wait); });
        await visible();
      }
    };
    void watch();
    return () => { stop.abort(); clearTimeout(slowTimer); };
  }, [api, number, round, showTrouble]);

  const retry = useCallback(async () => {
    setRetrying(true);
    setRetried(false);
    try {
      setSummary(await api.retryReport(number));
      setRetried(true);
      setSlow(false);
      setRound((before) => before + 1);
    } catch (error) {
      if (!(error instanceof ApiError)) setOffline(true);
      else if (error.status === 404) setGone(true);
      else {
        setOffline(false);
        setRetried(true);
      }
    } finally {
      setRetrying(false);
    }
  }, [api, number]);

  return { summary, levels, gone, offline, slow, retrying, retryFailed: retried && summary?.status === "failed", retry };
}
