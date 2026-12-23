import {
  type CrashReporter,
  MissingDictionaryEntry,
  reportError,
} from '@/core/platform/crash-reporter';

export type ReportDictionaryGaps = (termIds: Iterable<string>) => void;

/** 사전에 없는 용어 id를 보고하는 함수를 만듭니다. 화면이 달라도 같은 id는 한 번만 보고합니다(A112). */
export function createDictionaryGapReporter(reporter: CrashReporter): ReportDictionaryGaps {
  const reported = new Set<string>();
  return (termIds) => {
    for (const termId of termIds) {
      if (reported.has(termId)) continue;
      reported.add(termId);
      reportError(reporter, new MissingDictionaryEntry(termId));
    }
  };
}
