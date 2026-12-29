import { legalDocumentUrl } from '@/features/me/application/legal-links';

test.each([
  ['https://a.kr/terms', 'https://a.kr/terms?lang=ko'],
  ['https://a.kr/terms/', 'https://a.kr/terms/?lang=ko'],
  ['https://a.kr/terms?v=1&v=2', 'https://a.kr/terms?v=1&v=2&lang=ko'],
  ['https://a.kr/terms?lang=en&lang=ja', 'https://a.kr/terms?lang=ko'],
])('화면 언어를 붙이고 다른 query는 둡니다(D80): %s', (address, url) => {
  expect(legalDocumentUrl(address, 'ko')).toBe(url);
});
