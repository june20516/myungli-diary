import type { InquiryRepository } from '../data/inquiry-repository';

import { createIdempotencyKeys } from '@/core/api/idempotency-keys';
import type { AppDeviceInfo } from '@/core/platform/device-info';

/**
 * 문의를 앱과 기기 정보와 함께 보내는 함수를 만듭니다(D102). 화면을 열 때마다 하나씩 만듭니다.
 *
 * 응답을 받지 못해 같은 문의를 다시 보내도 메일이 두 번 가지 않습니다.
 */
export function createInquirySender(options: {
  inquiries: InquiryRepository;
  readDeviceInfo: () => AppDeviceInfo;
}): (inquiry: { message: string; email: string }) => Promise<void> {
  const { inquiries, readDeviceInfo } = options;
  const idempotency = createIdempotencyKeys();
  return async ({ message, email }) => {
    const written = { message, replyEmail: email.trim() };
    await inquiries.send({ ...written, ...readDeviceInfo() }, idempotency.keyOf(written));
    idempotency.forget();
  };
}

/** 문의를 보냈다는 알림. 문의 화면이 남기고, 돌아간 설정 화면이 한 번 가져갑니다(V55). */
export function createSentNotice() {
  let isLeft = false;
  return {
    leave(): void {
      isLeft = true;
    },
    take(): boolean {
      const wasLeft = isLeft;
      isLeft = false;
      return wasLeft;
    },
  };
}
