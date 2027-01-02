package newyear

import (
	"slices"
	"time"

	openapi_types "github.com/oapi-codegen/runtime/types"

	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
)

// gatheringTags는 여럿이 만나는 일을 말하는 이름표입니다. 쉬라는 달에 겹치면 말이 엇갈립니다.
var gatheringTags = []gen.ReportTagKind{"samhap", "samhap_with_year", "bigyeop_day", "dohwa"}

// datesOfTag는 이름표의 드는 날 전부입니다. 화면과 내려받는 파일이 모두 적습니다(AQ12-R3). 기간과 한 해의 이름표에는 없습니다.
func datesOfTag(tag gen.ReportTag) []openapi_types.Date {
	if tag.AllDates != nil {
		return *tag.AllDates
	}
	return tag.Dates
}

// addPromiseNote는 약속의 날에 이듬해 1월 1일이 있으면 쉬는 곳이 많다는 한마디를 붙입니다.
// 조심할 달은 화면이 기간으로 한 번 말하므로 한마디로 되풀이하지 않습니다(AQ12-R4).
func (c *composer) addPromiseNote(r *gen.NewYearReport) {
	promise := r.SpecialDays.Promise
	if promise != nil && slices.ContainsFunc(promise.Dates, isNewYearDay) {
		promise.Note = ptr(c.text(c.dayNote("new_year_day", nil)))
	}
}

func (c *composer) dayNote(key string, params values) sentence {
	return c.say("new_year.day_note", "new_year.day.note."+key, params)
}

func isNewYearDay(d openapi_types.Date) bool { return d.Month() == time.January && d.Day() == 1 }

// addRestNote는 쉬라는 달에 만남이나 여행의 날이 들면, 쉬는 날과 만나는 날을 가르는 한 줄을 그달의 글에 잇습니다.
// 같은 말이 되풀이되지 않게 처음 그런 달에만 잇습니다.
func (c *composer) addRestNote(r *gen.NewYearReport) {
	const slot, key = "new_year.month_caution_day", "new_year.month.caution_with_day"
	outings := outingDates(*r)
	for i, month := range r.Months {
		isAhead := !*month.Past && (month.DaysLeft == nil || *month.DaysLeft > endingDays)
		if month.Flow == "caution" && isAhead && slices.ContainsFunc(outings, func(d openapi_types.Date) bool { return isWithin(d, month) }) {
			note := append([]gen.Segment{{Text: " "}}, toSegments(c.say(slot, key, nil))...)
			r.Months[i].Text.Segments = append(month.Text.Segments, note...)
			return
		}
	}
}

// outingDates는 리포트가 보여 주는 만남과 여행의 날입니다.
func outingDates(r gen.NewYearReport) []openapi_types.Date {
	var out []openapi_types.Date
	if trip := r.SpecialDays.Trip; trip != nil {
		out = append(out, tripDates(*trip)...)
	}
	if promise := r.SpecialDays.Promise; promise != nil {
		out = append(out, promise.Dates...)
	}
	for _, tag := range *r.Tags {
		if slices.Contains(gatheringTags, tag.Kind) {
			out = append(out, datesOfTag(tag)...)
		}
	}
	return out
}

func isWithin(d openapi_types.Date, month gen.ReportMonth) bool {
	return !d.Before(month.Start.Time) && !d.After(month.End.Time)
}

// tripDates는 여행하는 날 전부입니다.
func tripDates(trip gen.ReportTrip) []openapi_types.Date { return datesBetween(trip.Start, trip.End) }

// datesBetween은 start부터 end까지의 모든 날입니다.
func datesBetween(start, end openapi_types.Date) []openapi_types.Date {
	var out []openapi_types.Date
	for d := start.Time; !d.After(end.Time); d = d.AddDate(0, 0, 1) {
		out = append(out, openapi_types.Date{Time: d})
	}
	return out
}
