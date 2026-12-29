package newyear

import (
	"encoding/base64"
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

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

func plain(text gen.RenderedText) string {
	var out strings.Builder
	for _, s := range text.Segments {
		out.WriteString(s.Text)
	}
	return out.String()
}

func plains(texts []gen.RenderedText) []string {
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

// 계약의 견본 응답과 같은 사람을 넣으면 문장과 희소성, 만남을 뺀 값이 모두 같습니다.
func TestCompose_MatchesContractExamples(t *testing.T) {
	for name, example := range map[string]string{"known": "me", "unknown": "mom"} {
		raw, err := os.ReadFile("../../../api/examples/new-year-report-" + example + ".json") //nolint:gosec // 저장소에 있는 시험 자료입니다.
		require.NoError(t, err)
		var want gen.ContentReport
		require.NoError(t, json.Unmarshal(raw, &want))
		assert.JSONEq(t, onlyValues(t, *want.NewYear), onlyValues(t, composeKeys(t, name, madeOn(time.January, 20))), name)
	}
}

func onlyValues(t *testing.T, r gen.NewYearReport) string {
	t.Helper()
	r.Rarity, r.Theme.Meetings = nil, nil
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
		"해가 시작한 다음 날 만 60세": {start.AddDate(-60, 0, 1), ""},
	} {
		got, err := compose(editions[report.NewYear2027], r, tt.bornOn, start, keyTexts)
		require.NoError(t, err)
		for _, topic := range got.Topics {
			key := plain(topic.Paragraphs[0])
			byAge := topic.Topic == "work" || topic.Topic == "money"
			assert.Equal(t, byAge && tt.want != "", strings.HasSuffix(key, ".teen") || strings.HasSuffix(key, ".senior"), name+key)
			if byAge {
				assert.True(t, strings.HasSuffix(key, tt.want), name+key)
			}
		}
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
	assert.Len(t, overlaps(2027, nil), 1)
	assert.Equal(t, "new_year.daeun.overlap.none", overlaps(2020, nil)[1])
	assert.Equal(t, "new_year.daeun.overlap.stem", overlaps(2027, same)[1])
	for startYear, want := range map[int32]string{2030: "before_first", 1920: "after_last"} {
		assert.Equal(t, []string{"new_year.daeun." + want}, texts(func(y *enginev1.YearLuckResponse, c *enginev1.ChartResponse) {
			y.Daeun, c.Daeun.Periods[0].StartYear = nil, startYear
		}))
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
		return nil, key != "new_year.wrap"
	})
	require.ErrorContains(t, err, "new_year.wrap")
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
	const supported, suppressed = enginev1.GroupLevel_GROUP_LEVEL_SUPPORTED, enginev1.GroupLevel_GROUP_LEVEL_SUPPRESSED
	month := func(m int32, level enginev1.GroupLevel, flow enginev1.LuckFlow) *enginev1.MonthLuck {
		return &enginev1.MonthLuck{
			Start:   &enginev1.LocalDate{Year: 2027, Month: m, Day: 1},
			Reading: &enginev1.LuckReading{Flow: flow, Groups: []*enginev1.LuckGroupState{{Group: work, Level: level}}},
		}
	}
	c := composer{reading: reading{year: &enginev1.YearLuckResponse{Months: []*enginev1.MonthLuck{
		month(2, supported, caution), month(3, supported, neutral), month(4, supported, good),
		month(5, suppressed, good), month(6, suppressed, neutral), month(7, suppressed, caution),
	}}}}
	kinds := func(role enginev1.YongsinRole) map[string]int {
		out := map[string]int{}
		for _, m := range c.notableMonths(work, role) {
			out[string(m.Kind)] = int(m.Start.Month())
		}
		return out
	}
	assert.Equal(t, map[string]int{"good": 4, "caution": 7}, kinds(enginev1.YongsinRole_YONGSIN_ROLE_YONGSIN))
	assert.Equal(t, map[string]int{"busy": 4}, kinds(enginev1.YongsinRole_YONGSIN_ROLE_GISIN))
}
