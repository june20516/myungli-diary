import { useEffect, useState } from 'react';

/** `value`가 `delay`(ms) 동안 바뀌지 않으면 따라갑니다. 휠이나 글자를 바꾸는 동안 요청하지 않게 합니다. */
export function useDebounced<T>(value: T, delay: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => {
      setSettled(value);
    }, delay);
    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);
  return settled;
}
