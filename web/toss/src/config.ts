/** 이 앱이 파는 콘텐츠. 다른 콘텐츠의 티켓은 쓰지 않습니다. */
export const CONTENT_ID = "new-year-2027";

/** 토스판이 부르는 server. 올릴 묶음을 만들 때 VITE_SERVER_ORIGIN으로 고르고, 없으면 staging입니다. */
export const SERVER_ORIGIN: string = (import.meta.env.VITE_SERVER_ORIGIN as string | undefined) ?? "https://api-staging.myungli-diary.app";
