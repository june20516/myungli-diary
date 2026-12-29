import type { SecureStore } from './secure-store';

/** 메모리 보안 저장소. 시험과 fake 모드가 씁니다. */
export function createMemorySecureStore(): SecureStore {
  const values = new Map<string, string>();
  return {
    read: (key) => Promise.resolve(values.get(key) ?? null),
    write: (key, value) => {
      values.set(key, value);
      return Promise.resolve();
    },
    delete: (key) => {
      values.delete(key);
      return Promise.resolve();
    },
  };
}
