import { useState } from 'react';

/** 마지막으로 있던 값. 사라지는 동안에도 보이던 글을 남길 때 씁니다. */
export function useLastDefined<T>(value: T | undefined): T | undefined {
  const [last, setLast] = useState(value);
  if (value !== undefined && value !== last) setLast(value);
  return value ?? last;
}
