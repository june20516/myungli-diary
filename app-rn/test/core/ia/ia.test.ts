import { iaScreens } from '@/core/ia/gen/ia-screens';
import { isScreenId, pathOf, screenHasComponent, screenIdOfSlot } from '@/core/ia/ia';

test('화면 id만 알아봅니다', () => {
  expect(isScreenId('today')).toBe(true);
  expect(isScreenId('no-such-screen')).toBe(false);
});

test('경로는 /와 화면 id입니다', () => {
  expect(pathOf('onboard-call')).toBe('/onboard-call');
});

test('슬롯이 속한 화면은 슬롯 id의 첫 마디입니다', () => {
  expect(screenIdOfSlot('today.fortune.body')).toBe('today');
  expect(screenIdOfSlot('saju-chart.yongsin.basis')).toBe('saju-chart');
});

test('용어 풀이가 있는 화면은 넷입니다', () => {
  const ids = iaScreens.map((screen) => screen.id);

  expect(ids.filter((id) => screenHasComponent(id, 'term-token'))).toEqual([
    'today',
    'tag-diary',
    'my-saju',
    'saju-chart',
  ]);
});
