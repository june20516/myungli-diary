import { LOCAL_APP_NAME } from "./app-name.ts";

/** 이 앱이 파는 콘텐츠. 다른 콘텐츠의 티켓은 쓰지 않습니다. */
export const CONTENT_ID = "new-year-2027";

/** 토스판이 부르는 server와 파는 상품. 진짜 앱 이름으로 묶을 때는 둘 다 꼭 적습니다(check/release.ts). */
export const SERVER_ORIGIN: string = (import.meta.env.VITE_SERVER_ORIGIN as string | undefined) ?? "https://api-staging.myungli-diary.app";
/** 토스 콘솔에 등록하는 앱 이름. ait 설정과 같은 값을 빌드 때 넣습니다(vite.config.ts). */
export const APP_NAME: string = (import.meta.env.VITE_TOSS_APP_NAME as string | undefined) ?? LOCAL_APP_NAME;
export const PRODUCT_SKU: string = (import.meta.env.VITE_PRODUCT_SKU as string | undefined) ?? "";
