// 토스판 화면 문구를 자리 이름으로 찾습니다. 원고가 바뀌어도 시험을 고치지 않습니다.
import { readFileSync } from "node:fs";
import { createText } from "../toss/src/copy/text.ts";

const manuscript = JSON.parse(readFileSync(new URL("../../docs/identity/writing/generated/toss/ko.json", import.meta.url), "utf8")) as Record<string, Record<string, string>>;

export const copy = createText(manuscript);
