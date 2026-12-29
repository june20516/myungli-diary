import { hashKey } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';

/**
 * 만들기 요청의 `Idempotency-Key`. 끝을 확인하지 못한 내용을 다시 보내면 같은 키라, 응답만 잃었을 때 두 번 만들어지지
 * 않습니다. 내용이 바뀌면 새 키입니다.
 */
export function createIdempotencyKeys() {
  let unconfirmed: { content: string; key: string } | null = null;
  return {
    keyOf(input: unknown): string {
      const content = hashKey([input]);
      if (unconfirmed?.content !== content) unconfirmed = { content, key: randomUUID() };
      return unconfirmed.key;
    },
    /** 만들어졌거나, 다시 보내지 않을 때 부릅니다. */
    forget(): void {
      unconfirmed = null;
    },
  };
}
