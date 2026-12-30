package newyear

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	openapi_types "github.com/oapi-codegen/runtime/types"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
	"github.com/june20516/myungli-diary/server/internal/report"
)

// readingDays는 읽기용 조립본을 만드는 날입니다. 지금 사는 사람과 늦게 사는 두 사람입니다.
var readingDays = []time.Time{madeOnDays[0], madeOn(time.July, 1), madeOn(time.November, 15)}

// TestWriteReadingCopy는 사람이 통째로 읽어 볼 조립본을 적습니다. 화면에 나오는 순서와 같습니다.
// NEW_YEAR_PEOPLE은 record_people.py의 readers가 적은 파일, NEW_YEAR_COPY_DIR은 적을 폴더입니다.
func TestWriteReadingCopy(t *testing.T) {
	dir := os.Getenv("NEW_YEAR_COPY_DIR")
	if dir == "" {
		t.Skip("NEW_YEAR_COPY_DIR이 없습니다")
	}
	texts := seedTexts(newSeedTemplates(loadSeed(t)))
	lines := make(chan personLine)
	go readLines(t, os.Getenv("NEW_YEAR_PEOPLE"), lines)
	for line := range lines {
		var person recorded
		require.NoError(t, json.Unmarshal(line.raw, &person))
		r, bornOn := person.reading(t)
		age := toDate(r.year.GetStart()).Year() - bornOn.Year()
		if bornOn.AddDate(age, 0, 0).After(toDate(r.year.GetStart())) {
			age--
		}
		for _, at := range readingDays {
			made, err := compose(editions[report.NewYear2027], r, bornOn, at, texts)
			require.NoError(t, err)
			name := fmt.Sprintf("%02d세-%s.md", age, dayOf(at).Format(time.DateOnly))
			head := fmt.Sprintf("# 만 %d세, %s에 만든 리포트\n", age, dayOf(at).Format(time.DateOnly))
			require.NoError(t, os.WriteFile(filepath.Join(dir, name), []byte(head+readingCopy(made)), 0o600)) //nolint:gosec // 도구를 돌리는 사람이 고른 폴더입니다.
		}
	}
}

func readingCopy(r gen.NewYearReport) string {
	var b strings.Builder
	section := func(title string) { fmt.Fprintf(&b, "\n## %s\n\n", title) }
	line := func(label string, text gen.ReportText) {
		if label != "" {
			fmt.Fprintf(&b, "**%s** ", label)
		}
		b.WriteString(plain(text) + "\n\n")
	}
	paragraphs := func(texts []gen.ReportText) {
		for _, text := range texts {
			line("", text)
		}
	}
	section("표지: " + plain(r.Theme.Title))
	line("", r.Headline)

	section("한 해를 한눈에")
	line("가장 힘낼 때 "+glancePeriod(r.Glance.Good), r.Glance.Good.Text)
	line("가장 조심할 때 "+glancePeriod(r.Glance.Caution), r.Glance.Caution.Text)
	line("하나만 기억할 것", r.Glance.Remember)

	section("타고난 사주")
	paragraphs(r.Natal.Paragraphs)
	section("지금 지나는 10년")
	paragraphs(r.Daeun.Paragraphs)
	section("한 해의 두 글자")
	paragraphs(r.Theme.Paragraphs)
	for _, meeting := range r.Theme.Meetings {
		line("만남", meeting.Text)
	}
	for _, topic := range r.Topics {
		section("주제: " + string(topic.Topic))
		paragraphs(topic.Paragraphs)
		for _, month := range topic.NotableMonths {
			label := period(month.Start, month.End) + " " + string(month.Kind)
			if month.Text != nil {
				line(label, *month.Text)
			} else {
				fmt.Fprintf(&b, "**%s**\n\n", label)
			}
		}
	}

	section("열두 달")
	for _, month := range r.Months {
		label := period(month.Start, month.End) + " " + string(month.Flow)
		if *month.Past {
			label += " 지나온 달"
		}
		line(label, month.Text)
		if month.Meeting != nil {
			line("만남", month.Meeting.Text)
		}
	}

	section("달력")
	counts := r.Calendar.Counts
	fmt.Fprintf(&b, "%s부터 아주 좋음 %d, 좋음 %d, 무난 %d, 조심 %d\n\n", r.Calendar.CountsFrom, counts.VeryGood, counts.Good, counts.Neutral, counts.Caution)
	line("", r.Calendar.Text)

	section("특별한 날")
	special := r.SpecialDays
	if special.Best != nil {
		line("가장 좋은 날 "+special.Best.Date.String(), special.Best.Text)
	}
	if special.Trip != nil {
		line("여행 "+period(special.Trip.Start, special.Trip.End), special.Trip.Text)
	}
	if special.Promise != nil {
		line("약속의 날 "+joinDates(special.Promise.Dates), special.Promise.Text)
	}
	if special.SameName != nil {
		line("이름이 같은 날 "+special.SameName.Date.String()+" "+string(special.SameName.LuckLevel), special.SameName.Text)
	}
	for _, tag := range *r.Tags {
		label := "이름표 " + plain(tag.Title) + " " + joinDates(tag.Dates)
		if tag.Period != nil {
			label += period(tag.Period.Start, tag.Period.End)
		} else if len(tag.Dates) == 0 {
			label += "한 해 전체"
		}
		if tag.Rarity != nil {
			label += fmt.Sprintf(" (%d명 중 1명)", tag.Rarity.OneIn)
		}
		line(label, tag.Text)
	}

	section("나와 같은 2027년")
	if r.Rarity.Under {
		line(fmt.Sprintf("%d명 중 1명도 안 됨", r.Rarity.OneIn), r.Rarity.Text)
	} else {
		line(fmt.Sprintf("약 %d명 중 1명", r.Rarity.OneIn), r.Rarity.Text)
	}
	section("맺음")
	line("", r.Wrap)
	return b.String()
}

func glancePeriod(month gen.ReportGlanceMonth) string {
	if month.Start == nil {
		return "(그런 달 없음)"
	}
	return period(*month.Start, *month.End)
}

func period(start, end openapi_types.Date) string { return start.String() + "~" + end.String() }

func joinDates(dates []openapi_types.Date) string {
	out := make([]string, len(dates))
	for i, date := range dates {
		out[i] = date.String()
	}
	return strings.Join(out, ", ")
}
