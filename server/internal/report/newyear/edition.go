package newyear

import (
	"slices"
	"time"

	"github.com/june20516/myungli-diary/server/internal/report"
)

// edition은 해마다 달라지는 것입니다. 새해 리포트는 여기에 한 줄을 더하고, 그해의 원고, 희소성 표(rarity_table.py), 이름표 비율 표(TestTagShareTable)를 넣어 만듭니다.
type edition struct {
	year int
	// slots는 그해에만 맞는 문장의 슬롯과 키 앞부분입니다.
	slots string
	// sameName은 해, 달, 날의 간지가 같은 날입니다. sameNameKey는 그날 문장의 키 가운데 부분입니다.
	sameName    time.Time
	sameNameKey string
	rarity      rarityTable
	// tagShares는 이름표를 고르는 비율, shownShares는 화면이 말하는 비율입니다.
	tagShares, shownShares tagShareTable
	// holidays는 주말이 아닌 공휴일입니다(월력요항).
	holidays []holiday
	// feasts는 설과 추석 당일입니다. 이날은 돈 이야기를 꺼내기 좋은 날로 권하지 않습니다(AQ11-R3).
	feasts []time.Time
}

// holiday의 name은 가장 좋은 날의 글에 그대로 들어갑니다.
type holiday struct {
	date time.Time
	name string
}

// dayNumber는 그해 1월 1일을 1로 센 날입니다. 그해가 되기 전은 0 이하이고, 그해가 지나면 365(윤년은 366)보다 큽니다.
func (e edition) dayNumber(date time.Time) int {
	return int(date.Sub(time.Date(e.year, time.January, 1, 0, 0, 0, 0, time.UTC)).Hours()/24) + 1
}

func on2027(month time.Month, dayOfMonth int) time.Time {
	return time.Date(2027, month, dayOfMonth, 0, 0, 0, 0, time.UTC)
}

var editions = map[string]edition{
	report.NewYear2027: {
		year: 2027, slots: "new_year_2027",
		sameName: on2027(time.July, 27), sameNameKey: "jeongmi",
		rarity: mustRarity(rarity2027), tagShares: mustTagShares(tagShares2027), shownShares: mustTagShares(shownShares2027),
		holidays: []holiday{
			{on2027(time.February, 8), "설 연휴"},
			{on2027(time.February, 9), "설 대체공휴일"},
			{on2027(time.March, 1), "삼일절"},
			{on2027(time.May, 3), "노동절 대체공휴일"},
			{on2027(time.May, 5), "어린이날"},
			{on2027(time.May, 13), "부처님오신날"},
			{on2027(time.July, 19), "제헌절 대체공휴일"},
			{on2027(time.August, 16), "광복절 대체공휴일"},
			{on2027(time.September, 14), "추석 연휴"},
			{on2027(time.September, 15), "추석"},
			{on2027(time.September, 16), "추석 연휴"},
			{on2027(time.October, 4), "개천절 대체공휴일"},
			{on2027(time.October, 11), "한글날 대체공휴일"},
			{on2027(time.December, 27), "성탄절 대체공휴일"},
			// 풀이는 2028년 2월 4일까지입니다.
			{time.Date(2028, time.January, 26, 0, 0, 0, 0, time.UTC), "설 연휴"},
			{time.Date(2028, time.January, 27, 0, 0, 0, 0, time.UTC), "설"},
			{time.Date(2028, time.January, 28, 0, 0, 0, 0, time.UTC), "설 연휴"},
		},
		feasts: []time.Time{on2027(time.February, 7), on2027(time.September, 15), time.Date(2028, time.January, 27, 0, 0, 0, 0, time.UTC)},
	},
}

// isSchoolBreak는 학교의 방학에 들 만한 날인지입니다. 학교마다 달라 넉넉하게 잡습니다(AQ11-R3).
func isSchoolBreak(date time.Time) bool {
	month, dayOfMonth := date.Month(), date.Day()
	isSummer := month == time.July && dayOfMonth >= 20 || month == time.August && dayOfMonth <= 20
	isWinter := month == time.December && dayOfMonth >= 25 || month <= time.February
	return isSummer || isWinter
}

// isDayOff는 주말이나 공휴일인지입니다.
func (e edition) isDayOff(date time.Time) bool {
	weekday := date.Weekday()
	_, isHoliday := e.holidayName(date)
	return weekday == time.Saturday || weekday == time.Sunday || isHoliday
}

// holidayName은 주말이 아닌 공휴일의 이름입니다.
func (e edition) holidayName(date time.Time) (string, bool) {
	i := slices.IndexFunc(e.holidays, func(h holiday) bool { return h.date.Equal(date) })
	if i < 0 {
		return "", false
	}
	return e.holidays[i].name, true
}
