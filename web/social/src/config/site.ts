// social 사이트 설정: 환경별 origin, 검색 색인, 앱 유도 주소.

export interface SocialConfig {
  /** 끝 빗금 없는 origin. OG와 canonical 절대 주소에 씁니다. */
  readonly origin: string;
  /** 검색 색인 허용. prod origin에서만 참입니다. */
  readonly indexable: boolean;
  /** "앱에서 더 보기" 주소. 랜딩의 앱 받기 한 주소 /get에 테스트 id를 캠페인 값(c)으로 붙입니다(D150). */
  appLink(testId: string): string;
}

export const PROD_ORIGIN = "https://social.myungli-diary.app";
const LOCAL_ORIGIN = "http://localhost:4322";
/** 앱 받기 한 주소(랜딩 /get, D150). 기기별 스토어로 보내고 캠페인 값을 스토어 측정 꼬리표로 옮깁니다. */
export const APP_GET_URL = "https://myungli-diary.app/get";
/** /get이 받는 캠페인 값 규칙(소문자, 숫자, 하이픈 30자 이하). 어긋나면 /get이 버리므로 빌드에서 막습니다. */
const CAMPAIGN_PATTERN = /^[a-z0-9-]{1,30}$/;

export function appLink(testId: string): string {
  if (!CAMPAIGN_PATTERN.test(testId)) throw new Error(`테스트 id가 /get 캠페인 값 규칙([a-z0-9-] 30자 이하)에 맞지 않음: ${testId}`);
  return `${APP_GET_URL}?c=${testId}`;
}

export function createSocialConfig(env: { readonly SOCIAL_ORIGIN?: string | undefined }): SocialConfig {
  const origin = (env.SOCIAL_ORIGIN ?? LOCAL_ORIGIN).replace(/\/+$/, "");
  return { origin, indexable: origin === PROD_ORIGIN, appLink };
}

export function robotsTxt(config: SocialConfig): string {
  return `User-agent: *\n${config.indexable ? "Allow" : "Disallow"}: /\n`;
}

export const socialConfig: SocialConfig = createSocialConfig(process.env);
