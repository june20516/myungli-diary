import { createPendingDestination } from '@/core/navigation/pending-destination';

test('처음에는 기억한 목적지가 없습니다', () => {
  expect(createPendingDestination().take()).toBeNull();
});

test('take는 기억한 목적지를 한 번만 줍니다', () => {
  const pending = createPendingDestination();
  pending.remember('/calendar');
  expect(pending.take()).toBe('/calendar');
  expect(pending.take()).toBeNull();
});

test('다시 기억하면 마지막 목적지로 바꿉니다', () => {
  const pending = createPendingDestination();
  pending.remember('/calendar');
  pending.remember('/today');
  expect(pending.take()).toBe('/today');
});
