import { getCalendars } from 'expo-localization';

/** 기기의 현재 시간대(IANA 이름). 읽지 못하면 null입니다. */
export const deviceTimezone = (): string | null => getCalendars()[0].timeZone;
