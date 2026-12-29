// 화면 문구. 원고는 writing이 만들고(D66), 여기서는 그 파일을 그대로 읽습니다.
import manuscript from "@writing/generated/toss/ko.json";
import { COPY_MARK } from "./mark.ts";
import { createText, type KeyOf } from "./text.ts";

/** 아직 원고에 자리가 없는 문구. 하나라도 있으면 표식이 묶음에 남아 진짜 앱 이름으로는 묶이지 않습니다(check/dist.ts). */
const WAITING = {
  "toss-birth.name-char.error": { text: "이름에는 이모지나 괄호를 넣을 수 없어요.", [COPY_MARK]: "" },
} as const;

const COPY = { ...manuscript, ...WAITING };

export type CopyKey = KeyOf<typeof COPY>;
export const t = createText(COPY);
