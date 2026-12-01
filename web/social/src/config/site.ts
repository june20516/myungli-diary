// social 사이트 설정: 환경별 origin, 검색 색인, 앱 유도 주소.

export interface SocialConfig {
  /** 끝 빗금 없는 origin. OG와 canonical 절대 주소에 씁니다. */
  readonly origin: string;
  /** 검색 색인 허용. prod origin에서만 참입니다. */
  readonly indexable: boolean;
  /** "앱에서 더 보기" 주소. 출시 전이라 랜딩으로 보냅니다. */
  readonly appLink: string;
}

export const PROD_ORIGIN = "https://social.myungli-diary.app";
const LOCAL_ORIGIN = "http://localhost:4322";
const LANDING_KO = "https://myungli-diary.app/ko/";

export function createSocialConfig(env: { readonly SOCIAL_ORIGIN?: string | undefined }): SocialConfig {
  const origin = (env.SOCIAL_ORIGIN ?? LOCAL_ORIGIN).replace(/\/+$/, "");
  return { origin, indexable: origin === PROD_ORIGIN, appLink: LANDING_KO };
}

export function robotsTxt(config: SocialConfig): string {
  return `User-agent: *\n${config.indexable ? "Allow" : "Disallow"}: /\n`;
}

export const socialConfig: SocialConfig = createSocialConfig(process.env);
