// 흐름이 쓸 날짜를 오늘(TODAY, YYYY-MM-DD)에서 계산합니다. fake는 시나리오의 고정 오늘, staging은 실제 오늘이라
// 달의 끝과 처음, 연말에도 맞아야 합니다. Maestro가 돌리는 파일이라 앱 코드를 불러오지 않습니다.
const [year, month, day] = TODAY.split('-').map(Number);
const dateOf = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);

/** 달력 흐름이 일정을 넣었다가 지울 날: 다음 달 15일. 이달 격자(다음 달 7일까지)에는 없습니다. */
const scheduleDay = dateOf(year, month + 1, 15);
/** 일기 흐름이 쓸 날: 사흘 전. */
const diaryDay = dateOf(year, month, day - 3);

output.dates = {
  scheduleDay,
  diaryDay,
  /** 이달에서 열린 날짜 고르기를 diaryDay가 든 달까지 넘기는 횟수. */
  monthsBackToDiaryDay: diaryDay.slice(0, 7) === TODAY.slice(0, 7) ? 0 : 1,
};
