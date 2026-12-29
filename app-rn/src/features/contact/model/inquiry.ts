/** 계약 `InquiryInput`의 글자 수 상한. */
export const inquiryLimits = { message: 2000, email: 254 } as const;

/** 앱 밖에서 직접 메일을 보낼 주소(D102 ④). */
export const SUPPORT_EMAIL = 'support@myungli-diary.app';

/** 보낼 수 있는 메일 주소의 꼴인지(앞뒤 공백은 뺌). 정확한 검사는 server가 합니다. */
export function isInquiryEmail(value: string): boolean {
  const email = value.trim();
  return email.length <= inquiryLimits.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export const isBlank = (value: string): boolean => value.trim() === '';
