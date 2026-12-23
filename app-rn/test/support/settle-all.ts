/** 대역의 요청, 저장소, query 알림이 이어지는 단계보다 넉넉한 횟수. */
const TURNS = 30;

/**
 * 대역으로 답하는 비동기 일이 끝날 때까지 기다립니다. 시간이 아니라 이벤트 루프를 정한 횟수만큼 돌아, 컴퓨터가 바빠도
 * 같은 단계까지 갑니다. 일부러 붙잡아 둔 요청은 기다리지 않습니다.
 */
export async function settleAll(): Promise<void> {
  for (let turn = 0; turn < TURNS; turn += 1) {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}
