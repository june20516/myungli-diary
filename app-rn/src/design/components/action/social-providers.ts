import type { AppLanguage, Messages } from '@/core/l10n/messages';

/** 소셜 로그인 제공자. 순서는 버튼의 기본 순서(`parts.stack.order.base`)입니다. */
export const socialProviders = ['kakao', 'line', 'google', 'apple'] as const;

export type SocialProvider = (typeof socialProviders)[number];

const topProvider: Readonly<Record<AppLanguage, SocialProvider>> = {
  ko: 'kakao',
  ja: 'line',
  en: 'google',
};

/** 버튼을 쌓는 순서. 언어마다 맨 위만 다릅니다(`parts.stack.order`). */
export function providerOrder(language: AppLanguage): readonly SocialProvider[] {
  const top = topProvider[language];
  return [top, ...socialProviders.filter((provider) => provider !== top)];
}

/** 제공자의 공식 버튼 문구. 예: "카카오 로그인" */
export const providerLoginLabel = (messages: Messages, provider: SocialProvider): string =>
  ({
    kakao: messages.loginKakaoLabel,
    line: messages.loginLineLabel,
    google: messages.loginGoogleLabel,
    apple: messages.loginAppleLabel,
  })[provider];

/** 제공자 이름. 예: "카카오" */
export const providerName = (messages: Messages, provider: SocialProvider): string =>
  ({
    kakao: messages.loginProviderKakao,
    line: messages.loginProviderLine,
    google: messages.loginProviderGoogle,
    apple: messages.loginProviderApple,
  })[provider];
