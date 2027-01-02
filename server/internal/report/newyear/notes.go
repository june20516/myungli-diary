package newyear

import (
	"slices"
	"time"

	openapi_types "github.com/oapi-codegen/runtime/types"

	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
)

// gatheringTags는 여럿이 만나는 일을 말하는 이름표입니다. 쉬라는 달에 겹치면 말이 엇갈립니다.
var gatheringTags = []gen.ReportTagKind{"samhap", "samhap_with_year", "bigyeop_day", "dohwa"}

// notedItem은 한마디를 붙일 수 있는 특별한 날입니다. 차례는 화면과 같습니다.
type notedItem struct {
	key   string
	dates []openapi_types.Date
	note  **gen.ReportDayNote
}

// maxDatesInNote는 한마디에서 날짜를 하나하나 대는 수입니다. 드는 날이 이보다 많으면 날짜를 대지 않습니다(AQ11-R9).
const maxDatesInNote = 5

// datesOfTag는 이름표의 드는 날 전부입니다. 화면과 내려받는 파일이 모두 적습니다(AQ12-R3). 기간과 한 해의 이름표에는 없습니다.
func datesOfTag(tag gen.ReportTag) []openapi_types.Date {
	if tag.AllDates != nil {
		return *tag.AllDates
	}
	return tag.Dates
}

func (c *composer) isTagInCautionMonth(item notedItem) bool {
	return item.key == "tag" && len(c.cautionDates(item.dates)) > 0
}

// addDayNotes는 특별한 날에 한마디를 붙입니다. 가장 좋은 날, 여행, 잇따르는 며칠, 약속의 날은 조심할 달에 들 때마다 붙입니다(AQ11-R3).
// 날을 세는 이름표는 많아야 넷이라, 같은 말이 되풀이되지 않게 앞에서 아무 말도 하지 않았을 때만 붙입니다.
// 붙이지 않은 이름표가 뒤에 더 있으면, 처음 붙이는 한마디에 그날들도 같다는 한 문장을 잇습니다(AQ11-R6).
// 날짜 가운데 일부만 들면 어느 날 이야기인지 말하는 글을 씁니다. 여행과 잇따르는 며칠은 하루씩 가르지 않으므로 모두 들 때만 붙입니다.
func (c *composer) addDayNotes(r *gen.NewYearReport) {
	special := &r.SpecialDays

	var items []notedItem
	if best := special.Best; best != nil {
		items = append(items, notedItem{"best", []openapi_types.Date{best.Date}, &best.Note})
	}
	if trip := special.Trip; trip != nil {
		items = append(items, notedItem{"trip", tripDates(*trip), &trip.Note})
	}
	for i := range *r.Tags {
		tag := &(*r.Tags)[i]
		if tag.Kind == "good_days_run" {
			items = append(items, notedItem{"run", datesBetween(tag.Period.Start, tag.Period.End), &tag.Note})
			continue
		}
		items = append(items, notedItem{"tag", datesOfTag(*tag), &tag.Note})
	}
	if promise := special.Promise; promise != nil {
		items = append(items, notedItem{"promise", promise.Dates, &promise.Note})
	}

	cautionSaid := false
	for i, item := range items {
		var parts []sentence
		if note := c.cautionNote(item); note != nil && (item.key != "tag" || !cautionSaid) {
			parts = append(parts, note)
			if !cautionSaid && slices.ContainsFunc(items[i+1:], c.isTagInCautionMonth) {
				parts = append(parts, c.dayNote("later", nil))
			}
			cautionSaid = true
		}
		if item.key == "promise" && slices.ContainsFunc(item.dates, isNewYearDay) {
			parts = append(parts, c.dayNote("new_year_day", nil))
		}
		if len(parts) > 0 {
			*item.note = ptr(c.text(parts...))
		}
	}
}

// cautionNote는 item의 날이 조심할 달에 들 때의 한마디입니다. 들지 않으면 nil입니다. 밖의 날이 하나라도 있으면 어느 날인지 말합니다.
// 이름표의 날이 많으면 날짜를 늘어놓지 않습니다(AQ11-R9).
func (c *composer) cautionNote(item notedItem) sentence {
	inside := c.cautionDates(item.dates)
	switch {
	case len(inside) == 0:
		return nil
	case len(inside) == len(item.dates):
		return c.dayNote(item.key, nil)
	case item.key == "trip" || item.key == "run":
		return nil
	case item.key == "tag" && len(item.dates) > maxDatesInNote:
		return c.dayNote("tag.many", nil)
	default:
		return c.dayNote(item.key+".some", values{"date": c.datesText(inside)})
	}
}

// cautionDates는 dates에서 조심할 달에 드는 날입니다.
func (c *composer) cautionDates(dates []openapi_types.Date) []openapi_types.Date {
	isOutside := func(d openapi_types.Date) bool { return !c.inCautionMonth(d.Time) }
	return slices.DeleteFunc(slices.Clone(dates), isOutside)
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
