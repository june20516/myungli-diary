// 이름표의 한 해 띠에서 막대가 설 자리(design V168). 폭의 단위는 하루입니다.
const DAYS = 366;
export const BAR = 3.2;
const STEP = 4.2;

type Group = readonly number[];

/** 무리의 왼쪽 끝. 무리의 가운데를 제자리에 두고, 한 해의 양 끝을 넘으면 안으로 밉니다. */
function leftOf(group: Group): number {
  const width = (group.length - 1) * STEP + BAR;
  const middle = ((group[0] ?? 0) + (group.at(-1) ?? 0) + 1) / 2;
  return Math.min(Math.max(middle - width / 2, 0), DAYS - width);
}

const collides = (before: Group, after: Group) => leftOf(before) + before.length * STEP > leftOf(after);

/** 막대는 하루보다 넓어 가까운 날끼리 겹칩니다. 부딪히는 날들을 한 무리로 묶어 나란히 세웁니다. dayIndexes는 앞선 날부터입니다. */
export function barPlaces(dayIndexes: readonly number[]): readonly number[] {
  const groups: Group[] = [];
  for (const dayIndex of dayIndexes) {
    let group: Group = [dayIndex];
    for (let before = groups.at(-1); before !== undefined && collides(before, group); before = groups.at(-1)) {
      group = [...before, ...group];
      groups.pop();
    }
    groups.push(group);
  }
  return groups.flatMap((group) => group.map((_, index) => Number((leftOf(group) + index * STEP).toFixed(1))));
}
