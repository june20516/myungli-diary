// 결제 도중 앱이 꺼졌을 때 이어 가기 위한 입력. 기기 저장소에 한 벌만 둡니다.
import type { Person } from "../birth/types.ts";
import type { TossPort } from "../toss/port.ts";

const KEY = "report-draft";

export interface Draft {
  readonly person: Person;
  /** 리포트 만들기에 쓴 티켓. 만들기의 답을 잃었을 때 같은 티켓으로 다시 부릅니다. */
  readonly ticketId?: string;
}

export async function readDraft({ storage }: TossPort): Promise<Draft | null> {
  try {
    const saved = await storage.get(KEY);
    return saved === null ? null : (JSON.parse(saved) as Draft);
  } catch {
    return null;
  }
}

/** 저장하지 못해도 구매를 막지 않습니다. 이어 갈 때 다시 입력하면 됩니다. */
export async function saveDraft({ storage }: TossPort, draft: Draft): Promise<void> {
  await storage.set(KEY, JSON.stringify(draft)).catch(() => undefined);
}

export async function clearDraft({ storage }: TossPort): Promise<void> {
  await storage.remove(KEY).catch(() => undefined);
}
