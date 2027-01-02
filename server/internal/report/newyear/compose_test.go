package newyear

import (
	"encoding/base64"
	"encoding/json"
	"fmt"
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

// keyTexts는 문장 대신 키를 돌려주어, 어느 문장을 골랐는지 보이게 합니다. 나이별 글과 늦은 글이 모두 있는 원고입니다.
func keyTexts(_, key string, _ values) (sentence, bool) { return sentence{{Text: key}}, true }

// baseText는 기본 글만 찾습니다.
var baseText = []string{""}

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
	for example, name := range map[string]string{
		"me": "known", "mom": "unknown", "november": "known", "july": "fire", "no-good-left": "fire", "earth": "earth_adult",
		"busy": "busy", "overlap": "overlap", "sparse": "sparse", "two-tags": "two_tags",
		"same-dates": "same_dates", "before-ipchun": "before_ipchun",
	} {
		path := "../../../api/examples/new-year-report-" + example + ".json"
		raw, err := os.ReadFile(path) //nolint:gosec // 저장소에 있는 시험 자료입니다.
		require.NoError(t, err)
		var want gen.ContentReport
		require.NoError(t, json.Unmarshal(raw, &want))

		r, bornOn := loadPerson(t, name)
		got, err := compose(editions[report.NewYear2027], r, bornOn, want.CreatedAt, seedTexts(newSeedTemplates(loadSeed(t))))
		require.NoError(t, err)
		if os.Getenv("UPDATE_EXAMPLES") != "" {
			want.NewYear = &got
			updated, err := json.MarshalIndent(want, "", "  ")
			require.NoError(t, err)
			require.NoError(t, os.WriteFile(path, append(updated, '\n'), 0o600))
		}
		assert.JSONEq(t, onlyValues(t, *want.NewYear), onlyValues(t, got), example)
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
		want := "new_year_2027.month." + stem + "." + string(month.Pillar.Branch)
		if month.Flow != "neutral" {
			want += "." + string(month.Flow)
		}
		text = strings.TrimSuffix(text, " new_year.month.caution_with_day")
		assert.Equal(t, want, text, "흐름이 뚜렷한 달은 그 흐름의 글 하나입니다")
	}
}

// 늦은 글과 나이별 글은 있으면 쓰고, 없으면 기본 글로 돌아갑니다.
func TestCompose_PrefersLateThenAge(t *testing.T) {
	r, _ := loadPerson(t, "known")
	start := toDate(r.year.GetStart())
	student, adult := start.AddDate(-15, 0, 0), start.AddDate(-30, 0, 0)
	lateFrom := toDate(r.year.GetMonths()[lateMonths].GetStart())
	require.Equal(t, on2027(time.May, 6), lateFrom, "넉째 달은 입하에 시작합니다")
	title := func(bornOn, at time.Time, missing ...string) string {
		got, err := compose(editions[report.NewYear2027], r, bornOn, at, func(slot, key string, params values) (sentence, bool) {
			if slices.ContainsFunc(missing, func(suffix string) bool { return strings.HasSuffix(key, suffix) }) {
				return nil, false
			}
			return keyTexts(slot, key, params)
		})
		require.NoError(t, err)
		return strings.TrimPrefix(plain(got.Theme.Title), "new_year_2027.title."+string(got.Natal.Pillars.Day.Stem))
	}
	assert.Equal(t, ".teen", title(student, start))
	assert.Empty(t, title(student, start, ".teen"))
	assert.Empty(t, title(adult, lateFrom.AddDate(0, 0, -1)))
	assert.Equal(t, ".late", title(adult, lateFrom))
	assert.Equal(t, ".late.teen", title(student, lateFrom))
	assert.Equal(t, ".late", title(student, lateFrom, ".late.teen"))
	assert.Equal(t, ".teen", title(student, lateFrom, ".late.teen", ".late"))
}

func TestGlance(t *testing.T) {
	for _, name := range []string{"known", "unknown", "earth"} {
		r, _ := loadPerson(t, name)
		for _, at := range []time.Time{madeOn(time.February, 4), madeOn(time.July, 1), madeOn(time.November, 15), madeOn(time.January, 15).AddDate(1, 0, 0)} {
			got := composeKeys(t, name, at)
			for want, line := range map[gen.ReportMonthFlow]gen.ReportGlanceMonth{"good": got.Glance.Good, "caution": got.Glance.Caution} {
				var candidates []gen.ReportMonth
				for _, month := range got.Months {
					if month.Flow == want && !*month.Past && !isEnding(month) {
						candidates = append(candidates, month)
					}
				}
				if len(candidates) == 0 {
					assert.Nil(t, line.Start)
					assert.Nil(t, line.Periods)
					assert.Equal(t, want == "good", line.Passed != nil, "지나온 가장 좋은 달은 힘낼 때에만 있습니다")
					key := "new_year.glance.caution.none"
					if slices.ContainsFunc(got.Months, func(m gen.ReportMonth) bool { return m.Flow == want && isEnding(m) }) {
						key += ".ending"
					}
					if want == "good" {
						key = ".passed"
					}
					assert.Contains(t, plain(line.Text), key)
					continue
				}
				require.NotNil(t, line.Start)
				assert.Nil(t, line.Passed)
				i := slices.IndexFunc(candidates, func(m gen.ReportMonth) bool { return m.Start == *line.Start && m.End == *line.End })
				require.GreaterOrEqual(t, i, 0, "흐름이 맞고 끝나지 않은 달입니다")
				for _, other := range candidates {
					chosen, score := scoreOf(monthOf(r.year.GetMonths(), line.Start.Time)), scoreOf(monthOf(r.year.GetMonths(), other.Start.Time))
					assert.True(t, chosen == score || (chosen > score) == (want == "good"), "점수가 가장 뚜렷한 달입니다")
				}
			}
		}
	}
}

func isEnding(month gen.ReportMonth) bool {
	return month.DaysLeft != nil && *month.DaysLeft <= endingDays
}

// 잇따르는 달은 한 덩이로 묶습니다.
func TestSimilarMonths(t *testing.T) {
	const yongsin, huisin, neutral, gisin = enginev1.YongsinRole_YONGSIN_ROLE_YONGSIN, enginev1.YongsinRole_YONGSIN_ROLE_HUISIN, enginev1.YongsinRole_YONGSIN_ROLE_NEUTRAL, enginev1.YongsinRole_YONGSIN_ROLE_GISIN
	month := func(m time.Month, stem, branch enginev1.YongsinRole) *enginev1.MonthLuck {
		start := on2027(m, 1)
		toProto := func(d time.Time) *enginev1.LocalDate {
			return &enginev1.LocalDate{Year: int32(d.Year()), Month: int32(d.Month()), Day: int32(d.Day())} //nolint:gosec // 달력의 수입니다.
		}
		return &enginev1.MonthLuck{
			Start: toProto(start), End: toProto(start.AddDate(0, 1, -1)),
			Reading: &enginev1.LuckReading{Stem: &enginev1.LuckTenGod{Role: stem}, Branch: &enginev1.LuckTenGod{Role: branch}},
		}
	}
	monthsOf := func(months []*enginev1.MonthLuck) []int32 {
		var out []int32
		for _, m := range months {
			out = append(out, m.GetStart().GetMonth())
		}
		return out
	}
	best, near, far := month(time.July, yongsin, huisin), month(time.June, yongsin, neutral), month(time.March, yongsin, gisin)
	assert.Equal(t, []int32{7, 6}, monthsOf(similarMonths([]*enginev1.MonthLuck{best, near, far})), "첫째가 혼자면 1점 아래까지입니다")
	tied := month(time.October, huisin, yongsin)
	assert.Equal(t, []int32{7, 10}, monthsOf(similarMonths([]*enginev1.MonthLuck{best, tied, near})), "점수가 같은 달이 있으면 그 달들뿐입니다")
	assert.Equal(t, []int32{7}, monthsOf(similarMonths([]*enginev1.MonthLuck{best, far})))

	periods := periodsOf([]*enginev1.MonthLuck{near, best, tied})
	require.Len(t, periods, 2, "잇따르는 두 달은 한 덩이입니다")
	assert.Equal(t, "2027-06-01", periods[0].Start.String())
	assert.Equal(t, "2027-07-31", periods[0].End.String())
}

// 점수가 같은 조심할 달은 떨어져 있어도 함께 담고, 이어진 달은 점수가 달라도 담습니다.
func TestCautionRuns(t *testing.T) {
	const yongsin, neutral, gisin = enginev1.YongsinRole_YONGSIN_ROLE_YONGSIN, enginev1.YongsinRole_YONGSIN_ROLE_NEUTRAL, enginev1.YongsinRole_YONGSIN_ROLE_GISIN
	month := func(stem, branch enginev1.YongsinRole, flow enginev1.LuckFlow) *enginev1.MonthLuck {
		return &enginev1.MonthLuck{Reading: &enginev1.LuckReading{
			Flow: flow, Stem: &enginev1.LuckTenGod{Role: stem}, Branch: &enginev1.LuckTenGod{Role: branch},
		}}
	}
	const caution = enginev1.LuckFlow_LUCK_FLOW_CAUTION
	good := month(yongsin, yongsin, enginev1.LuckFlow_LUCK_FLOW_GOOD)
	hard, harder := month(neutral, gisin, caution), month(gisin, gisin, caution)
	months := []*enginev1.MonthLuck{hard, good, hard, harder, good, harder}
	assert.Equal(t, [][]*enginev1.MonthLuck{months[2:4], months[5:]}, cautionRuns(months, scoreOf(harder)))
	assert.Equal(t, [][]*enginev1.MonthLuck{months[:1], months[2:3]}, cautionRuns(months[:3], scoreOf(hard)), "떨어진 두 달의 점수가 같습니다")

	for want, run := range map[string][]*enginev1.MonthLuck{
		"": {hard}, "run.two": {hard, harder}, "run.two.tied": {hard, month(gisin, neutral, caution)}, "run.three": {hard, harder, hard},
	} {
		hardest := run[0]
		if want == "run.two" || want == "run.three" {
			hardest = harder
		}
		assert.Equal(t, want, cautionLead(hardest, run))
	}
}

// 이레가 남은 달은 앞일로 권하지 않고, 여드레가 남으면 권합니다.
func TestMonthsAhead_SkipsTheEndingMonth(t *testing.T) {
	r, _ := loadPerson(t, "known")
	months := r.year.GetMonths()
	end := toDate(months[4].GetEnd())
	require.Equal(t, on2027(time.July, 7), end)
	assert.Same(t, months[5], monthsAhead(months, end.AddDate(0, 0, -6))[0])
	assert.Same(t, months[4], monthsAhead(months, end.AddDate(0, 0, -7))[0])
	assert.Empty(t, monthsAhead(months, toDate(months[11].GetEnd())))

	ending := composeKeys(t, "known", madeOn(time.July, 1))
	assert.Equal(t, 7, *ending.Months[4].DaysLeft)
	assert.Nil(t, ending.Months[5].DaysLeft)
	assert.Nil(t, composeKeys(t, "known", madeOn(time.February, 4)).Months[0].DaysLeft, "막 시작한 달은 남은 날을 따로 말하지 않습니다")
}

// 이미 끝난 달을 표시하고, 달력의 수는 만드는 날부터 셉니다.
func TestCompose_LateReportMarksThePast(t *testing.T) {
	early, late := composeKeys(t, "known", madeOn(time.February, 4)), composeKeys(t, "known", madeOn(time.November, 15))
	for i, month := range late.Months {
		assert.False(t, *early.Months[i].Past)
		assert.Equal(t, month.End.Before(on2027(time.November, 15)), *month.Past)
		if *month.Past {
			assert.Nil(t, month.Meeting, "끝난 달에는 만남을 내지 않습니다")
			assert.Contains(t, plain(month.Text), "new_year_2027.month_past."+string(late.Natal.Pillars.Day.Stem)+"."+string(month.Pillar.Branch))
			continue
		}
		assert.Equal(t, early.Months[i].Meeting, month.Meeting, "남은 달의 만남은 만드는 날에 따라 달라지지 않습니다")
	}
	sum := func(r gen.NewYearReport) int {
		counts := r.Calendar.Counts
		return counts.VeryGood + counts.Good + counts.Neutral + counts.Caution
	}
	assert.Equal(t, 366, sum(early))
	assert.Equal(t, "2027-02-04", early.Calendar.CountsFrom.String())
	assert.Equal(t, 82, sum(late), "11월 15일부터 2월 4일까지")
	assert.Equal(t, "2027-11-15", late.Calendar.CountsFrom.String())
	assert.Equal(t, "new_year.calendar.left.late", plain(late.Calendar.Text))
	assert.Len(t, late.Calendar.Days, 366)
}

// 나눈 글이 없으면 나이까지 맞는, 나누지 않은 글로 돌아갑니다.
func TestTopicText_FallsBackToTheAge(t *testing.T) {
	const key = "new_year.topic.work.neutral.plain"
	written := []string{key, key + ".teen", key + ".none", key + ".none.teen"}
	c := &composer{variants: []string{".teen", ""}, texts: func(_, key string, _ values) (sentence, bool) {
		return sentence{{Text: key}}, slices.Contains(written, key)
	}}
	assert.Equal(t, key+".none.teen", plain(c.text(c.topicText("work", key, 0))))
	assert.Equal(t, key+".teen", plain(c.text(c.topicText("work", key, 1))))
	assert.Equal(t, key+".teen", plain(c.text(c.topicText("rest", key, 0))), "쉼은 나누지 않습니다")
	require.NoError(t, c.err)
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
}

// 특별한 날은 그해 안에서 먼저 고르고, 하나도 없을 때만 풀이의 끝(이듬해 입춘)까지 봅니다.
func TestSpecialDays_NextYearOnlyWhenNoneIsLeft(t *testing.T) {
	r, _ := loadPerson(t, "known")
	days := toDays(r, edition{})
	last := func(madeOn time.Time) string {
		left := withinYear(daysLeft(days, madeOn), 2027)
		assert.Equal(t, madeOn, left[0].date)
		return left[len(left)-1].date.Format(time.DateOnly)
	}
	newYear := on2027(time.December, 31).AddDate(0, 0, 1)
	assert.Equal(t, "2027-12-31", last(on2027(time.February, 4)))
	assert.Equal(t, "2027-12-31", last(on2027(time.December, 31)))
	assert.Equal(t, "2028-02-04", last(newYear))
	assert.Empty(t, daysLeft(days, newYear.AddDate(0, 0, 35)))

	// 12월 30일(목)과 31일(금)만 남아 여행 갈 주말도, 달력에서 좋은 날도 없습니다.
	c := &composer{edition: editions[report.NewYear2027], reading: r, texts: keyTexts, variants: baseText}
	made := c.specialDays(daysLeft(days, on2027(time.December, 30)), nil)
	require.NotNil(t, made.Best)
	require.NotNil(t, made.Trip)
	assert.Equal(t, 2028, made.Best.Date.Year(), "무난한 날을 최고의 날로 권하지 않습니다")
	assert.Equal(t, 2028, made.Trip.End.Year())
	afterNewYear := c.specialDays(daysLeft(days, newYear), nil)
	require.NotNil(t, afterNewYear.Best)
	assert.Equal(t, 2028, afterNewYear.Best.Date.Year())
	assert.Equal(t, gen.ReportSpecialDays{}, c.specialDays(nil, nil))
}

func TestCompose_MissingTextIsError(t *testing.T) {
	r, bornOn := loadPerson(t, "known")
	_, err := compose(editions[report.NewYear2027], r, bornOn, bornOn, func(slot, key string, params values) (sentence, bool) {
		return nil, key != "new_year.calendar"
	})
	require.ErrorContains(t, err, "new_year.calendar")
}

func TestWrap(t *testing.T) {
	r, _ := loadPerson(t, "known")
	c := &composer{edition: editions[report.NewYear2027], reading: r, variants: baseText, madeOn: on2027(time.May, 6), texts: func(_, key string, params values) (sentence, bool) {
		name := strings.TrimPrefix(key, "new_year.wrap_dates.")
		switch {
		case strings.Contains(name, "wrap_open"), strings.Contains(name, "wrap_close"):
		case name == "best":
			name += params["best_date"].Text
		case strings.HasSuffix(name, ".some"):
			name += params["periods"].Text
		case strings.HasSuffix(name, ".some_now"):
			name += params["end_date"].Text + " 다음 " + params["periods"].Text
		default:
			name += params["start_date"].Text + "~" + params["end_date"].Text
		}
		return sentence{{Text: name}}, true
	}}
	during := func(months int, starts ...time.Time) gen.ReportGlanceMonth {
		var periods []gen.ReportPeriod
		for _, start := range starts {
			periods = append(periods, gen.ReportPeriod{Start: openapi_types.Date{Time: start}, End: openapi_types.Date{Time: start.AddDate(0, 0, 30*months)}})
		}
		return gen.ReportGlanceMonth{Periods: &periods}
	}
	month := func(start time.Time) gen.ReportGlanceMonth { return during(1, start) }
	wrap := func(good, caution gen.ReportGlanceMonth, best *gen.ReportBestDay) string {
		text := plain(c.wrap(gen.NewYearReport{Glance: &gen.ReportGlance{Good: good, Caution: caution}, SpecialDays: gen.ReportSpecialDays{Best: best}}))
		text = strings.TrimPrefix(text, "new_year_2027.wrap_open."+c.dayStem()+" ")
		return strings.TrimSpace(strings.TrimSuffix(text, "new_year_2027.wrap_close."+c.dayStem()+"."+c.tone()))
	}
	none, best := gen.ReportGlanceMonth{}, &gen.ReportBestDay{Date: openapi_types.Date{Time: on2027(time.November, 8)}}
	nextYear := on2027(time.December, 31).AddDate(0, 0, 6)
	assert.Equal(t, "good6월 6일~7월 6일 caution12월 7일~2028년 1월 6일 best11월 8일", wrap(month(on2027(time.June, 6)), month(on2027(time.December, 7)), best))
	assert.Equal(t, "good_now5월 5일~6월 4일 caution2028년 1월 6일~2028년 2월 5일", wrap(month(on2027(time.May, 5)), month(nextYear), nil))
	assert.Equal(t, "good5월 6일~6월 5일", wrap(month(on2027(time.May, 6)), none, nil), "오늘 시작하는 달은 날짜로 말합니다")
	assert.Equal(t, "caution_now4월 5일~5월 5일 best11월 8일", wrap(none, month(on2027(time.April, 5)), best))
	assert.Equal(t, "good.span6월 6일~8월 5일 caution.span_now5월 5일~7월 4일", wrap(during(2, on2027(time.June, 6)), during(2, on2027(time.May, 5)), nil), "이어진 달은 끝나는 날까지 말합니다")
	assert.Equal(t, "good.some6월 6일~7월 6일, 2028년 1월 6일~2월 5일 caution.some_now6월 4일 다음 7월 8일~8월 7일",
		wrap(during(1, on2027(time.June, 6), nextYear), during(1, on2027(time.May, 5), on2027(time.July, 8)), nil), "떨어진 때는 시작과 끝을 모두 말합니다")
	assert.Empty(t, wrap(none, none, nil))
}

func TestBestReasons(t *testing.T) {
	const cheondeok, woldeok = enginev1.DayVirtue_DAY_VIRTUE_CHEONDEOK_DAY, enginev1.DayVirtue_DAY_VIRTUE_WOLDEOK_DAY
	c := &composer{edition: editions[report.NewYear2027], texts: keyTexts, variants: baseText}
	bestOn := on2027(time.December, 31)
	reasons := func(kind enginev1.DayKind, virtues ...enginev1.DayVirtue) string {
		best := bestChoice{day: day{date: bestOn, engine: &enginev1.MonthDay{DayVirtues: virtues}, kind: kind, virtues: len(virtues)}, pick: "month"}
		return strings.ReplaceAll(plain(c.text(c.bestReasons(best)...)), "new_year.day.best_reason.", "")
	}
	assert.Equal(t, "yongsin_day virtue.both pick.month", reasons(enginev1.DayKind_DAY_KIND_YONGSIN_DAY, cheondeok, woldeok))
	assert.Equal(t, "yongsin_day virtue.cheondeok pick.month", reasons(enginev1.DayKind_DAY_KIND_YONGSIN_DAY, cheondeok))
	assert.Equal(t, "gwiin_day virtue.woldeok pick.month", reasons(enginev1.DayKind_DAY_KIND_GWIIN_DAY, woldeok))
	assert.Equal(t, "gwiin_day pick.month", reasons(enginev1.DayKind_DAY_KIND_GWIIN_DAY))
	assert.Empty(t, reasons(enginev1.DayKind_DAY_KIND_ORDINARY_DAY, cheondeok))

	bestOn = bestOn.AddDate(0, 0, 1)
	assert.Equal(t, "yongsin_day virtue.cheondeok", reasons(enginev1.DayKind_DAY_KIND_YONGSIN_DAY, cheondeok), "이듬해의 날은 연말까지의 날과 견주지 않습니다")
}

// 조심할 달에 든 좋은 날이면 왜 괜찮은지 말합니다.
func TestSameNameText_CautionMonth(t *testing.T) {
	compose := func(flow enginev1.LuckFlow, level enginev1.LuckLevel, name gen.LuckLevel) string {
		c := &composer{edition: editions[report.NewYear2027], texts: keyTexts, variants: baseText, reading: reading{year: &enginev1.YearLuckResponse{
			Months: []*enginev1.MonthLuck{{Start: &enginev1.LocalDate{Year: 2027, Month: 7, Day: 8}, Reading: &enginev1.LuckReading{Flow: flow}}},
		}}}
		return plain(c.sameNameText(day{date: on2027(time.July, 27), level: level}, name))
	}
	const said = "new_year_2027.day.jeongmi new_year.day.same_name."
	caution, open := enginev1.LuckFlow_LUCK_FLOW_CAUTION, enginev1.LuckFlow_LUCK_FLOW_GOOD
	good, neutral := enginev1.LuckLevel_LUCK_LEVEL_GOOD, enginev1.LuckLevel_LUCK_LEVEL_NEUTRAL
	assert.Equal(t, said+"good new_year.day.note.same_name", compose(caution, good, "good"))
	assert.Equal(t, said+"good", compose(open, good, "good"))
	assert.Equal(t, said+"neutral.caution_month", compose(caution, neutral, "neutral"), "평소처럼 지내라고 하지 않습니다")
	assert.Equal(t, said+"neutral", compose(open, neutral, "neutral"))
	assert.Equal(t, said+"caution", compose(caution, enginev1.LuckLevel_LUCK_LEVEL_CAUTION, "caution"))
}

// 입춘 전이나 설 전에 태어난 사람에게만 사주의 해를 알려 줍니다.
func TestNatal_YearNote(t *testing.T) {
	note := func(name string, beforeLunarNewYear bool) string {
		r, bornOn := loadPerson(t, name)
		r.beforeLunarNewYear = beforeLunarNewYear
		said := ""
		texts := func(_, key string, params values) (sentence, bool) {
			if key == "new_year.natal.year_note" {
				said = params["year"].Text
			}
			return sentence{{Text: key}}, true
		}
		got, err := compose(editions[report.NewYear2027], r, bornOn, madeOn(time.February, 4), texts)
		require.NoError(t, err)
		assert.Equal(t, said != "", got.Natal.YearNote != nil)
		return said
	}
	assert.Equal(t, "2001", note("before_ipchun", true), "2002년 1월생의 사주의 해는 2001년입니다")
	assert.Equal(t, "2001", note("before_ipchun", false), "설이 입춘보다 일러도 사주의 해는 앞 해입니다")
	assert.Equal(t, "1997", note("known", true), "입춘과 설 사이면 생일의 해입니다")
	assert.Empty(t, note("known", false))
}

// 떨어진 조심할 때는 때마다 글이 하나씩 있고, 이어진 때는 지금처럼 한 덩이입니다.
func TestGlanceCaution_EveryPeriodHasText(t *testing.T) {
	apart := composeKeys(t, "before_ipchun", madeOn(time.February, 4)).Glance.Caution
	require.Len(t, *apart.Periods, 2)
	require.NotNil(t, apart.Similar)
	assert.Equal(t, "new_year.glance.caution.similar.two", plain(apart.Similar.Text))
	require.Len(t, apart.Similar.Months, 1)
	other := apart.Similar.Months[0]
	assert.NotEqual(t, *apart.Start, other.Start)
	for _, text := range []gen.ReportText{apart.Text, other.Text} {
		assert.Contains(t, plain(text), "new_year_2027.glance.gap.")
	}

	assert.Nil(t, composeKeys(t, "same_dates", madeOn(time.February, 4)).Glance.Caution.Similar)
}

// 역마가 드는 날이 없는 여행에는 역마를 말하지 않습니다.
func TestTripReason(t *testing.T) {
	c := &composer{texts: keyTexts, variants: baseText}
	assert.Equal(t, "new_year.day.trip_reason.yeokma", plain(c.text(c.tripReason([]day{{}, {travel: true}}))))
	assert.Equal(t, "new_year.day.trip_reason.plain", plain(c.text(c.tripReason([]day{{}, {}}))))
}

func TestBestText(t *testing.T) {
	r, _ := loadPerson(t, "known")
	c := &composer{edition: editions[report.NewYear2027], reading: r, bornOn: on2027(time.May, 1).AddDate(-30, 0, 0), texts: keyTexts, variants: baseText}
	text := func(month time.Month, dayOfMonth int, trip ...day) string {
		text := strings.ReplaceAll(plain(c.bestText(bestChoice{day: day{date: on2027(month, dayOfMonth)}}, trip)), "new_year.day.best.", "")
		return strings.ReplaceAll(text, "new_year_2027.best_use."+c.dayStem(), "link")
	}
	assert.Equal(t, "weekday link", text(time.March, 2))
	assert.Equal(t, "weekend link", text(time.March, 6))
	assert.Equal(t, "holiday link", text(time.March, 1), "평일인 공휴일")
	assert.Equal(t, "weekday link", text(time.July, 26), "어른에게는 방학이 없습니다")
	assert.Equal(t, "trip", text(time.March, 6, day{date: on2027(time.March, 5)}, day{date: on2027(time.March, 6)}), "여행이 요일보다 먼저")
	assert.Equal(t, "weekend link", text(time.March, 6, day{date: on2027(time.March, 7)}))

	reasoned := bestChoice{day: day{date: on2027(time.March, 2), kind: enginev1.DayKind_DAY_KIND_YONGSIN_DAY, virtues: 1}, pick: "early"}
	assert.Equal(t, "new_year.day.best.weekday new_year.day.best_reason.yongsin_day new_year.day.best_reason.virtue.woldeok new_year.day.best_reason.pick.early new_year_2027.best_use."+c.dayStem(), plain(c.bestText(reasoned, nil)), "할 일, 까닭, 올해의 이름을 따르는 일의 차례")
	reasoned.kind = enginev1.DayKind_DAY_KIND_GWIIN_DAY
	assert.Equal(t, "new_year.day.best.weekday new_year.day.best_reason.gwiin_day new_year.day.best_reason.virtue.woldeok new_year.day.best_reason.pick.early new_year.day.best_use.gwiin", plain(c.bestText(reasoned, nil)), "귀인의 날에는 올해의 이름 대신 귀인을 따르는 일")
	assert.NotContains(t, plain(c.bestText(reasoned, []day{reasoned.day})), "best_use", "여행과 겹치면 할 일을 더 잇지 않습니다")

	c.bornOn = on2027(time.May, 1).AddDate(-14, 0, 0)
	assert.Equal(t, "school_break link", text(time.July, 26))
	assert.Equal(t, "weekday link", text(time.July, 16))
	assert.Equal(t, "weekend link", text(time.July, 25), "방학에도 주말은 주말입니다")
}

// 주말과 겹친 공휴일은 이미 쉬는 날이라 표에 넣지 않습니다.
func TestEditions_HolidaysAreWeekdays(t *testing.T) {
	for id, e := range editions {
		for _, holiday := range e.holidays {
			assert.True(t, e.year == holiday.date.Year() || holiday.date.Before(time.Date(e.year+1, time.February, 4, 0, 0, 0, 0, time.UTC)), id)
			assert.NotContains(t, []time.Weekday{time.Saturday, time.Sunday}, holiday.date.Weekday(), holiday.name)
			assert.NotEmpty(t, holiday.name)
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
	left := promiseDays(days, hard)
	assert.Equal(t, []day{days[0], days[3]}, left)
	all := promiseDays(days, nil)
	assert.Len(t, all, 4)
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
		out := map[string]int{}
		for _, m := range (&composer{}).notableMonths(months, work, role) {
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

	clearer := month(9, jeonggwan, good)
	clearer.Reading.Stem = &enginev1.LuckTenGod{Role: helpful}
	assert.Equal(t, map[string]int{"good": 9}, kinds(helpful, months[3], clearer), "좋은 달이 여럿이면 가장 뚜렷한 달")
	assert.Equal(t, map[string]int{"good": 5}, kinds(helpful, months[3], month(10, pyeongwan, good)), "똑같이 뚜렷하면 이른 달")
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

// 남은 달의 머리글과 지나온 달을 묶는 글은 때와 남은 달의 흐름을 따릅니다.
func TestMonthsAheadAndPastText(t *testing.T) {
	r, _ := loadPerson(t, "known")
	stem := enumName(r.chart.GetPillars().GetDay().GetStem())
	texts := func(at time.Time) (ahead, past string) {
		c := &composer{edition: editions[report.NewYear2027], reading: r, texts: keyTexts, variants: baseText, madeOn: dayOf(at)}
		if text := c.monthsAheadText(); text != nil {
			ahead = strings.TrimPrefix(plain(*text), "new_year_2027.ahead."+stem+".")
		}
		if text := c.monthsPastText(); text != nil {
			past = strings.TrimPrefix(plain(*text), "new_year_2027.past."+stem+".")
		}
		require.NoError(t, c.err)
		return ahead, past
	}
	// 용신이 수인 사람: 좋은 달은 2, 3, 11, 12월, 조심할 달은 4, 7월에 시작합니다.
	for _, tt := range []struct {
		at          time.Time
		ahead, past string
	}{
		{madeOn(time.March, 5), "", ""},
		{madeOn(time.March, 6), "late.mixed", ""},
		{madeOn(time.May, 5), "late.mixed", ""},
		{madeOn(time.May, 6), "late.mixed", "mixed"},
		{madeOn(time.August, 1), "late.good", "mixed"},
		{madeOn(time.November, 8), "last.good", "mixed"},
		{madeOn(time.January, 28).AddDate(1, 0, 0), "last.plain", "mixed"},
		{madeOn(time.January, 29).AddDate(1, 0, 0), "", "mixed"},
	} {
		ahead, past := texts(tt.at)
		assert.Equal(t, tt.ahead, ahead, tt.at)
		assert.Equal(t, tt.past, past, tt.at)
	}
}

func TestCompose_EndingMonth(t *testing.T) {
	got := composeKeys(t, "known", madeOn(time.July, 1))
	assert.Contains(t, plain(got.Months[4].Text), "new_year.month_ending.")
	assert.Nil(t, got.Months[4].Meeting)
	assert.False(t, *got.Months[4].Past)
}

func TestSimilarText(t *testing.T) {
	c := &composer{texts: keyTexts, variants: baseText}
	for count, want := range map[int]string{2: "two", 3: "three", 4: "more", 6: "more"} {
		assert.Equal(t, "new_year.glance.good.similar."+want, plain(c.similarText(count)))
	}
}

// 조심할 달에 든다는 한마디는 처음 드는 것에만 붙고, 1월 1일의 한마디는 약속의 날에 붙습니다.
func TestAddRestNote(t *testing.T) {
	c := &composer{texts: keyTexts, variants: baseText}
	month := func(m time.Month, flow gen.ReportMonthFlow) gen.ReportMonth {
		start := on2027(m, 1)
		return gen.ReportMonth{
			Start: openapi_types.Date{Time: start}, End: openapi_types.Date{Time: start.AddDate(0, 1, -1)}, Flow: flow, Past: ptr(false),
			Text: c.text(sentence{{Text: "달 글."}}),
		}
	}
	on := func(m time.Month) []openapi_types.Date { return []openapi_types.Date{{Time: on2027(m, 10)}} }
	r := gen.NewYearReport{
		Months: []gen.ReportMonth{month(time.March, "good"), month(time.April, "caution"), month(time.May, "caution"), month(time.June, "caution")},
		Tags:   &[]gen.ReportTag{{Kind: "samhap", Dates: append(on(time.March), append(on(time.May), on(time.June)...)...)}, {Kind: "inseong_day", Dates: on(time.April)}},
	}
	c.addRestNote(&r)
	for i, want := range []string{"달 글.", "달 글.", "달 글. new_year.month.caution_with_day", "달 글."} {
		assert.Equal(t, want, plain(r.Months[i].Text))
	}
	assert.Equal(t, 1, *r.Months[2].Text.LeadCount)
}

func TestAddPromiseNote(t *testing.T) {
	c := &composer{texts: keyTexts, variants: baseText}
	noteOf := func(dates ...openapi_types.Date) *gen.ReportDayNote {
		r := gen.NewYearReport{SpecialDays: gen.ReportSpecialDays{Promise: &gen.ReportPromiseDays{Dates: dates}}}
		c.addPromiseNote(&r)
		return r.SpecialDays.Promise.Note
	}
	september := openapi_types.Date{Time: on2027(time.September, 9)}
	nextNewYear := openapi_types.Date{Time: on2027(time.January, 1).AddDate(1, 0, 0)}

	assert.Nil(t, noteOf(september))
	assert.Equal(t, "new_year.day.note.new_year_day", plain(*noteOf(september, nextNewYear)))
	c.addPromiseNote(&gen.NewYearReport{})
	require.NoError(t, c.err)
}

// 화면과 파일은 드는 날을 몇이든 모두 적습니다. 고른 날이 아닌 날이 조심할 달에 들어도 잇고, 날끼리 붙어 있어도 잇습니다(AQ12-R3).
func TestAddRestNote_SeesAllDates(t *testing.T) {
	c := &composer{texts: keyTexts, variants: baseText}
	on := func(m time.Month, d int) openapi_types.Date { return openapi_types.Date{Time: on2027(m, d)} }
	text := func(all ...openapi_types.Date) string {
		r := gen.NewYearReport{
			Months: []gen.ReportMonth{{Start: on(time.May, 1), End: on(time.May, 31), Flow: "caution", Past: ptr(false), Text: c.text(sentence{{Text: "달 글."}})}},
			Tags:   &[]gen.ReportTag{{Kind: "samhap", Dates: []openapi_types.Date{on(time.March, 10)}, AllDates: &all}},
		}
		c.addRestNote(&r)
		return plain(r.Months[0].Text)
	}
	inMarch := []openapi_types.Date{on(time.March, 10), on(time.March, 12), on(time.March, 14), on(time.March, 16), on(time.March, 18)}
	assert.Equal(t, "달 글.", text(inMarch...))
	assert.Equal(t, "달 글. new_year.month.caution_with_day", text(append(inMarch, on(time.May, 10))...), "여섯부터도 모두 봅니다")
	assert.Equal(t, "달 글. new_year.month.caution_with_day", text(on(time.May, 10), on(time.May, 11)), "붙어 있어도 잇습니다")
}

// 가장 힘이 붙는 때가 오늘이나 앞으로 시작할 때만 그때를 권합니다(AQ14-R2).
func TestWhenText(t *testing.T) {
	r, _ := loadPerson(t, "known")
	c := &composer{edition: editions[report.NewYear2027], reading: r, variants: baseText, madeOn: on2027(time.May, 6), texts: func(_, key string, params values) (sentence, bool) {
		return sentence{{Text: key + " " + params["month_date"].Text}}, true
	}}
	startingOn := func(starts ...time.Time) gen.ReportGlanceMonth {
		var periods []gen.ReportPeriod
		for _, start := range starts {
			periods = append(periods, gen.ReportPeriod{Start: openapi_types.Date{Time: start}})
		}
		return gen.ReportGlanceMonth{Periods: &periods}
	}
	key := "new_year_2027.when." + c.dayStem()
	assert.Equal(t, key+" 8월 8일", plain(c.text(c.whenText(startingOn(on2027(time.August, 8))))))
	assert.Equal(t, key+" 5월 6일", plain(c.text(c.whenText(startingOn(on2027(time.May, 6))))))
	assert.Equal(t, key+" 8월 8일", plain(c.text(c.whenText(startingOn(on2027(time.May, 5), on2027(time.August, 8), on2027(time.October, 8))))), "아직 시작하지 않은 첫 때")
	assert.Empty(t, c.whenText(startingOn(on2027(time.May, 5))), "이미 시작한 때")
	assert.Empty(t, c.whenText(gen.ReportGlanceMonth{}), "남은 달에 좋은 달이 없는 사람")
}

// 새 문장이 아직 없는 원고에서도 지금 글로 리포트를 만듭니다.
func TestCompose_WithoutOptionalTexts(t *testing.T) {
	optional := []string{"new_year_2027.when.", "new_year_2027.work_link.", "new_year_2027.best_use.", "new_year.calendar.good_in_caution", "new_year.day.best_reason.virtue.", "new_year.day.best_reason.pick.", "new_year.day.best_use."}
	r, bornOn := loadPerson(t, "known")
	_, err := compose(editions[report.NewYear2027], r, bornOn, madeOn(time.February, 4), func(_, key string, _ values) (sentence, bool) {
		missing := slices.ContainsFunc(optional, func(prefix string) bool { return strings.HasPrefix(key, prefix) })
		return sentence{{Text: key}}, !missing
	})
	require.NoError(t, err)
}

// 정해진 자리에 문장이 들어갑니다(AQ14-R2).
func TestCompose_LinksTheYearTitle(t *testing.T) {
	r, _ := loadPerson(t, "known")
	stem := (&composer{reading: r}).dayStem()
	got := composeKeys(t, "known", madeOn(time.February, 4))
	assert.Contains(t, plain(got.Theme.Paragraphs[0]), "new_year_2027.when."+stem)
	assert.True(t, strings.HasPrefix(plain(got.Topics[0].Paragraphs[0]), "new_year_2027.work_link."+stem), plain(got.Topics[0].Paragraphs[0]))
	assert.Contains(t, plain(got.Calendar.Text), "new_year.calendar.good_in_caution")
}

// 최고의 날을 고른 기준은 실제로 고르는 차례에서 나오고, 수는 그 기준을 보기 직전까지 같았던 날입니다(AQ14-R7).
func TestBestDay_SaysWhatDecided(t *testing.T) {
	good := func(dayOfMonth, score, virtues, monthScore int, noble bool) day {
		return day{date: on2027(time.March, dayOfMonth), level: enginev1.LuckLevel_LUCK_LEVEL_GOOD, score: score, virtues: virtues, monthScore: monthScore, noble: noble}
	}
	sameName := func(dayOfMonth, score, virtues, monthScore int, noble bool) day {
		d := good(dayOfMonth, score, virtues, monthScore, noble)
		d.sameName = true
		return d
	}
	caution := day{date: on2027(time.March, 1), level: enginev1.LuckLevel_LUCK_LEVEL_CAUTION, caution: true, score: 3, virtues: 2}
	for _, tt := range []struct {
		pick string
		tied int
		day  int
		days []day
	}{
		{"score", 2, 3, []day{good(2, 2, 2, 3, true), good(3, 3, 0, 0, false)}},
		{"virtue", 2, 4, []day{good(2, 2, 2, 3, true), good(3, 3, 1, 3, true), good(4, 3, 2, 0, false)}},
		{"month", 2, 4, []day{good(2, 3, 1, 3, true), good(3, 3, 2, -1, true), good(4, 3, 2, 0, false)}},
		{"gwiin", 2, 4, []day{good(2, 3, 2, 0, false), good(3, 3, 2, -1, true), good(4, 3, 2, 0, true)}},
		{"early", 3, 2, []day{good(4, 3, 2, 0, true), good(2, 3, 2, 0, true), good(3, 3, 2, 0, true)}},
		{"score", 1, 5, []day{good(5, 2, 0, 0, false)}},
		// 권하지 않는 날도 똑같이 좋으면 함께 세고, 그날 때문에 까닭이 참이 아니면 말하지 않습니다.
		{"month", 3, 4, []day{good(4, 3, 1, 2, true), good(5, 3, 1, 0, true), sameName(6, 3, 1, 0, true)}},
		{"", 0, 4, []day{good(4, 3, 1, 2, true), good(5, 3, 1, 0, true), sameName(6, 3, 1, 3, true)}},
		{"early", 2, 4, []day{good(4, 3, 1, 2, true), sameName(6, 3, 1, 2, true)}},
		{"", 0, 4, []day{good(4, 3, 1, 2, true), sameName(3, 3, 1, 2, true)}},
	} {
		best, ok := bestDay(append(tt.days, caution))
		require.True(t, ok)
		assert.Equal(t, tt.day, best.date.Day(), tt.pick)
		assert.Equal(t, tt.pick, best.pick)
		assert.Equal(t, tt.tied, best.tied, tt.pick)
	}
}

// pickProblems는 최고의 날의 까닭이 달력의 날들과 맞는지 고르는 코드와 따로 셉니다. 어긋나면 그 까닭을 돌려줍니다.
func pickProblems(days []day, best bestChoice) []string {
	sameScore, sameVirtues, sameMonth, allSame := 0, 0, 0, 0
	moreVirtues, betterMonth, otherNoble, earlier := false, false, false, false
	for _, d := range days {
		if d.level != enginev1.LuckLevel_LUCK_LEVEL_GOOD && d.level != enginev1.LuckLevel_LUCK_LEVEL_VERY_GOOD || d.score != best.score {
			continue
		}
		isOther := !d.date.Equal(best.date)
		sameScore++
		moreVirtues = moreVirtues || isOther && d.virtues >= best.virtues
		if d.virtues != best.virtues {
			continue
		}
		sameVirtues++
		betterMonth = betterMonth || isOther && d.monthScore >= best.monthScore
		if d.monthScore != best.monthScore {
			continue
		}
		sameMonth++
		otherNoble = otherNoble || isOther && d.noble
		if d.noble == best.noble {
			allSame++
			earlier = earlier || d.date.Before(best.date)
		}
	}
	isTrue, want := false, 0
	switch best.pick {
	case "":
		return nil
	case "score":
		return problemIf(sameScore != 1, "이날 하루뿐이 아님")
	case "virtue":
		isTrue, want = !moreVirtues, sameScore
	case "month":
		isTrue, want = !betterMonth, sameVirtues
	case "gwiin":
		isTrue, want = best.noble && !otherNoble, sameMonth
	case "early":
		isTrue, want = !earlier && allSame > 1, allSame
	}
	return problemIf(!isTrue || best.tied != want, fmt.Sprintf("%s의 까닭이 참이 아님(%d일, 센 것은 %d일)", best.pick, best.tied, want))
}

func problemIf(isWrong bool, problem string) []string {
	if isWrong {
		return []string{problem}
	}
	return nil
}

func TestBestDay_ReasonIsTrue(t *testing.T) {
	for _, name := range []string{"known", "unknown", "fire", "earth_adult", "busy", "overlap", "sparse", "two_tags", "same_dates", "before_ipchun"} {
		r, _ := loadPerson(t, name)
		for _, at := range madeOnDays {
			assert.Empty(t, bestDayProblems(r, at), "%s %s", name, at.Format(time.DateOnly))
		}
	}
}

func bestDayProblems(r reading, at time.Time) []string {
	e := editions[report.NewYear2027]
	left := withinYear(daysLeft(toDays(r, e), dayOf(at)), e.year)
	best, ok := bestDay(left)
	if !ok {
		return nil
	}
	return pickProblems(left, best)
}
