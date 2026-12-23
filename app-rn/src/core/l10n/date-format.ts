import type { AppLanguage } from './messages';

/** 시간대 없는 날짜. `month`는 1~12입니다. */
export interface DateParts {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

export interface TimeParts {
  readonly hour: number;
  readonly minute: number;
}

/**
 * 언어마다의 날짜 모양. 이름은 Flutter 앱이 쓰던 서식(ICU skeleton) 그대로입니다.
 *
 * OS의 `Intl`은 OS 판에 따라 순서, 공백, 오전과 오후 글자가 달라지므로 앱이 직접 갖습니다(AQ7-R4).
 */
const DATE_PATTERNS = {
  ko: {
    E: 'E',
    MMMd: 'M월 d일',
    MMMMd: 'M월 d일',
    MMMMEEEEd: 'M월 d일 EEEE',
    yMd: 'y. M. d.',
    yMMMd: 'y년 M월 d일',
    yMMMM: 'y년 M월',
    yMMMMd: 'y년 M월 d일',
    yMMMMEEEEd: 'y년 M월 d일 EEEE',
  },
  en: {
    E: 'E',
    MMMd: 'MMM d',
    MMMMd: 'MMMM d',
    MMMMEEEEd: 'EEEE, MMMM d',
    yMd: 'M/d/y',
    yMMMd: 'MMM d, y',
    yMMMM: 'MMMM y',
    yMMMMd: 'MMMM d, y',
    yMMMMEEEEd: 'EEEE, MMMM d, y',
  },
  ja: {
    E: 'E',
    MMMd: 'M月d日',
    MMMMd: 'M月d日',
    MMMMEEEEd: 'M月d日EEEE',
    yMd: 'y/M/d',
    yMMMd: 'y年M月d日',
    yMMMM: 'y年M月',
    yMMMMd: 'y年M月d日',
    yMMMMEEEEd: 'y年M月d日EEEE',
  },
} as const;

export type DateStyle = keyof (typeof DATE_PATTERNS)['ko'];

/** 요일 이름. 일요일부터입니다. */
const WEEKDAYS: Record<AppLanguage, readonly string[]> = {
  ko: ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  ja: ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日'],
};

/** 짧은 요일 이름. 일요일부터입니다. */
export const SHORT_WEEKDAYS: Record<AppLanguage, readonly string[]> = {
  ko: ['일', '월', '화', '수', '목', '금', '토'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  ja: ['日', '月', '火', '水', '木', '金', '土'],
};

const ENGLISH_MONTHS = [
  ...['January', 'February', 'March', 'April', 'May', 'June', 'July'],
  ...['August', 'September', 'October', 'November', 'December'],
];

const MONTHS: Record<AppLanguage, readonly string[]> = {
  ko: ENGLISH_MONTHS.map((_, index) => `${String(index + 1)}월`),
  en: ENGLISH_MONTHS,
  ja: ENGLISH_MONTHS.map((_, index) => `${String(index + 1)}月`),
};

/**
 * 날짜를 화면 글자로 씁니다.
 *
 * 요일을 쓰지 않는 서식은 숫자를 그대로 옮기므로, 양력에 없는 음력 날(2월 30일)도 쓸 수 있습니다.
 */
export function formatDate(language: AppLanguage, style: DateStyle, date: DateParts): string {
  return DATE_PATTERNS[language][style].replace(/EEEE|E|MMMM|MMM|M|d|y/g, (field) => {
    switch (field) {
      case 'EEEE':
        return nameAt(WEEKDAYS[language], weekdayOf(date));
      case 'E':
        return nameAt(SHORT_WEEKDAYS[language], weekdayOf(date));
      case 'MMMM':
        return nameAt(MONTHS[language], date.month - 1);
      case 'MMM':
        return nameAt(MONTHS[language], date.month - 1).slice(0, 3);
      case 'M':
        return String(date.month);
      case 'd':
        return String(date.day);
      default:
        return String(date.year);
    }
  });
}

/** 월과 요일(예: "12월 수요일", "December Wednesday"). 일기 쓰기의 날짜 줄이 씁니다. */
export function formatMonthAndWeekday(language: AppLanguage, date: DateParts): string {
  const month = nameAt(MONTHS[language], date.month - 1);
  return `${month} ${nameAt(WEEKDAYS[language], weekdayOf(date))}`;
}

/** 언어의 시각 모양(예: "오후 2:30", "2:30 PM", "14:30"). */
export function formatTime(language: AppLanguage, { hour, minute }: TimeParts): string {
  const isAfternoon = hour >= 12;
  const clock = `${String(hour % 12 || 12)}:${twoDigits(minute)}`;
  switch (language) {
    case 'ko':
      return `${isAfternoon ? '오후' : '오전'} ${clock}`;
    case 'en':
      // 시각과 AM/PM 사이는 줄이 나뉘지 않는 좁은 공백입니다.
      return `${clock}\u202f${isAfternoon ? 'PM' : 'AM'}`;
    case 'ja':
      return `${String(hour)}:${twoDigits(minute)}`;
  }
}

/** 24시간 시각. 언어를 주면 그 언어의 모양(ja는 시를 한 자리로), 없으면 늘 `HH:mm`입니다. */
export function formatTime24({ hour, minute }: TimeParts, language?: AppLanguage): string {
  return `${language === 'ja' ? String(hour) : twoDigits(hour)}:${twoDigits(minute)}`;
}

const twoDigits = (value: number): string => String(value).padStart(2, '0');

/** 계약의 시각 글자 `HH:MM`. */
export const clockText = ({ hour, minute }: TimeParts): string =>
  `${twoDigits(hour)}:${twoDigits(minute)}`;

/** 요일 번호(일요일 0). 기기 시간대와 섞이지 않게 UTC로만 셉니다. */
const weekdayOf = ({ year, month, day }: DateParts): number =>
  new Date(Date.UTC(year, month - 1, day)).getUTCDay();

function nameAt(names: readonly string[], index: number): string {
  const name = names[index];
  if (name === undefined) throw new RangeError(`이름이 없는 칸입니다: ${String(index)}`);
  return name;
}
