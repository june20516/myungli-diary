import { en } from './gen/en';
import { ja } from './gen/ja';
import { ko } from './gen/ko';
import type { Messages } from './gen/messages-type';

export type { Messages } from './gen/messages-type';

/** 앱 화면이 지원하는 언어. */
export type AppLanguage = 'ko' | 'en' | 'ja';

export const messagesByLanguage: Readonly<Record<AppLanguage, Messages>> = { ko, en, ja };
