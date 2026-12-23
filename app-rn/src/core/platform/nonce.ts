import { CryptoDigestAlgorithm, digestStringAsync, getRandomBytes } from 'expo-crypto';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const LENGTH = 32;

/** 로그인 nonce의 원문과 Apple 웹 로그인의 `state`로 쓰는 무작위 값. base64url 글자 32자(192비트)입니다. */
export const randomNonce = (): string =>
  Array.from(getRandomBytes(LENGTH), (byte) => ALPHABET.charAt(byte % ALPHABET.length)).join('');

/** 제공자에게 보낼 nonce. 원문의 SHA-256을 소문자 16진수로 적은 것입니다(S15). 원문은 server에만 보냅니다. */
export const hashNonce = (raw: string): Promise<string> =>
  digestStringAsync(CryptoDigestAlgorithm.SHA256, raw);
