/** 대기 중인 확인 하나. */
export interface PendingCheck {
  /** 왜 아직 통과할 수 없는지와 구현할 계획 단계. */
  readonly reason: string;
  /** 지금 나야 하는 실패 메시지의 일부. 다른 이유의 실패를 대기로 오인하지 않게 합니다. */
  readonly failure: string;
}

export type PendingChecks = Readonly<Record<string, PendingCheck>>;

/**
 * 옮겼지만 구현이 아직 없는 확인(계획 3-1-5). 키는 `checkOrPending`에 넘기는 이름입니다.
 * 구현하는 PR이 여기서 지웁니다. 지우지 않으면 그 시험이 실패합니다.
 */
export const PENDING_CHECKS: PendingChecks = {};

/**
 * 확인을 돌립니다. 이름이 대기 목록에 있으면 기대한 실패가 나야 통과하고,
 * 확인이 통과해 버리면 목록에서 지우라고 실패합니다.
 */
export async function checkOrPending(
  name: string,
  check: () => void | Promise<void>,
  pendingChecks: PendingChecks = PENDING_CHECKS,
): Promise<void> {
  const pending = pendingChecks[name];
  if (!pending) {
    await check();
    return;
  }

  const failure = await failureOf(check);
  if (failure === undefined) {
    throw new Error(
      `"${name}"은 대기(${pending.reason})인데 통과합니다. PENDING_CHECKS에서 지우세요.`,
    );
  }
  if (!failure.includes(pending.failure)) {
    throw new Error(
      `"${name}"은 대기(${pending.reason})인데 "${pending.failure}"가 아닌 이유로 실패합니다: ${failure}`,
    );
  }
}

async function failureOf(check: () => void | Promise<void>): Promise<string | undefined> {
  try {
    await check();
    return undefined;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}
