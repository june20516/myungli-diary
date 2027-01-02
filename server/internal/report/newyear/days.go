package newyear

import (
	"cmp"
	"slices"
	"time"

	"github.com/june20516/myungli-diary/server/internal/gen/enginev1"
	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
)

// roleScores는 달 기운 점수입니다. 등급 점수가 같은 날끼리 순서를 가릴 때만 씁니다(준비 메모 설계 2).
var roleScores = map[enginev1.YongsinRole]int{
	enginev1.YongsinRole_YONGSIN_ROLE_YONGSIN: 2,
	enginev1.YongsinRole_YONGSIN_ROLE_HUISIN:  1,
	enginev1.YongsinRole_YONGSIN_ROLE_GISIN:   -2,
}

// day는 특별한 날을 고를 때 보는 하루입니다.
type day struct {
	engine  *enginev1.MonthDay
	date    time.Time
	level   enginev1.LuckLevel
	kind    enginev1.DayKind
	caution bool
	// sameName은 해, 달, 날의 간지가 같은 날입니다. 이날은 따로 말하고, 좋은 날이나 조심할 날로 권하지 않습니다.
	sameName bool
	// feast는 설과 추석 당일, hardMonth는 조심할 달에 든 날입니다.
	feast, hardMonth bool
	// score는 앱의 등급 점수, virtues는 덕일 수, monthScore는 그날이 든 달의 기운 점수입니다.
	score, virtues, monthScore int
	// noble은 천을귀인, travel은 역마가 드는 날입니다.
	noble, travel bool
	// promise는 천간이 일간과, 지지가 일지와 합하는 날입니다.
	promise bool
}

// isGood은 등급이 좋음이나 아주 좋음인 날인지입니다.
func (d day) isGood() bool {
	return d.level == enginev1.LuckLevel_LUCK_LEVEL_GOOD || d.level == enginev1.LuckLevel_LUCK_LEVEL_VERY_GOOD
}

// isPickable은 어떤 일에 좋은 날로 권할 수 있는지입니다.
func (d day) isPickable() bool { return !d.caution && !d.sameName }

func toDays(r reading, e edition) []day {
	out := make([]day, len(r.days))
	for i, d := range r.days {
		date := toDate(d.GetDate())
		meets := meetings(d.GetRelations())
		out[i] = day{
			engine: d,
			date:   date, level: d.GetLuckLevel(), kind: d.GetKind(), caution: d.GetLuckLevel() == enginev1.LuckLevel_LUCK_LEVEL_CAUTION,
			sameName: date.Equal(e.sameName), feast: slices.ContainsFunc(e.feasts, date.Equal), hardMonth: isCautionMonth(monthOf(r.year.GetMonths(), date)),
			score: int(d.GetScore()), virtues: len(d.GetDayVirtues()), monthScore: monthScore(r.year.GetMonths(), date),
			noble:  slices.Contains(d.GetShinsal(), enginev1.Shinsal_SHINSAL_CHEONEUL_GWIIN),
			travel: slices.Contains(d.GetShinsal(), enginev1.Shinsal_SHINSAL_YEOKMA),
			promise: slices.Contains(meets, meeting{kind: "stem_hap", position: "day_stem"}) &&
				slices.Contains(meets, meeting{kind: "branch_hap", position: "day_branch"}),
		}
	}
	return out
}

func isCautionMonth(month *enginev1.MonthLuck) bool {
	return month.GetReading().GetFlow() == enginev1.LuckFlow_LUCK_FLOW_CAUTION
}

// monthScore는 date가 든 달의 천간과 지지가 이 사람에게 반가운 정도입니다.
func monthScore(months []*enginev1.MonthLuck, date time.Time) int {
	return scoreOf(monthOf(months, date))
}

func scoreOf(month *enginev1.MonthLuck) int {
	reading := month.GetReading()
	return roleScores[reading.GetStem().GetRole()] + roleScores[reading.GetBranch().GetRole()]
}

// monthOf는 date가 든 달입니다. 없으면 nil입니다.
func monthOf(months []*enginev1.MonthLuck, date time.Time) *enginev1.MonthLuck {
	for _, m := range slices.Backward(months) {
		if !toDate(m.GetStart()).After(date) {
			return m
		}
	}
	return nil
}

// monthsLeft는 만드는 날에 아직 끝나지 않은 달입니다.
func monthsLeft(months []*enginev1.MonthLuck, madeOn time.Time) []*enginev1.MonthLuck {
	from := slices.IndexFunc(months, func(m *enginev1.MonthLuck) bool { return !toDate(m.GetEnd()).Before(madeOn) })
	if from < 0 {
		return nil
	}
	return months[from:]
}

// endingDays는 거의 끝난 달로 보는 남은 날 수입니다. 이만큼 남은 달은 앞일로 권하지 않습니다(AQ11-S3).
const endingDays = 7

// monthsAhead는 앞일로 말할 수 있는 달입니다. 끝난 달과 거의 끝난 달을 뺍니다.
func monthsAhead(months []*enginev1.MonthLuck, madeOn time.Time) []*enginev1.MonthLuck {
	left := monthsLeft(months, madeOn)
	if len(left) > 0 && daysUntilEnd(left[0], madeOn) <= endingDays {
		return left[1:]
	}
	return left
}

// daysUntilEnd는 madeOn을 넣어 센 그달의 남은 날 수입니다.
func daysUntilEnd(month *enginev1.MonthLuck, madeOn time.Time) int {
	return daysBetween(madeOn, toDate(month.GetEnd())) + 1
}

// daysBetween은 from에서 to까지의 날 수입니다. 둘 다 UTC 자정입니다.
func daysBetween(from, to time.Time) int { return int(to.Sub(from) / (24 * time.Hour)) }

// daysLeft는 만드는 날부터 풀이의 끝(이듬해 입춘)까지의 날입니다.
func daysLeft(days []day, madeOn time.Time) []day {
	from := slices.IndexFunc(days, func(d day) bool { return !d.date.Before(madeOn) })
	if from < 0 {
		return nil
	}
	return days[from:]
}

// withinYear는 left에서 그해(year) 12월 31일까지의 날입니다. 해가 바뀐 뒤라 하나도 없으면 left 그대로입니다.
// 이듬해 1월도 사주로는 그해이지만, 일찍 만든 사람에게 "올해"의 날로 이듬해를 권하지 않습니다(AQ10-R1).
// 하나만 고르는 것(가장 좋은 날, 여행)과 이름표를 고를 때 씁니다. 날짜의 목록은 풀이의 끝까지입니다(AQ12-R9).
func withinYear(left []day, year int) []day {
	if to := slices.IndexFunc(left, func(d day) bool { return d.date.Year() > year }); to > 0 {
		return left[:to]
	}
	return left
}

// firstFound는 ranges의 앞에서부터 pick이 찾은 첫 값입니다.
func firstFound[T any](ranges [][]day, pick func([]day) (T, bool)) (T, bool) {
	for _, days := range ranges {
		if found, ok := pick(days); ok {
			return found, true
		}
	}
	var none T
	return none, false
}

// bestChoice는 올해 나의 최고의 날과, 좋은 날들 가운데 왜 그날인지입니다.
type bestChoice struct {
	day
	// pick은 다른 좋은 날과 가른 마지막 기준의 이름입니다. 모든 기준이 같아 이른 날을 골랐으면 early이고, 말할 수 없으면 비어 있습니다.
	pick string
	// tied는 그 기준을 보기 직전까지 이날과 같았던 날의 수입니다(이날 포함).
	tied int
}

// bestDay는 올해 나의 최고의 날입니다. 달력에서 좋은 날(좋음, 아주 좋음)에서만 고릅니다(AQ10-R4).
func bestDay(days []day) (bestChoice, bool) {
	good := slices.DeleteFunc(slices.Clone(days), func(d day) bool { return !d.isGood() })
	candidates := slices.DeleteFunc(slices.Clone(good), func(d day) bool { return !d.isPickable() })
	if len(candidates) == 0 {
		return bestChoice{}, false
	}
	best := slices.MinFunc(candidates, compareDays)
	pick, tied := whyBest(best, good)
	return bestChoice{day: best, pick: pick, tied: tied}, true
}

// whyBest는 best가 좋은 날 전부(good) 가운데 무엇으로 갈렸는지와, 그 직전까지 같았던 날의 수입니다(AQ14-R7).
// good에는 권하지 않는 날(연, 월, 일이 같은 날)도 있습니다. 읽는 사람에게는 그날도 좋은 날이라 함께 셉니다.
// 그날이 마지막 기준에서 best보다 나으면 까닭이 참이 아니므로 비웁니다.
func whyBest(best day, good []day) (pick string, tied int) {
	left := slices.Clone(good)
	for _, criterion := range dayCriteria {
		tied := len(left)
		isBeaten := slices.ContainsFunc(left, func(d day) bool { return criterion.compare(d, best) < 0 })
		left = slices.DeleteFunc(left, func(d day) bool { return criterion.compare(d, best) != 0 })
		if len(left) == 1 {
			if isBeaten {
				return "", 0
			}
			return criterion.name, tied
		}
	}
	if slices.ContainsFunc(left, func(d day) bool { return d.date.Before(best.date) }) {
		return "", 0
	}
	return "early", len(left)
}

// dayCriteria는 더 좋은 날을 가르는 기준이고, 앞의 것이 같을 때만 다음을 봅니다. 이름은 글 키의 끝입니다.
var dayCriteria = []struct {
	name    string
	compare func(a, b day) int
}{
	{"score", func(a, b day) int { return cmp.Compare(b.score, a.score) }},
	{"virtue", func(a, b day) int { return cmp.Compare(b.virtues, a.virtues) }},
	{"month", func(a, b day) int { return cmp.Compare(b.monthScore, a.monthScore) }},
	{"gwiin", func(a, b day) int { return preferTrue(a.noble, b.noble) }},
}

// compareDays는 더 좋은 날을 앞에 둡니다. 똑같이 좋으면 이른 날이 앞입니다.
func compareDays(a, b day) int {
	for _, criterion := range dayCriteria {
		if order := criterion.compare(a, b); order != 0 {
			return order
		}
	}
	return a.date.Compare(b.date)
}

// promiseDays는 중요한 약속을 잡기 좋은 날 전부입니다. hardMonth(없으면 nil)에 든 날은 뺍니다.
func promiseDays(days []day, hardMonth *gen.ReportNotableMonth) []day {
	return slices.DeleteFunc(slices.Clone(days), func(d day) bool {
		hard := hardMonth != nil && !d.date.Before(hardMonth.Start.Time) && !d.date.After(hardMonth.End.Time)
		return !d.isPickable() || !d.promise || hard
	})
}

// 여행 기간의 길이입니다. 나흘이 없으면 사흘, 그다음 주말 이틀입니다.
// 만 19세 미만은 학교를 빠지지 않게 주말 이틀만 고릅니다.
var (
	tripLengths     = []int{4, 3, 2}
	teenTripLengths = []int{2}
)

// bestTrip은 이어진 토요일과 일요일이 들고 권할 수 없는 날이 없는 기간 가운데 가장 좋은 것입니다.
func bestTrip(days []day, lengths []int) ([]day, bool) {
	for _, length := range lengths {
		var candidates [][]day
		for i := 0; i+length <= len(days); i++ {
			if trip := days[i : i+length]; hasWeekend(trip) && !slices.ContainsFunc(trip, func(d day) bool { return !d.isPickable() }) {
				candidates = append(candidates, trip)
			}
		}
		if len(candidates) > 0 {
			return slices.MinFunc(candidates, compareTrips), true
		}
	}
	return nil, false
}

func hasWeekend(trip []day) bool {
	saturday := slices.IndexFunc(trip, func(d day) bool { return d.date.Weekday() == time.Saturday })
	return saturday >= 0 && saturday+1 < len(trip)
}

func compareTrips(a, b []day) int {
	return cmp.Or(
		preferTrue(slices.ContainsFunc(a, isTravelDay), slices.ContainsFunc(b, isTravelDay)),
		cmp.Compare(total(b, func(d day) int { return d.score }), total(a, func(d day) int { return d.score })),
		cmp.Compare(total(b, func(d day) int { return d.monthScore }), total(a, func(d day) int { return d.monthScore })),
		cmp.Compare(total(b, func(d day) int { return d.virtues }), total(a, func(d day) int { return d.virtues })),
		a[0].date.Compare(b[0].date),
	)
}

func isTravelDay(d day) bool { return d.travel }

func total(days []day, value func(day) int) int {
	sum := 0
	for _, d := range days {
		sum += value(d)
	}
	return sum
}

// preferTrue는 참인 쪽을 앞에 둡니다.
func preferTrue(a, b bool) int {
	switch {
	case a == b:
		return 0
	case a:
		return -1
	default:
		return 1
	}
}
