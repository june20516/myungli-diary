import { expect, test } from "vitest";
import { BAR, barPlaces } from "../src/report/bar-places.ts";

test("떨어진 날은 제자리에 섬", () => {
  expect(barPlaces([10, 40])).toEqual([8.9, 38.9]);
});

test("이틀 이어지는 날은 가운데를 제자리에 두고 나란히 섬", () => {
  expect(barPlaces([6, 7])).toEqual([3.3, 7.5]);
});

test.each([
  ["이틀씩 여섯 무리", [6, 7, 66, 67, 126, 127, 186, 187, 246, 247, 306, 307]],
  ["이틀 무리 둘이 가까이", [100, 101, 106, 107]],
  ["나흘 간격으로 이어짐", [50, 54, 58, 62]],
  ["한 해의 첫날과 마지막 날", [0, 1, 5, 360, 364, 365]],
])("막대가 겹치지 않고 띠를 넘지 않음: %s", (_, days) => {
  const places = barPlaces(days);
  expect(places).toHaveLength(days.length);
  expect(places[0]).toBeGreaterThanOrEqual(0);
  expect((places.at(-1) ?? Infinity) + BAR).toBeLessThanOrEqual(366);
  places.slice(1).forEach((place, index) => { expect(place - (places[index] ?? 0)).toBeGreaterThan(BAR); });
});
