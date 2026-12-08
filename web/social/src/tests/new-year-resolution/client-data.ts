// 브라우저 스크립트에 넘기는 데이터 모양. 빌드가 페이지에 JSON으로 싣고, 스크립트가 읽습니다(문장은 모두 writing 생성물).
import type { StemPinyin } from "@myungli/saju";
import type { SavePropName } from "../../scripts/resolution/save-image.ts";

export const TEST_ID = "new-year-resolution";
export const RESOLUTION_DATA_ID = "resolution-data";

export interface ClientResult {
  readonly id: string;
  readonly target: string;
  readonly way: string;
  readonly name: string;
  readonly scene: string;
  readonly first: string;
  readonly mates: readonly [string, string];
  /** 그림 주소(빌드가 만든 해시 경로). */
  readonly image: string;
}

export interface ResolutionClientData {
  readonly ui: Readonly<Record<string, string>>;
  readonly targets: readonly { readonly id: string; readonly name: string }[];
  readonly ways: readonly { readonly id: string; readonly name: string; readonly style: string }[];
  readonly results: readonly ClientResult[];
  /** `<주 목표>|<곁 목표>` → 두 목표를 엮은 한 줄. */
  readonly weave: Readonly<Record<string, string>>;
  readonly match: Readonly<Record<string, string>>;
  readonly why: Readonly<Record<"answer" | "luck" | "match", string>>;
  readonly year: Readonly<Record<StemPinyin, { readonly stem: string; readonly ding: string; readonly ji: string; readonly text: string }>>;
  readonly questions: readonly { readonly text: string; readonly options: readonly string[] }[];
  /** 저장 그림 소품 주소(빌드가 만든 해시 경로)와 앱 아이콘. */
  readonly saveProps: Readonly<Record<SavePropName, string>>;
  /** 결과 페이지에서만 그 결과 id, 아니면 null. */
  readonly pageResultId: string | null;
}
