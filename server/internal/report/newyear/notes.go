package newyear

import (
	"slices"
	"time"

	openapi_types "github.com/oapi-codegen/runtime/types"

	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
)

// addDayNotes는 특별한 날에 한마디를 붙입니다. 조심할 달 안에 든다는 말은 되풀이하지 않게 화면 차례로 처음 드는 것에만 붙입니다.
// 날짜가 여럿이면 모두 조심할 달에 들 때만 붙입니다. 일부만 들면 어느 날 이야기인지 알 수 없습니다.
func (c *composer) addDayNotes(r *gen.NewYearReport) {
	special := &r.SpecialDays

	type item struct {
		key   string
		dates []openapi_types.Date
		note  **gen.ReportDayNote
	}
	var items []item
	if best := special.Best; best != nil {
		items = append(items, item{"best", []openapi_types.Date{best.Date}, &best.Note})
	}
	if trip := special.Trip; trip != nil {
		items = append(items, item{"trip", tripDates(*trip), &trip.Note})
	}
	for i := range *r.Tags {
		tag := &(*r.Tags)[i]
		items = append(items, item{"tag", tag.Dates, &tag.Note})
	}
	if promise := special.Promise; promise != nil {
		items = append(items, item{"promise", promise.Dates, &promise.Note})
	}

	cautionSaid := false
	for _, item := range items {
		var parts []sentence
		if !cautionSaid && c.areInCautionMonths(item.dates) {
			parts = append(parts, c.dayNote(item.key))
			cautionSaid = true
		}
		if item.key == "promise" && slices.ContainsFunc(item.dates, isNewYearDay) {
			parts = append(parts, c.dayNote("new_year_day"))
		}
		if len(parts) > 0 {
			*item.note = ptr(c.text(parts...))
		}
	}
}

func (c *composer) dayNote(key string) sentence {
	return c.say("new_year.day_note", "new_year.day.note."+key, nil)
}

// areInCautionMonths는 dates가 하나라도 있고 모두 조심할 달에 드는지입니다.
func (c *composer) areInCautionMonths(dates []openapi_types.Date) bool {
	isOutside := func(d openapi_types.Date) bool { return !c.inCautionMonth(d.Time) }
	return len(dates) > 0 && !slices.ContainsFunc(dates, isOutside)
}

func isNewYearDay(d openapi_types.Date) bool { return d.Month() == time.January && d.Day() == 1 }

// tripDates는 여행하는 날 전부입니다.
func tripDates(trip gen.ReportTrip) []openapi_types.Date {
	var out []openapi_types.Date
	for d := trip.Start.Time; !d.After(trip.End.Time); d = d.AddDate(0, 0, 1) {
		out = append(out, openapi_types.Date{Time: d})
	}
	return out
}
