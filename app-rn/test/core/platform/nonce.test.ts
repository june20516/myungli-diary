import { hashNonce, randomNonce } from '@/core/platform/nonce';

test('nonce는 부를 때마다 다른 base64url 글자 32자입니다', () => {
  const nonces = Array.from({ length: 50 }, randomNonce);
  expect(new Set(nonces).size).toBe(50);
  for (const nonce of nonces) expect(nonce).toMatch(/^[A-Za-z0-9_-]{32}$/);
});

test('제공자에게는 SHA-256을 소문자 16진수로 보냅니다', async () => {
  await expect(hashNonce('abc')).resolves.toBe(
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
});
