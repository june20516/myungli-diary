import { glintBandSize, glintDirection, glintOffset } from '@/design/interaction/glint-band';

/** 띠와 상자를 띠가 나아가는 방향에 비춘 앞뒤 끝. 원점은 상자 가운데입니다. */
function project(size: { width: number; height: number }, progress: number) {
  const { x, y } = glintDirection;
  const offset = glintOffset(size, progress);
  const center = offset.x * x + offset.y * y;
  const band = glintBandSize(size).width / 2;
  const box = (size.width * x + size.height * Math.abs(y)) / 2;
  return { band: [center - band, center + band] as const, box: [-box, box] as const };
}

test.each([
  { width: 300, height: 24 },
  { width: 300, height: 160 },
])('띠는 상자 앞 밖에서 뒤 밖까지 지나고 너비는 상자의 30%입니다: %j', (size) => {
  const start = project(size, 0);
  expect(start.band[1]).toBeCloseTo(start.box[0]);
  expect(start.band[1] - start.band[0]).toBeCloseTo(size.width * 0.3);
  const end = project(size, 1);
  expect(end.band[0]).toBeCloseTo(end.box[1]);
  const middle = project(size, 0.5);
  expect(middle.band[0]).toBeGreaterThan(middle.box[0]);
  expect(middle.band[1]).toBeLessThan(middle.box[1]);
});

test('방향은 CSS 100도(오른쪽으로 조금 아래)입니다', () => {
  expect(glintDirection.x).toBeGreaterThan(0.98);
  expect(glintDirection.y).toBeCloseTo(0.1736, 3);
});
