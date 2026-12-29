// 진짜 앱 이름으로 묶을 때 빠뜨리면 안 되는 설정. 문제 목록을 돌려주고, 없으면 빈 배열입니다.
import { LOCAL_APP_NAME } from "../app-name.ts";

const SERVER = /^https:\/\/api(?:-staging)?\.myungli-diary\.app$/;

export interface ReleaseEnv {
  readonly TOSS_APP_NAME?: string | undefined;
  readonly VITE_SERVER_ORIGIN?: string | undefined;
  readonly VITE_PRODUCT_SKU?: string | undefined;
}

export function isRelease({ TOSS_APP_NAME }: ReleaseEnv): boolean {
  return (TOSS_APP_NAME ?? LOCAL_APP_NAME) !== LOCAL_APP_NAME;
}

export function releaseEnvProblems(env: ReleaseEnv): string[] {
  if (!isRelease(env)) return [];
  const problems: string[] = [];
  if (!SERVER.test(env.VITE_SERVER_ORIGIN ?? "")) problems.push(`VITE_SERVER_ORIGIN에 우리 server 주소를 적어야 함(지금 ${env.VITE_SERVER_ORIGIN ?? "없음"})`);
  if ((env.VITE_PRODUCT_SKU ?? "") === "") problems.push("VITE_PRODUCT_SKU에 신년 리포트 상품 id를 적어야 함");
  return problems;
}
