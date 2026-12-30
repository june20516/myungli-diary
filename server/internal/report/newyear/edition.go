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
	tagShares   tagShareTable
	// holidays는 주말이 아닌 공휴일입니다(월력요항).
	holidays []time.Time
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
		rarity: mustRarity(rarity2027), tagShares: mustTagShares(tagShares2027),
		holidays: []time.Time{
			// 설 연휴와 대체공휴일
			on2027(time.February, 8), on2027(time.February, 9),
			// 삼일절
			on2027(time.March, 1),
			// 노동절 대체공휴일, 어린이날, 부처님오신날
			on2027(time.May, 3), on2027(time.May, 5), on2027(time.May, 13),
			// 제헌절과 광복절의 대체공휴일
			on2027(time.July, 19), on2027(time.August, 16),
			// 추석 연휴
			on2027(time.September, 14), on2027(time.September, 15), on2027(time.September, 16),
			// 개천절, 한글날, 성탄절의 대체공휴일
			on2027(time.October, 4), on2027(time.October, 11), on2027(time.December, 27),
			// 이듬해 설 연휴. 풀이는 2028년 2월 4일까지입니다
			time.Date(2028, time.January, 26, 0, 0, 0, 0, time.UTC), time.Date(2028, time.January, 27, 0, 0, 0, 0, time.UTC), time.Date(2028, time.January, 28, 0, 0, 0, 0, time.UTC),
		},
	},
}

// isDayOff는 주말이나 공휴일인지입니다.
func (e edition) isDayOff(date time.Time) bool {
	weekday := date.Weekday()
	return weekday == time.Saturday || weekday == time.Sunday || e.isHoliday(date)
}

// isHoliday는 주말이 아닌 공휴일인지입니다.
func (e edition) isHoliday(date time.Time) bool { return slices.ContainsFunc(e.holidays, date.Equal) }
