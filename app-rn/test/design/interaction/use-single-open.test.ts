import { renderHook } from '@testing-library/react-native';

import { useSingleOpen } from '@/design/interaction/use-single-open';

test('여는 동작이 끝날 때까지 다음 동작을 버리고, 끝나면 다시 받습니다', async () => {
  const { result } = await renderHook(() => useSingleOpen());
  const first = Promise.withResolvers<undefined>();
  const action = jest.fn(() => first.promise as Promise<void>);

  result.current(action);
  result.current(action);
  expect(action).toHaveBeenCalledTimes(1);

  first.resolve(undefined);
  await first.promise;
  await Promise.resolve();
  result.current(action);
  expect(action).toHaveBeenCalledTimes(2);
});
