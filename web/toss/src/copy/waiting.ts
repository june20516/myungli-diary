import { COPY_MARK } from "./mark.ts";

/** 아직 원고에 자리가 없는 문구. 하나라도 있으면 표식이 묶음에 남아 진짜 앱 이름으로는 묶이지 않습니다(check/dist.ts). */
export const WAITING = {
  "toss-birth.name-char.error": { text: "이름에는 이모지나 괄호를 넣을 수 없어요.", [COPY_MARK]: "" },
  "toss-making.retry-failed.note": { text: "이번에도 만들지 못했어요. 낸 돈은 그대로 있으니 잠시 뒤에 다시 만들어 주세요.", [COPY_MARK]: "" },
  "toss-save.image.source": { text: "명리일기 2027 신년 리포트", [COPY_MARK]: "" },
} as const;
