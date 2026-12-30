package newyear

import (
	"encoding/base64"
	"encoding/json"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"testing"
	"time"

	openapi_types "github.com/oapi-codegen/runtime/types"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"google.golang.org/protobuf/proto"

	"github.com/june20516/myungli-diary/server/internal/gen/enginev1"
	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
	"github.com/june20516/myungli-diary/server/internal/report"
)

// recorded는 record_people.py가 적은 한 사람의 엔진 답입니다.
type recorded struct {
	BornOn string `json:"bornOn"`
	Chart  string `json:"chart"`
	Year   string `json:"year"`
	Days   string `json:"days"`
}

func (r recorded) reading(t testing.TB) (reading, time.Time) {
	t.Helper()
	bornOn, err := time.Parse(time.DateOnly, r.BornOn)
	require.NoError(t, err)
	chart, year, month := &enginev1.ChartResponse{}, &enginev1.YearLuckResponse{}, &enginev1.MonthResponse{}
	for raw, message := range map[string]proto.Message{r.Chart: chart, r.Year: year, r.Days: month} {
		data, err := base64.StdEncoding.DecodeString(raw)
		require.NoError(t, err)
		require.NoError(t, proto.Unmarshal(data, message))
	}
	return reading{chart: chart, year: year, days: daysOfYear(year, []*enginev1.MonthResponse{month})}, bornOn
}

func loadPerson(t *testing.T, name string) (reading, time.Time) {
	t.Helper()
	raw, err := os.ReadFile(filepath.Join("testdata", name+".json")) //nolint:gosec // 저장소에 있는 시험 자료입니다.
	require.NoError(t, err)
	var person recorded
	require.NoError(t, json.Unmarshal(raw, &person))
	return person.reading(t)
}

// keyTexts는 문장 대신 키를 돌려주어, 어느 문장을 골랐는지 보이게 합니다.
func keyTexts(_, key string, _ values) (sentence, bool) { return sentence{{Text: key}}, true }

func plain(text gen.ReportText) string {
	var out strings.Builder
	for _, s := range text.Segments {
		out.WriteString(s.Text)
	}
	return out.String()
}

func plains(texts []gen.ReportText) []string {
	out := make([]string, len(texts))
	for i, text := range texts {
		out[i] = plain(text)
	}
	return out
}

// madeOn은 한국 시각 자정 직후라, UTC로 날짜를 세면 전날이 됩니다.
func madeOn(month time.Month, day int) time.Time {
	return time.Date(2027, month, day, 0, 30, 0, 0, time.FixedZone("KST", 9*60*60))
}

func composeKeys(t *testing.T, name string, at time.Time) gen.NewYearReport {
	t.Helper()
	r, bornOn := loadPerson(t, name)
	got, err := compose(editions[report.NewYear2027], r, bornOn, at, keyTexts)
	require.NoError(t, err)
	return got
}

// 계약의 견본 응답과 같은 사람을 넣으면 글을 뺀 값이 모두 같습니다. 글은 원고가 바뀔 때마다 달라져 견주지 않습니다.
// 견본의 본문을 지금 원고로 다시 만들려면 UPDATE_EXAMPLES=1로 돌립니다.
func TestCompose_MatchesContractExamples(t *testing.T) {
	for name, example := range map[string]string{"known": "me", "unknown": "mom"} {
		path := "../../../api/examples/new-year-report-" + example + ".json"
		raw, err := os.ReadFile(path) //nolint:gosec // 저장소에 있는 시험 자료입니다.
		require.NoError(t, err)
		var want gen.ContentReport
		require.NoError(t, json.Unmarshal(raw, &want))

		r, bornOn := loadPerson(t, name)
		got, err := compose(editions[report.NewYear2027], r, bornOn, madeOn(time.January, 20), seedTexts(newSeedTemplates(loadSeed(t))))
		require.NoError(t, err)
		if os.Getenv("UPDATE_EXAMPLES") != "" {
			want.NewYear = &got
			updated, err := json.MarshalIndent(want, "", "  ")
			require.NoError(t, err)
			require.NoError(t, os.WriteFile(path, append(updated, '\n'), 0o600))
		}
		assert.JSONEq(t, onlyValues(t, *want.NewYear), onlyValues(t, got), name)
	}
}

func onlyValues(t *testing.T, r gen.NewYearReport) string {
	t.Helper()
	raw, err := json.Marshal(r)
	require.NoError(t, err)
	var tree any
	require.NoError(t, json.Unmarshal(raw, &tree))
	raw, err = json.Marshal(withoutTexts(tree))
	require.NoError(t, err)
	return string(raw)
}

func withoutTexts(node any) any {
	switch v := node.(type) {
	case map[string]any:
		if _, isText := v["segments"]; isText {
			return "글"
		}
		for key, child := range v {
			if key == "paragraphs" {
				delete(v, key)
				continue
			}
			v[key] = withoutTexts(child)
		}
	case []any:
		for i := range v {
			v[i] = withoutTexts(v[i])
		}
	}
	return node
}

func TestCompose_ChoosesTexts(t *testing.T) {
	got := composeKeys(t, "known", madeOn(time.February, 4))
	stem := string(got.Natal.Pillars.Day.Stem)

	assert.Contains(t, plain(got.Headline), "new_year_2027.headline."+stem+".")
	assert.Len(t, got.Natal.Paragraphs, 2)
	assert.Contains(t, plain(got.Natal.Paragraphs[1]), "new_year.natal.strength."+string(got.Natal.Strength)+" new_year.natal.yongsin.")
	assert.Contains(t, plain(got.Theme.Paragraphs[0]), "new_year_2027.stem."+stem+" new_year.year.stem_role.")
	assert.Contains(t, plain(got.Theme.Paragraphs[1]), "new_year_2027.branch."+stem+" new_year.year.branch_role.")
	for _, month := range got.Months {
		text := plain(month.Text)
		body := "new_year_2027.month." + stem + "." + string(month.Pillar.Branch)
		assert.True(t, strings.HasPrefix(text, body), text)
		assert.Equal(t, month.Flow != "neutral", strings.Contains(text, "month_ending"), text)
	}
}

func TestCompose_TopicTextsFollowAge(t *testing.T) {
	r, _ := loadPerson(t, "known")
	start := toDate(r.year.GetStart())
	for name, tt := range map[string]struct {
		bornOn time.Time
		want   string
	}{
		"해가 시작하는 날 만 19세":   {start.AddDate(-19, 0, 0), ""},
		"해가 시작한 다음 날 만 19세": {start.AddDate(-19, 0, 1), ".teen"},
		"해가 시작하는 날 만 60세":   {start.AddDate(-60, 0, 0), ".senior"},
		"해가 시작한 다음 날 만 60세": {start.AddDate(-60, 0, 1), ".middle"},
		"해가 시작하는 날 만 40세":   {start.AddDate(-40, 0, 0), ".middle"},
		"해가 시작한 다음 날 만 40세": {start.AddDate(-40, 0, 1), ""},
	} {
		got, err := compose(editions[report.NewYear2027], r, tt.bornOn, start, keyTexts)
		require.NoError(t, err)
		for _, topic := range got.Topics {
			key := plain(topic.Paragraphs[0])
			key, recover, _ := strings.Cut(key, " ")
			assert.Equal(t, tt.want != "", regexp.MustCompile(`\.(teen|middle|senior)$`).MatchString(key), name+key)
			assert.True(t, strings.HasSuffix(key, tt.want), name+key)
			assert.Equal(t, topic.Topic == "rest", strings.HasPrefix(recover, "new_year.topic.rest.recover."), name+recover)
		}
	}
}

// 학생이 학교를 빠지지 않게, 만 19세 미만의 여행은 토요일과 일요일 이틀입니다(AQ9-R5).
func TestCompose_TeenTripIsTheWeekend(t *testing.T) {
	for _, name := range []string{"known", "unknown", "earth"} {
		r, _ := loadPerson(t, name)
		start := toDate(r.year.GetStart())
		trip := func(bornOn time.Time) *gen.ReportTrip {
			got, err := compose(editions[report.NewYear2027], r, bornOn, start, keyTexts)
			require.NoError(t, err)
			require.NotNil(t, got.SpecialDays.Trip, name)
			return got.SpecialDays.Trip
		}
		teen, adult := trip(start.AddDate(-19, 0, 1)), trip(start.AddDate(-19, 0, 0))
		assert.Equal(t, time.Saturday, teen.Start.Weekday(), name)
		assert.Equal(t, teen.Start.AddDate(0, 0, 1), teen.End.Time, name)
		assert.Equal(t, adult.Start.AddDate(0, 0, 3), adult.End.Time, name)
	}
}

func TestCompose_Daeun(t *testing.T) {
	r, bornOn := loadPerson(t, "known")
	texts := func(change func(*enginev1.YearLuckResponse, *enginev1.ChartResponse)) []string {
		year, chart := proto.CloneOf(r.year), proto.CloneOf(r.chart)
		change(year, chart)
		got, err := compose(editions[report.NewYear2027], reading{chart: chart, year: year, days: r.days}, bornOn, bornOn, keyTexts)
		require.NoError(t, err)
		return plains(got.Daeun.Paragraphs)
	}
	startsIn := func(startYear int32) []string {
		return texts(func(y *enginev1.YearLuckResponse, _ *enginev1.ChartResponse) { y.Daeun.StartYear = startYear })
	}
	assert.True(t, strings.HasSuffix(startsIn(2027)[0], " new_year.daeun.change.starts"))
	assert.True(t, strings.HasSuffix(startsIn(2018)[0], " new_year.daeun.change.last"))
	assert.NotContains(t, startsIn(2020)[0], "change")
	overlaps := func(startYear int32, overlap *enginev1.LuckOverlap) []string {
		return texts(func(y *enginev1.YearLuckResponse, _ *enginev1.ChartResponse) {
			y.Daeun.StartYear, y.DaeunOverlap = startYear, overlap
		})
	}
	same := &enginev1.LuckOverlap{Kind: enginev1.OverlapKind_OVERLAP_KIND_STEM}
	assert.Len(t, overlaps(2020, nil), 1, "겹치지 않으면 덧붙이지 않습니다")
	assert.Equal(t, "new_year.daeun.overlap.stem", overlaps(2027, same)[1])
	for startYear, want := range map[int32]string{2030: "before_first", 1920: "after_last"} {
		assert.Equal(t, []string{"new_year.daeun." + want}, texts(func(y *enginev1.YearLuckResponse, c *enginev1.ChartResponse) {
			y.Daeun, c.Daeun.Periods[0].StartYear = nil, startYear
		}))
	}
}

// 새해가 되기 전에 만들어도 그해의 첫날(입춘)에 만든 것과 같습니다. 고를 날과 비율이 모두 한 해 전체이기 때문입니다.
func TestCompose_BeforeTheYearIsSameAsFirstDay(t *testing.T) {
	for _, name := range []string{"known", "unknown", "earth"} {
		firstDay := composeKeys(t, name, madeOn(time.February, 4))
		require.NotEmpty(t, *firstDay.Tags, name)
		for _, at := range []time.Time{madeOn(time.October, 1).AddDate(-1, 0, 0), madeOn(time.December, 30).AddDate(-1, 0, 0), madeOn(time.January, 20)} {
			assert.Equal(t, firstDay, composeKeys(t, name, at), "%s %s", name, at.Format(time.DateOnly))
		}
	}
}

func TestCompose_SpecialDaysAreNeverPast(t *testing.T) {
	made := composeKeys(t, "known", madeOn(time.November, 15)).SpecialDays
	from := time.Date(2027, time.November, 15, 0, 0, 0, 0, time.UTC)
	assert.Nil(t, made.SameName)
	require.NotNil(t, made.Best)
	assert.False(t, made.Best.Date.Before(from))
	if made.Trip != nil {
		assert.False(t, made.Trip.Start.Before(from))
	}
	assert.Equal(t, gen.ReportSpecialDays{}, composeKeys(t, "known", madeOn(time.December, 31).AddDate(0, 0, 1)).SpecialDays)
}

func TestCompose_MissingTextIsError(t *testing.T) {
	r, bornOn := loadPerson(t, "known")
	_, err := compose(editions[report.NewYear2027], r, bornOn, bornOn, func(slot, key string, params values) (sentence, bool) {
		return nil, key != "new_year.calendar"
	})
	require.ErrorContains(t, err, "new_year.calendar")
}

func TestWrap_RepeatsOnlyDatesAhead(t *testing.T) {
	r, _ := loadPerson(t, "known")
	c := &composer{edition: editions[report.NewYear2027], reading: r, madeOn: time.Date(2027, 5, 6, 0, 0, 0, 0, time.UTC), texts: func(_, key string, params values) (sentence, bool) {
		return sentence{{Text: key + params["month_date"].Text + params["best_date"].Text}}, true
	}}
	date := func(year int, month time.Month, day int) openapi_types.Date {
		return openapi_types.Date{Time: time.Date(year, month, day, 0, 0, 0, 0, time.UTC)}
	}
	wrap := func(month, best *openapi_types.Date) string {
		var full gen.NewYearReport
		if month != nil {
			full.Topics = []gen.ReportTopic{
				{Topic: "work", NotableMonths: []gen.ReportNotableMonth{{Kind: "good", Start: date(2027, 9, 8)}}},
				{Topic: "rest", NotableMonths: []gen.ReportNotableMonth{{Kind: "good", Start: *month}, {Kind: "caution", Start: date(2027, 10, 9)}}},
			}
		}
		if best != nil {
			full.SpecialDays.Best = &gen.ReportBestDay{Date: *best}
		}
		text := plain(c.wrap(full))
		stem := c.dayStem()
		assert.True(t, strings.HasPrefix(text, "new_year_2027.wrap_open."+stem) && strings.HasSuffix(text, "new_year_2027.wrap_close."+stem+"."+c.tone()), text)
		return strings.TrimSuffix(strings.TrimPrefix(text, "new_year_2027.wrap_open."+stem+" "), "new_year_2027.wrap_close."+stem+"."+c.tone())
	}
	today, past, nextYear, best := date(2027, 5, 6), date(2027, 5, 5), date(2028, 1, 6), date(2027, 11, 8)
	assert.Equal(t, "new_year.wrap_dates.both5월 6일11월 8일 ", wrap(&today, &best))
	assert.Equal(t, "new_year.wrap_dates.best11월 8일 ", wrap(&past, &best))
	assert.Equal(t, "new_year.wrap_dates.month2028년 1월 6일 ", wrap(&nextYear, nil))
	assert.Equal(t, "new_year.wrap_dates.best11월 8일 ", wrap(nil, &best), "힘이 붙는 달이 없는 사람")
	assert.Empty(t, wrap(&past, nil))
	assert.Empty(t, wrap(nil, nil))
}

func TestBestReasons(t *testing.T) {
	c := &composer{texts: keyTexts}
	reasons := func(kind enginev1.DayKind, virtues int) string {
		return plain(c.text(c.bestReasons(day{kind: kind, virtues: virtues})...))
	}
	assert.Equal(t, "new_year.day.best_reason.yongsin_day new_year.day.best_reason.virtue", reasons(enginev1.DayKind_DAY_KIND_YONGSIN_DAY, 2))
	assert.Equal(t, "new_year.day.best_reason.gwiin_day", reasons(enginev1.DayKind_DAY_KIND_GWIIN_DAY, 0))
	assert.Empty(t, reasons(enginev1.DayKind_DAY_KIND_ORDINARY_DAY, 1))
}

func TestBestText(t *testing.T) {
	month := func(m int32, flow enginev1.LuckFlow) *enginev1.MonthLuck {
		return &enginev1.MonthLuck{Start: &enginev1.LocalDate{Year: 2027, Month: m, Day: 1}, Reading: &enginev1.LuckReading{Flow: flow}}
	}
	c := &composer{edition: editions[report.NewYear2027], texts: keyTexts, reading: reading{year: &enginev1.YearLuckResponse{
		Months: []*enginev1.MonthLuck{month(2, enginev1.LuckFlow_LUCK_FLOW_GOOD), month(9, enginev1.LuckFlow_LUCK_FLOW_CAUTION)},
	}}}
	text := func(month time.Month, dayOfMonth int, trip ...day) string {
		return strings.ReplaceAll(plain(c.bestText(day{date: on2027(month, dayOfMonth)}, trip)), "new_year.day.best.", "")
	}
	assert.Equal(t, "weekday", text(time.March, 2))
	assert.Equal(t, "weekend", text(time.March, 6))
	assert.Equal(t, "weekend", text(time.March, 1), "평일인 공휴일")
	assert.Equal(t, "trip", text(time.March, 6, day{date: on2027(time.March, 5)}, day{date: on2027(time.March, 6)}), "여행이 요일보다 먼저")
	assert.Equal(t, "weekend", text(time.March, 6, day{date: on2027(time.March, 7)}))
	assert.Equal(t, "weekday caution_month", text(time.September, 7))
}

// 주말과 겹친 공휴일은 이미 쉬는 날이라 표에 넣지 않습니다.
func TestEditions_HolidaysAreWeekdays(t *testing.T) {
	for id, e := range editions {
		for _, holiday := range e.holidays {
			assert.Equal(t, e.year, holiday.Year(), id)
			assert.NotContains(t, []time.Weekday{time.Saturday, time.Sunday}, holiday.Weekday(), holiday)
		}
	}
}

func TestCompose_LateReportPicksMonthsAhead(t *testing.T) {
	for _, name := range []string{"known", "unknown", "earth"} {
		for month := time.March; month <= time.December; month++ {
			at := madeOn(month, 20)
			for _, topic := range composeKeys(t, name, at).Topics {
				for _, notable := range topic.NotableMonths {
					assert.False(t, notable.End.Before(dayOf(at)), "%s %s에 만든 리포트의 %s: %s", name, at.Format(time.DateOnly), topic.Topic, notable.End)
				}
			}
		}
	}
}

func TestPromiseDays_SkipHardMonth(t *testing.T) {
	on := func(month time.Month, dayOfMonth int) time.Time {
		return time.Date(2027, month, dayOfMonth, 0, 0, 0, 0, time.UTC)
	}
	days := []day{{date: on(8, 7), promise: true}, {date: on(8, 8), promise: true}, {date: on(9, 7), promise: true}, {date: on(9, 8), promise: true}}
	hard := &gen.ReportNotableMonth{Start: openapi_types.Date{Time: on(8, 8)}, End: openapi_types.Date{Time: on(9, 7)}}
	assert.Equal(t, []day{days[0], days[3]}, promiseDays(days, hard))
	assert.Len(t, promiseDays(days, nil), 4)
}

func TestTripDirection_Earth(t *testing.T) {
	for branch, want := range map[enginev1.Branch]gen.Direction{
		enginev1.Branch_BRANCH_MI: "sw", enginev1.Branch_BRANCH_SHIN: "sw", enginev1.Branch_BRANCH_YU: "ne",
	} {
		c := composer{reading: reading{
			chart: &enginev1.ChartResponse{Yongsin: &enginev1.YongsinInfo{Yongsin: enginev1.Element_ELEMENT_EARTH}},
			year:  &enginev1.YearLuckResponse{Reading: &enginev1.LuckReading{Pillar: &enginev1.Pillar{Branch: branch}}},
		}}
		got, _ := c.tripDirection()
		assert.Equal(t, want, got)
	}
}

func TestNotableMonths(t *testing.T) {
	const work = enginev1.TenGodGroup_TEN_GOD_GROUP_GWANSEONG
	const good, neutral, caution = enginev1.LuckFlow_LUCK_FLOW_GOOD, enginev1.LuckFlow_LUCK_FLOW_NEUTRAL, enginev1.LuckFlow_LUCK_FLOW_CAUTION
	const pyeongwan, jeonggwan, jeongjae = enginev1.TenGod_TEN_GOD_PYEONGWAN, enginev1.TenGod_TEN_GOD_JEONGGWAN, enginev1.TenGod_TEN_GOD_JEONGJAE
	const helpful, plainRole, heavy = enginev1.YongsinRole_YONGSIN_ROLE_YONGSIN, enginev1.YongsinRole_YONGSIN_ROLE_NEUTRAL, enginev1.YongsinRole_YONGSIN_ROLE_GISIN
	month := func(m int32, branch enginev1.TenGod, flow enginev1.LuckFlow) *enginev1.MonthLuck {
		return &enginev1.MonthLuck{
			Start:   &enginev1.LocalDate{Year: 2027, Month: m, Day: 1},
			End:     &enginev1.LocalDate{Year: 2027, Month: m, Day: 28},
			Reading: &enginev1.LuckReading{Flow: flow, Branch: &enginev1.LuckTenGod{TenGod: branch}},
		}
	}
	kinds := func(role enginev1.YongsinRole, months ...*enginev1.MonthLuck) map[string]int {
		c := composer{reading: reading{year: &enginev1.YearLuckResponse{Months: months}}}
		out := map[string]int{}
		for _, m := range c.notableMonths(work, role) {
			out[string(m.Kind)] = int(m.Start.Month())
		}
		return out
	}
	otherTopic := []*enginev1.MonthLuck{month(2, jeongjae, good), month(3, jeongjae, caution)}
	assert.Empty(t, kinds(helpful, otherTopic...), "다른 주제의 달은 꼽지 않습니다")

	months := append(slices.Clone(otherTopic), month(4, pyeongwan, neutral), month(5, jeonggwan, good), month(6, pyeongwan, caution))
	assert.Equal(t, map[string]int{"good": 5, "caution": 6}, kinds(helpful, months...))
	assert.Equal(t, map[string]int{"busy": 6}, kinds(heavy, months...))
	assert.Equal(t, map[string]int{"good": 4}, kinds(helpful, months[2]), "좋은 달이 없으면 보통인 달")
	assert.Equal(t, map[string]int{"good": 5, "caution": 6}, kinds(plainRole, months...))
	assert.Equal(t, map[string]int{"busy": 4, "caution": 6}, kinds(plainRole, months[2], months[4]), "반갑지도 버겁지도 않으면 보통인 달은 챙길 달")
	assert.Empty(t, kinds(heavy, months[3]), "잘 풀리는 달은 챙길 달이 아닙니다")
}

func TestGroupOf(t *testing.T) {
	for tenGod, group := range map[enginev1.TenGod]enginev1.TenGodGroup{
		enginev1.TenGod_TEN_GOD_BIGYEON:   enginev1.TenGodGroup_TEN_GOD_GROUP_BIGYEOP,
		enginev1.TenGod_TEN_GOD_SANGGWAN:  enginev1.TenGodGroup_TEN_GOD_GROUP_SIKSANG,
		enginev1.TenGod_TEN_GOD_JEONGJAE:  enginev1.TenGodGroup_TEN_GOD_GROUP_JAESEONG,
		enginev1.TenGod_TEN_GOD_PYEONGWAN: enginev1.TenGodGroup_TEN_GOD_GROUP_GWANSEONG,
		enginev1.TenGod_TEN_GOD_JEONGIN:   enginev1.TenGodGroup_TEN_GOD_GROUP_INSEONG,
	} {
		assert.Equal(t, group, groupOf(tenGod))
	}
}

func TestWithLead(t *testing.T) {
	term := "용신"
	for _, tc := range []struct {
		name       string
		in         []gen.Segment
		lead, rest string
	}{
		{"조각 가운데서 끝남", []gen.Segment{{Text: "첫 문장이에요. 둘째예요."}}, "첫 문장이에요.", " 둘째예요."},
		{"조각 경계에서 끝남", []gen.Segment{{Text: "첫 문장이에요."}, {Text: " "}, {Text: "둘째예요."}}, "첫 문장이에요.", " 둘째예요."},
		{"용어를 지나서 끝남", []gen.Segment{{Text: "당신의 "}, {Text: "용신", Term: &term}, {Text: "이에요! 둘째예요."}}, "당신의 용신이에요!", " 둘째예요."},
		{"한 문장", []gen.Segment{{Text: "하나뿐이에요."}}, "하나뿐이에요.", ""},
		{"마침표 없는 제목", []gen.Segment{{Text: "말을 꺼내는 해"}}, "말을 꺼내는 해", ""},
		{"수의 점은 문장의 끝이 아님", []gen.Segment{{Text: "3.5배예요. 둘째예요."}}, "3.5배예요.", " 둘째예요."},
	} {
		t.Run(tc.name, func(t *testing.T) {
			got := withLead(tc.in)
			require.NotNil(t, got.LeadCount)
			assert.Equal(t, tc.lead, plain(gen.ReportText{Segments: got.Segments[:*got.LeadCount]}))
			assert.Equal(t, tc.rest, plain(gen.ReportText{Segments: got.Segments[*got.LeadCount:]}))
		})
	}
}
