// 결과 페이지가 브라우저 스크립트에 넘기는 데이터 모양. 빌드가 페이지에 JSON으로 싣고, 스크립트가 읽습니다(문장은 모두 writing 생성물).
// 페이지마다 그 결과에 필요한 것만 싣습니다. 생년월일로 다시 판정해 결과가 바뀌면 새 주소로 옮기고, 그 페이지가 자기 데이터를 싣습니다.
import type { StemPinyin } from "@myungli/saju";
import type { SavePropName } from "./save-props.ts";

export const TEST_ID = "new-year-resolution";
export const RESOLUTION_DATA_ID = "resolution-data";

/** 결과 페이지 스크립트가 쓰는 ui 문장 키. */
export const RESULT_UI_KEYS = [
  "barAnswer",
  "barLuck",
  "dayLabel",
  "imageSource",
  "linkCopiedNotice",
  "linkFailed",
  "savedNotice",
  "saveFailed",
  "saveHeader",
  "shareText",
  "styleTitleMine",
] as const;

export interface ClientResult {
  readonly id: string;
  readonly target: string;
  readonly way: string;
  readonly name: string;
  readonly scene: string;
  /** 그림 주소(빌드가 만든 해시 경로). */
  readonly image: string;
}

export interface ClientQuestion {
  readonly text: string;
  readonly options: readonly string[];
}

export interface ResolutionResultData {
  readonly ui: Readonly<Record<string, string>>;
  /** 이 페이지의 결과. */
  readonly page: ClientResult;
  readonly targets: readonly { readonly id: string; readonly name: string }[];
  /** `<이 결과 목표>|<곁 목표>` → 두 목표를 엮은 한 줄(이 결과 목표가 주인 줄만). */
  readonly weave: Readonly<Record<string, string>>;
  /** 이 결과 목표의 원픽 축하 줄만. */
  readonly match: Readonly<Record<string, string>>;
  readonly why: Readonly<Record<"answer" | "luck" | "match", string>>;
  readonly year: Readonly<Record<StemPinyin, { readonly stem: string; readonly ding: string; readonly ji: string; readonly text: string }>>;
  /** 문항 번호 → 문항. 이 결과 방식에 점수를 주는 선택지가 있는 문항만(근거 답). */
  readonly questions: Readonly<Partial<Record<number, ClientQuestion>>>;
  /** 저장 그림 소품 주소(빌드가 만든 해시 경로)와 앱 아이콘. */
  readonly saveProps: Readonly<Record<SavePropName, string>>;
}
