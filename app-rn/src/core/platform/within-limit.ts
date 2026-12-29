/** `work`가 `limit`(ms) 안에 끝나지 않으면 `error`를 던집니다. 늦게 온 결과는 버립니다. */
export async function withinLimit<T>(work: Promise<T>, limit: number, error: Error): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeUp = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(error);
    }, limit);
  });
  try {
    return await Promise.race([work, timeUp]);
  } finally {
    clearTimeout(timer);
  }
}
