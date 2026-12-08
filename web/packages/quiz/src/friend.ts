/** 친구 링크의 쿼리 키. 값은 보낸 사람의 결과 id입니다. */
export const FRIEND_PARAM = "with";

/** 주소 쿼리에서 친구 결과 id를 읽습니다. 모르는 값이나 빈 값은 null, 같은 키가 여럿이면 첫 값. */
export function parseFriend(search: string, knownIds: ReadonlySet<string>): string | null {
  const [first] = new URLSearchParams(search).getAll(FRIEND_PARAM);
  return first !== undefined && knownIds.has(first) ? first : null;
}
