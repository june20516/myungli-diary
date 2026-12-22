import { createContext, type ReactNode, use } from 'react';

import { type AppLanguage, type Messages, messagesByLanguage } from './messages';

const LanguageContext = createContext<AppLanguage | null>(null);

/** 아래 화면의 언어를 정합니다. */
export function LanguageProvider({
  language,
  children,
}: {
  language: AppLanguage;
  children: ReactNode;
}) {
  return <LanguageContext value={language}>{children}</LanguageContext>;
}

export function useLanguage(): AppLanguage {
  const language = use(LanguageContext);
  if (language === null) throw new Error('LanguageProvider 아래에서 불러야 합니다');
  return language;
}

/** 지금 언어의 화면 문구. */
export const useMessages = (): Messages => messagesByLanguage[useLanguage()];
