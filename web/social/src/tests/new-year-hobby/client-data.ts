// 브라우저 스크립트에 넘기는 데이터 모양. 빌드가 페이지에 JSON으로 싣고, 스크립트가 읽습니다(문장은 모두 writing 생성물).
import type { Element } from "@myungli/saju";
import type { SajuCopy } from "../types.ts";

export interface ClientResult {
  readonly id: string;
  readonly name: string;
  readonly groupName: string;
  readonly scene: string;
  readonly element: Element;
  /** 그림 주소(빌드가 만든 해시 경로). */
  readonly image: string;
}

export interface HobbyClientData {
  readonly ui: Readonly<Record<string, string>>;
  readonly results: readonly ClientResult[];
  readonly saju: SajuCopy;
  /** 결과 페이지에서만: 이 결과와 다른 결과 id → 같이 해 볼 일 한 줄. */
  readonly pairLines: Readonly<Record<string, string>>;
}

export const TEST_ID = "new-year-hobby";
export const CLIENT_DATA_ID = "hobby-data";
