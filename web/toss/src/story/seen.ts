// 첫머리를 본 리포트의 번호. 기기에만 적습니다.
import type { TossPort } from "../toss/port.ts";

const KEY = "story-seen";

async function readSeen({ storage }: TossPort): Promise<readonly string[]> {
  const saved = await storage.get(KEY);
  return saved === null ? [] : (JSON.parse(saved) as readonly string[]);
}

/** 읽지 못하면 본 것으로 칩니다. 열 때마다 첫머리가 본문을 막지 않게 합니다. */
export async function hasSeenStory(toss: TossPort, number: string): Promise<boolean> {
  try {
    return (await readSeen(toss)).includes(number);
  } catch {
    return true;
  }
}

export async function markStorySeen(toss: TossPort, number: string): Promise<void> {
  try {
    const seen = await readSeen(toss);
    if (!seen.includes(number)) await toss.storage.set(KEY, JSON.stringify([...seen, number]));
  } catch {
    // 적지 못하면 다음에 한 번 더 보일 뿐입니다.
  }
}
