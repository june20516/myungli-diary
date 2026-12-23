import type { ApiClient } from '@/core/api/client';
import type { components } from '@/core/api/gen/schema';

export type InquiryRepository = ReturnType<typeof createInquiryRepository>;

/** 문의(D102). server는 저장하지 않고 운영 메일함으로 보냅니다. */
export const createInquiryRepository = (api: ApiClient) => ({
  /** 같은 문의를 다시 보낼 때는 같은 `idempotencyKey`를 써서 메일이 두 번 가지 않게 합니다. */
  async send(input: components['schemas']['InquiryInput'], idempotencyKey: string): Promise<void> {
    await api.POST('/v1/support/inquiries', {
      params: { header: { 'Idempotency-Key': idempotencyKey } },
      body: input,
    });
  },
});
