// 화면 문구. 원고는 writing이 만들고(D66), 여기서는 그 파일을 그대로 읽습니다.
import manuscript from "@writing/generated/toss/ko.json";
import { createText, type KeyOf } from "./text.ts";
import { WAITING } from "./waiting.ts";

const COPY = { ...manuscript, ...WAITING };

export type CopyKey = KeyOf<typeof COPY>;
export const t = createText(COPY);
