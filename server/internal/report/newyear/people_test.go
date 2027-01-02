package newyear

import (
	"bufio"
	"cmp"
	"compress/gzip"
	"context"
	"encoding/json"
	"log/slog"
	"maps"
	"os"
	"reflect"
	"regexp"
	"runtime"
	"slices"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/content"
	"github.com/june20516/myungli-diary/server/internal/content/render"
	"github.com/june20516/myungli-diary/server/internal/gen/enginev1"
	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
	"github.com/june20516/myungli-diary/server/internal/report"
	"github.com/june20516/myungli-diary/server/seed"
)

// seedTemplates는 시드 파일에서 바로 읽은 한국어 문장 틀입니다.
type seedTemplates struct {
	seed   seed.Seed
	bodies map[[3]string]string
}

func newSeedTemplates(s seed.Seed) seedTemplates {
	out := seedTemplates{seed: s, bodies: map[[3]string]string{}}
	for _, tpl := range s.Templates {
		if tpl.Lang == language {
			out.bodies[[3]string{tpl.Slot, tpl.Key, tpl.Variant}] = tpl.Body
		}
	}
	return out
}

func (s seedTemplates) Lang() string { return language }

func (s seedTemplates) Slot(id string) (seed.Slot, bool) {
	slot, ok := s.seed.Slots[id]
	return slot, ok
}

func (s seedTemplates) Body(slot, key, variant string) (string, bool) {
	body, ok := s.bodies[[3]string{slot, key, variant}]
	return body, ok
}

func (s seedTemplates) ValueName(category, value string) (string, bool) {
	return s.Body("glossary.value_name", category+"."+value, seed.VariantSingle)
}

// seedTexts는 시드의 진짜 문장을 주는 textSource입니다.
func seedTexts(templates seedTemplates) textSource {
	renderer := content.NewRenderer(slog.New(slog.DiscardHandler))
	return func(slot, key string, params values) (sentence, bool) {
		text, ok := renderer.Identifier(context.Background(), templates, slot, key, params, "")
		return text.Text, ok
	}
}

// unfinished는 사용자에게 보이면 안 되는 글자입니다. 자리표시자, 용어 토큰, D93이 금지한 문장 부호, 임시 문구를 봅니다.
var unfinished = regexp.MustCompile(`[{}\[\]|—–·]|TODO|들어갈 자리`)

// 새해 전에 만드는 날, 그해의 첫날, 한 해의 가운데, 늦게 만드는 날들, 해가 바뀐 뒤입니다.
var madeOnDays = [...]time.Time{
	madeOn(time.December, 30).AddDate(-1, 0, 0), madeOn(time.February, 4), madeOn(time.July, 1),
	madeOn(time.November, 15), madeOn(time.December, 28), madeOn(time.December, 31),
	madeOn(time.January, 15).AddDate(1, 0, 0), madeOn(time.February, 1).AddDate(1, 0, 0),
}

// 가상의 사람마다 진짜 원고로 리포트를 만들어, 빈 곳과 모순이 없는지 봅니다(준비 메모 설계 5의 4번과 5번, AQ8 E2와 E5).
// NEW_YEAR_PEOPLE은 record_people.py가 적은 파일이고, NEW_YEAR_SEED로 아직 병합하지 않은 시드를 넣을 수 있습니다.
func TestCompose_ManyPeople(t *testing.T) {
	path := os.Getenv("NEW_YEAR_PEOPLE")
	if path == "" {
		t.Skip("NEW_YEAR_PEOPLE이 없습니다")
	}
	texts := seedTexts(newSeedTemplates(loadSeed(t)))

	var stats peopleStats
	found := newTagsFile(t)
	lines := make(chan personLine)
	var workers sync.WaitGroup
	for range runtime.NumCPU() - 2 {
		workers.Go(func() {
			for line := range lines {
				var person recorded
				if err := json.Unmarshal(line.raw, &person); err != nil {
					t.Errorf("기록 읽기: %v", err)
					continue
				}
				r, bornOn := person.reading(t)
				reports := make([]gen.NewYearReport, len(madeOnDays))
				for i, at := range madeOnDays {
					got, err := compose(editions[report.NewYear2027], r, bornOn, at, texts)
					problems := append(checkReport(got, i <= 1), checkTopicMonths(got, r, dayOf(at))...)
					// 12월 28일부터는 드는 것이 없거나 흔한 것뿐이라 이름표가 없을 수 있습니다.
					problems = append(problems, checkTags(got, i <= 3)...)
					problems = append(problems, checkLate(got, dayOf(at))...)
					problems = append(problems, checkGlancePeriods(got)...)
					problems = append(problems, checkTopicsAgreeWithGlance(got, r)...)
					problems = append(problems, checkNotes(got)...)
					problems = append(problems, bestDayProblems(r, at)...)
					isTeen := bornOn.AddDate(adultAge, 0, 0).After(toDate(r.year.GetStart()))
					if trip := got.SpecialDays.Trip; trip != nil && isTeen && (trip.Start.Weekday() != time.Saturday || !trip.End.Equal(trip.Start.AddDate(0, 0, 1))) {
						problems = append(problems, "만 19세 미만의 여행이 주말 이틀이 아님")
					}
					// 새해 전에 만들어도 그해의 첫날에 만든 것과 같아야 합니다.
					if i == 1 && !reflect.DeepEqual(got, reports[0]) {
						problems = append(problems, "새해 전에 만든 리포트가 첫날의 것과 다름")
					}
					if err != nil {
						problems = append(problems, err.Error())
					}
					stats.add(got, i, problems)
					reports[i] = got
				}
				found.write(line.index, r, reports)
			}
		})
	}
	readLines(t, path, lines)
	workers.Wait()
	found.close()
	stats.report(t)
}

// checkNotes는 한마디가 이듬해 1월 1일이 든 약속의 날에만 있는지 봅니다(AQ12-R4).
func checkNotes(got gen.NewYearReport) []string {
	var problems []string
	special := got.SpecialDays
	hasTagNote := slices.ContainsFunc(*got.Tags, func(tag gen.ReportTag) bool { return tag.Note != nil })
	if hasTagNote || (special.Best != nil && special.Best.Note != nil) || (special.Trip != nil && special.Trip.Note != nil) {
		problems = append(problems, "약속의 날이 아닌 곳에 한마디가 있음")
	}
	if promise := special.Promise; promise != nil && (promise.Note != nil) != slices.ContainsFunc(promise.Dates, isNewYearDay) {
		problems = append(problems, "약속의 날의 한마디가 1월 1일과 맞지 않음")
	}
	return problems
}

// checkTopicsAgreeWithGlance는 한눈에와 주제가 잘 풀리는 달을 다르게 말하지 않는지 봅니다(AQ13-R5).
func checkTopicsAgreeWithGlance(got gen.NewYearReport, r reading) []string {
	if got.Glance.Good.Periods == nil {
		return nil
	}
	shown := map[enginev1.TenGodGroup][]string{}
	for _, month := range r.year.GetMonths() {
		start := date(month.GetStart())
		if slices.ContainsFunc(*got.Glance.Good.Periods, func(p gen.ReportPeriod) bool { return !start.Before(p.Start.Time) && !start.After(p.End.Time) }) {
			group := groupOf(month.GetReading().GetBranch().GetTenGod())
			shown[group] = append(shown[group], start.String())
		}
	}
	var problems []string
	for i, topic := range got.Topics {
		months := shown[topics[i].group]
		for _, month := range topic.NotableMonths {
			if month.Kind == "good" && len(months) > 0 && !slices.Contains(months, month.Start.String()) {
				problems = append(problems, "한눈에와 주제가 다른 달을 잘 풀리는 달로 말함")
			}
		}
	}
	return problems
}

// checkGlancePeriods는 한눈에의 때가 달력의 달과 맞고, 그 안의 달이 모두 같은 흐름인지 봅니다(AQ11 E19).
func checkGlancePeriods(got gen.NewYearReport) []string {
	var problems []string
	for flow, glance := range map[gen.ReportMonthFlow]gen.ReportGlanceMonth{"good": got.Glance.Good, "caution": got.Glance.Caution} {
		if glance.Start == nil {
			if glance.Periods != nil || (flow == "good") != (glance.Passed != nil) {
				problems = append(problems, "없는 달에 때가 있음")
			}
			continue
		}
		shown, hasChosen := 0, false
		for _, month := range got.Months {
			inside := slices.ContainsFunc(*glance.Periods, func(p gen.ReportPeriod) bool {
				return !month.Start.Before(p.Start.Time) && !month.End.After(p.End.Time)
			})
			if !inside {
				continue
			}
			shown++
			hasChosen = hasChosen || month.Start == *glance.Start
			if month.Flow != flow || *month.Past || isEnding(month) {
				problems = append(problems, "한눈에의 때에 흐름이 다르거나 지난 달이 있음")
			}
		}
		if flow == "caution" && (len(*glance.Periods) > 1) != (glance.Similar != nil && len(glance.Similar.Months) == len(*glance.Periods)-1) {
			problems = append(problems, "떨어진 조심할 때에 글이 없음")
		}
		if !hasChosen || (flow == "good" && shown > maxSimilarMonths) {
			problems = append(problems, "한눈에의 때에 고른 달이 없거나 달이 너무 많음")
		}
	}
	return problems
}

// 한눈에의 두 달이 없을 때의 글(glance.<good 또는 caution>.none)은 "이미 지났어요"라고 말합니다.
// 그래서 누구에게나 한 해에 good인 달과 caution인 달이 하나는 있어야 합니다. 달의 흐름은 용신 오행만으로 정해져, 다섯 오행을 모두 보면 전부입니다.
func TestYearFlows_HaveGoodAndCaution(t *testing.T) {
	path := os.Getenv("NEW_YEAR_PEOPLE")
	if path == "" {
		t.Skip("NEW_YEAR_PEOPLE이 없습니다")
	}
	lines := make(chan personLine)
	go readLines(t, path, lines)
	flowsOf := map[enginev1.Element][]enginev1.LuckFlow{}
	for line := range lines {
		var person recorded
		require.NoError(t, json.Unmarshal(line.raw, &person))
		r, _ := person.reading(t)
		var flows []enginev1.LuckFlow
		for _, month := range r.year.GetMonths() {
			flows = append(flows, month.GetReading().GetFlow())
		}
		yongsin := r.chart.GetYongsin().GetYongsin()
		if known, ok := flowsOf[yongsin]; ok {
			require.Equal(t, known, flows, "%s: 용신이 같은데 달의 흐름이 다릅니다", yongsin)
		}
		flowsOf[yongsin] = flows
	}
	assert.Len(t, flowsOf, 5)
	for yongsin, flows := range flowsOf {
		assert.Contains(t, flows, enginev1.LuckFlow_LUCK_FLOW_GOOD, yongsin)
		assert.Contains(t, flows, enginev1.LuckFlow_LUCK_FLOW_CAUTION, yongsin)
	}
}

func loadSeed(t *testing.T) seed.Seed {
	t.Helper()
	path := os.Getenv("NEW_YEAR_SEED")
	if path == "" {
		s, err := seed.Load()
		require.NoError(t, err)
		return s
	}
	raw, err := os.ReadFile(path) //nolint:gosec // 시험을 돌리는 사람이 고른 파일입니다.
	require.NoError(t, err)
	s, err := seed.Parse(raw)
	require.NoError(t, err)
	return s
}

// sentencesOf는 글을 문장으로 나눕니다.
func sentencesOf(text gen.ReportText) []string {
	var out []string
	for sentence := range strings.SplitAfterSeq(plain(text), ". ") {
		out = append(out, strings.TrimSpace(sentence))
	}
	return out
}

// 천간이 같은 학생과 어르신이 나란히 놓고 읽어도, 같은 문장은 넷 가운데 하나 이하입니다(AQ10 E15, AQ11 E21).
func TestTexts_FitTheAge(t *testing.T) {
	texts := seedTexts(newSeedTemplates(loadSeed(t)))
	flows := []gen.ReportMonthFlow{"good", "neutral", "caution"}
	parts := map[string]func(c *composer) []gen.ReportText{
		"열두 달": func(c *composer) []gen.ReportText {
			var out []gen.ReportText
			for branch := range enginev1.Branch_name {
				for _, flow := range flows {
					if branch != 0 {
						out = append(out, c.monthText(gen.Branch(enumName(enginev1.Branch(branch))), flow))
					}
				}
			}
			return out
		},
		"주제의 꼽은 달": func(c *composer) []gen.ReportText {
			var out []gen.ReportText
			for _, topic := range topics {
				for _, kind := range []string{"good", "busy", "caution"} {
					out = append(out, c.text(c.say("new_year.topic_month", "new_year.topic."+string(topic.kind)+".month."+kind, nil)))
				}
			}
			return out
		},
		"하나만 기억할 것과 맺음": func(c *composer) []gen.ReportText {
			var out []gen.ReportText
			for _, tone := range []string{"open", "careful"} {
				out = append(out, c.text(c.editionText("remember", c.dayStem(), tone)), c.text(c.editionText("wrap_close", c.dayStem(), tone)))
			}
			return out
		},
	}
	for name, textsOf := range parts {
		for stem := range enginev1.Stem_name {
			if stem == 0 {
				continue
			}
			for _, late := range []bool{false, true} {
				read := func(age string) []string {
					c := &composer{edition: editions[report.NewYear2027], variants: []string{age, ""}, texts: texts, reading: reading{
						chart: &enginev1.ChartResponse{Pillars: &enginev1.FourPillars{Day: &enginev1.Pillar{Stem: enginev1.Stem(stem)}}},
					}}
					if late {
						c.variants = []string{".late" + age, ".late", age, ""}
					}
					var out []string
					for _, text := range textsOf(c) {
						out = append(out, sentencesOf(text)...)
					}
					require.NoError(t, c.err)
					return out
				}
				teen, senior := read(".teen"), read(".senior")
				same := 0
				for _, sentence := range teen {
					if slices.Contains(senior, sentence) {
						same++
					}
				}
				assert.LessOrEqual(t, 4*same, len(teen), "%s %s(늦은 때 %t): %d문장 가운데 %d문장이 같습니다", name, enginev1.Stem(stem), late, len(teen), same)
			}
		}
	}
}

// glancePairs는 한눈에의 두 달로 나올 수 있는 (천간, 지지)의 전부입니다. core가 엔진의 용신 규칙에서 만들었습니다(#2034).
// 1만 명에서도 나오지 않는 짝(임일의 辰월)이 있어 표로 견줍니다. 엔진의 용신 규칙이나 해가 바뀌면 다시 받습니다.
var glancePairs = map[string]map[string]string{
	"gap":    {"good": "sa o mi shin yu sul hae ja chuk", "caution": "in myo jin o mi ja chuk"},
	"eul":    {"good": "sa o mi shin yu sul hae ja chuk", "caution": "in myo jin o mi ja chuk"},
	"byeong": {"good": "in myo jin sa o mi shin yu sul hae ja chuk", "caution": "in myo jin o mi shin yu sul"},
	"jeong":  {"good": "in myo jin sa o mi shin yu sul hae ja chuk", "caution": "in myo jin o mi shin yu sul"},
	"mu":     {"good": "in myo jin sa o mi shin yu sul hae ja chuk", "caution": "jin o mi shin yu sul ja chuk"},
	"gi":     {"good": "in myo jin sa o mi shin yu sul hae ja chuk", "caution": "jin o mi shin yu sul ja chuk"},
	"gyeong": {"good": "in myo jin sa o mi shin yu sul hae ja chuk", "caution": "in myo jin mi shin yu sul ja chuk"},
	"sin":    {"good": "in myo jin sa o mi shin yu sul hae ja chuk", "caution": "in myo jin mi shin yu sul ja chuk"},
	"im":     {"good": "in myo jin sa o mi shin yu sul hae ja chuk", "caution": "in myo jin o mi shin yu sul ja chuk"},
	"gye":    {"good": "in myo jin sa o mi shin yu sul hae ja chuk", "caution": "in myo o shin yu sul ja chuk"},
}

// 나올 수 있는 짝에는 모두 글이 있어야 합니다. 하나라도 없으면 그 사람의 리포트를 만들 수 없습니다.
func TestGlanceTexts_CoverEveryPair(t *testing.T) {
	texts := seedTexts(newSeedTemplates(loadSeed(t)))
	pairs := 0
	for stem, flows := range glancePairs {
		for flow, branches := range flows {
			for branch := range strings.FieldsSeq(branches) {
				pairs++
				key := strings.Join([]string{"new_year_2027.glance", stem, branch, flow}, ".")
				_, ok := texts("new_year_2027.glance", key, nil)
				assert.True(t, ok, key)
			}
		}
	}
	assert.Equal(t, 196, pairs)
}

// impossibleMonths는 나올 수 없는 (천간, 지지)입니다. 엔진은 태어난 날의 천간과 같은 오행을 용신으로 고르지 않습니다(#2035, #2068).
var impossibleMonths = map[string]map[gen.ReportMonthFlow]string{
	"gap": {"caution": "shin yu sul"}, "eul": {"caution": "shin yu sul"},
	"byeong": {"caution": "hae ja chuk"}, "jeong": {"caution": "hae ja chuk"},
	"mu": {"caution": "in myo", "neutral": "jin"}, "gi": {"caution": "in myo", "neutral": "jin"},
	"gyeong": {"caution": "sa o"}, "sin": {"caution": "sa o"},
	"im": {}, "gye": {"caution": "jin mi", "neutral": "chuk"},
}

// 끝난 달과 거의 끝난 달, 남은 달의 머리글, 지나온 달을 묶는 글은 나올 수 있는 짝에 모두 글이 있어야 합니다.
// 1만 명에는 안 나오는 드문 짝이 있어 표로 봅니다. 표는 core가 엔진의 규칙에서 만들었습니다(#2068).
func TestLateTexts_CoverEveryPair(t *testing.T) {
	texts := seedTexts(newSeedTemplates(loadSeed(t)))
	count := 0
	check := func(slot string, parts ...string) {
		slot = "new_year_2027." + slot
		date := render.Value{Kind: render.ValueText, Text: "2월 4일"}
		_, ok := texts(slot, slot+"."+strings.Join(parts, "."), values{"good_date": date, "caution_date": date})
		assert.True(t, ok, "%s %v", slot, parts)
		count++
	}
	for stem, impossible := range impossibleMonths {
		for branch := range strings.FieldsSeq("in myo jin sa o mi shin yu sul hae ja") {
			for _, flow := range []gen.ReportMonthFlow{"good", "neutral", "caution"} {
				if !slices.Contains(strings.Fields(impossible[flow]), branch) {
					check("month_past", append([]string{stem}, monthKey(gen.Branch(branch), flow)...)...)
				}
			}
		}
		check("past", stem, "good")
		check("past", stem, "mixed")
		if stem != "mu" && stem != "gi" {
			check("past", stem, "caution")
		}
		check("ahead", stem, "late", "good")
		check("ahead", stem, "late", "mixed")
		check("ahead", stem, "last", "good")
		if stem != "byeong" && stem != "jeong" {
			check("ahead", stem, "late", "caution")
			check("ahead", stem, "last", "caution")
		}
		if stem != "gye" {
			check("ahead", stem, "last", "plain")
		}
	}
	assert.Equal(t, 308+28+55, count)
}

// topicPairs는 일, 돈, 사람의 글이 나올 수 있는 짝(수준과 역할, 타고난 글자 수)입니다. core가 가능한 모든 사주에서 셌고 2027년에만 맞습니다(#2068).
var topicPairs = map[string]map[string]string{
	"work": {
		"supported.welcome": "none one many", "supported.plain": "none one many", "supported.heavy": "one many",
		"neutral.welcome": "none one many", "neutral.plain": "none one many", "neutral.heavy": "none",
		"suppressed.welcome": "none one many", "suppressed.plain": "none one many",
	},
	"money": {
		"supported.welcome": "none one many", "supported.plain": "none one many", "supported.heavy": "none one many",
		"neutral.welcome": "none one many", "neutral.plain": "none one many", "neutral.heavy": "none one many",
		"suppressed.welcome": "none one many", "suppressed.plain": "none one many", "suppressed.heavy": "none one many",
	},
	"people": {
		"supported.welcome": "none one many", "supported.plain": "none one many", "supported.heavy": "none one many",
		"neutral.welcome": "none one many", "neutral.plain": "none one many", "neutral.heavy": "none one many",
		"suppressed.welcome": "none one many", "suppressed.plain": "none one many", "suppressed.heavy": "none one many",
	},
}

// 하나인 사람에게는 나누지 않은 글이 그대로 맞아 새 글을 두지 않습니다. 일의 neutral.heavy는 갈래가 하나뿐입니다.
func isTopicSplit(topic, state, amount string) bool {
	return amount != "one" && topic+"."+state != "work.neutral.heavy"
}

func TestTopicTexts_CoverEveryPair(t *testing.T) {
	texts := seedTexts(newSeedTemplates(loadSeed(t)))
	pairs := 0
	for topic, states := range topicPairs {
		for state, amounts := range states {
			for amount := range strings.FieldsSeq(amounts) {
				pairs++
				key := strings.Join([]string{"new_year.topic", topic, state}, ".")
				if isTopicSplit(topic, state, amount) {
					key += "." + amount
				}
				for _, age := range []string{"", ".teen", ".middle", ".senior"} {
					_, ok := texts("new_year.topic", key+age, nil)
					assert.True(t, ok, key+age)
				}
			}
		}
	}
	assert.Equal(t, 21+27+27, pairs)
}

// 드물게 나오는 글도 원고의 자리에서 찾아져야 합니다.
func TestRareTexts_AreInTheSeed(t *testing.T) {
	c := &composer{edition: editions[report.NewYear2027], texts: seedTexts(newSeedTemplates(loadSeed(t))), variants: baseText}
	params := values{"days": number(3), "count": number(3)}
	for _, name := range []string{"date", "month_date", "start_date", "end_date", "start_dates", "periods", "yeokma_dates"} {
		params[name] = c.dateText(on2027(time.July, 8))
	}
	for _, count := range []int{2, 3, 4} {
		c.similarText(count)
	}
	for _, key := range []string{"same_name", "new_year_day"} {
		c.dayNote(key, params)
	}
	for _, key := range []string{"run.two", "run.two.tied", "run.three", "run.three.tied", "none", "none.ending"} {
		c.say("new_year.glance", "new_year.glance.caution."+key, params)
	}
	for _, kind := range []string{"good", "caution"} {
		for _, key := range []string{"", "_now", ".span", ".span_now", ".some", ".some_now"} {
			c.say("new_year.wrap_dates", "new_year.wrap_dates."+kind+key, params)
		}
	}
	for _, group := range []string{"bigyeop", "siksang", "jaeseong", "gwanseong", "inseong"} {
		c.say("new_year.month_ending", "new_year.month_ending."+group, params)
	}
	for stem := range impossibleMonths {
		slot, key := c.editionKey("glance", stem, "passed")
		c.say(slot, key, params)
	}
	for _, key := range []string{"best.school_break", "trip_reason.yeokma", "trip_reason.plain", "same_name.neutral.caution_month",
		"best_reason.virtue.cheondeok", "best_reason.virtue.woldeok", "best_reason.virtue.both",
		"best_reason.pick.score", "best_reason.pick.virtue", "best_reason.pick.month", "best_reason.pick.gwiin", "best_reason.pick.early", "best_use.gwiin"} {
		c.say("new_year.day", "new_year.day."+key, params)
	}
	c.say("new_year.calendar", "new_year.calendar.good_in_caution", nil)
	for _, key := range []string{"samhap.text", "samhap.text.letters", "samhap_with_year.text", "samhap_with_year.text.letters"} {
		c.say("new_year.tag", "new_year.tag."+key, values{"natal_letters": textValue("해, 묘"), "natal_letter": textValue("해"), "day_letter": textValue("미")})
	}
	for stem := range impossibleMonths {
		for _, slot := range []string{"when", "work_link", "best_use"} {
			slot, key := c.editionKey(slot, stem)
			c.say(slot, key, params)
		}
	}
	c.say("new_year.glance_similar", "new_year.glance.caution.similar.two", nil)
	c.say("new_year.natal_year", "new_year.natal.year_note", values{"year": {Kind: render.ValueText, Text: "2001"}})
	c.say("new_year.month_caution_day", "new_year.month.caution_with_day", params)
	assert.NoError(t, c.err)
}

// 남은 달의 머리글은 표지의 제목을 따옴표로 옮깁니다. 나이와 때가 달라도 그 사람이 표지에서 읽은 제목과 같아야 합니다.
func TestMonthsAheadText_QuotesTheTitle(t *testing.T) {
	texts := seedTexts(newSeedTemplates(loadSeed(t)))
	quoted := regexp.MustCompile(`"([^"]+)"`)
	for stem := range impossibleMonths {
		for _, age := range []string{".teen", "", ".middle", ".senior"} {
			c := &composer{
				edition: editions[report.NewYear2027], texts: texts,
				variants: []string{".late" + age, ".late", age, ""},
			}
			title := plain(c.text(c.editionText("title", stem)))
			for _, key := range []string{"late.good", "late.mixed", "last.good"} {
				ahead := plain(c.text(c.editionText("ahead", stem, key)))
				found := quoted.FindStringSubmatch(ahead)
				if assert.NotNil(t, found, ahead) {
					assert.Equal(t, title, found[1], "%s%s %s", stem, age, key)
				}
			}
			require.NoError(t, c.err)
		}
	}
}

// personLine은 기록의 한 줄(한 사람)입니다.
type personLine struct {
	index int
	raw   []byte
}

func readLines(t *testing.T, path string, lines chan<- personLine) {
	t.Helper()
	defer close(lines)
	file, err := os.Open(path) //nolint:gosec // 시험을 돌리는 사람이 고른 파일입니다.
	require.NoError(t, err)
	defer func() { _ = file.Close() }()
	unzipped, err := gzip.NewReader(file)
	require.NoError(t, err)
	scanner := bufio.NewScanner(unzipped)
	scanner.Buffer(nil, 1<<20)
	for i := 0; scanner.Scan(); i++ {
		lines <- personLine{index: i, raw: slices.Clone(scanner.Bytes())}
	}
	require.NoError(t, scanner.Err())
}

// specialTexts는 화면이 첫 문장을 할 일로 따로 보이는 글입니다(AQ12).
func specialTexts(r gen.NewYearReport) map[string]gen.ReportText {
	out := map[string]gen.ReportText{}
	if best := r.SpecialDays.Best; best != nil {
		out["가장 좋은 날"] = best.Text
	}
	if trip := r.SpecialDays.Trip; trip != nil {
		out["여행"] = trip.Text
	}
	if promise := r.SpecialDays.Promise; promise != nil {
		out["약속의 날"] = promise.Text
	}
	for _, tag := range *r.Tags {
		out[string(tag.Kind)] = tag.Text
	}
	return out
}

// checkReport는 리포트 한 편의 문제를 모두 돌려줍니다. full이면 모든 항목이 있어야 하는 때(2월 4일까지)입니다.
func checkReport(r gen.NewYearReport, full bool) []string {
	var problems []string
	fail := func(ok bool, problem string) {
		if !ok {
			problems = append(problems, problem)
		}
	}
	fail(len(r.Months) == 12, "달이 열둘이 아님")
	fail(len(r.Calendar.Days) == 366, "날이 366일이 아님")
	fail(len(r.Topics) == 4, "주제가 넷이 아님")
	fail(len(r.Theme.Meetings) > 0 || len(r.Theme.Paragraphs) == 3, "만나는 자리의 글이 없음")

	flows := map[string]gen.ReportMonthFlow{}
	for _, month := range r.Months {
		flows[month.Start.String()] = month.Flow
	}
	for _, topic := range r.Topics {
		for _, month := range topic.NotableMonths {
			fail(month.Kind != "caution" || flows[month.Start.String()] == "caution", "조심할 달이 열두 달에서는 조심할 달이 아님")
		}
	}

	for _, month := range r.Months {
		good, hard := notableMonth(r.Topics, "people", "good"), notableMonth(r.Topics, "people", "caution")
		if month.Meeting == nil {
			continue
		}
		clash := month.Meeting.Kind == "chung" || month.Meeting.Kind == "hyeong"
		fail(good == nil || good.Start != month.Start || !clash, "관계의 좋은 달에 부딪히는 만남")
		fail(hard == nil || hard.Start != month.Start || clash, "관계의 조심할 달에 어울리는 만남")
	}

	levels := map[string]gen.LuckLevel{}
	for _, day := range r.Calendar.Days {
		levels[day.Date.String()] = day.LuckLevel
	}
	special := r.SpecialDays
	for name, text := range specialTexts(r) {
		fail(text.LeadCount != nil, name+"의 글에 첫 문장의 길이가 없음")
	}
	fail(!full || (special.Best != nil && special.Trip != nil && special.Promise != nil && special.SameName != nil), "특별한 날이 빠짐")
	calm := func(date time.Time) bool {
		level, known := levels[date.Format(time.DateOnly)]
		return known && level != "caution"
	}
	if special.Best != nil {
		fail(calm(special.Best.Date.Time), "최고의 날이 조심할 날")
	}
	if special.Trip != nil {
		for d := special.Trip.Start.Time; !d.After(special.Trip.End.Time); d = d.AddDate(0, 0, 1) {
			fail(calm(d), "여행 기간에 조심할 날")
		}
	}
	if special.Promise != nil {
		for _, d := range special.Promise.Dates {
			fail(calm(d.Time), "약속의 날이 조심할 날")
			hard := notableMonth(r.Topics, "people", "caution")
			fail(hard == nil || d.Before(hard.Start.Time) || d.After(hard.End.Time), "약속의 날이 관계의 조심할 달에 듦")
		}
	}

	seen := map[string]bool{}
	for _, text := range allTexts(r) {
		fail(strings.TrimSpace(text) != "" && !strings.Contains(text, "  "), "빈 글이나 겹친 띄어쓰기")
		fail(!unfinished.MatchString(text), "쓰면 안 되는 글자: "+text)
		fail(!seen[text], "되풀이된 단락: "+text)
		seen[text] = true
	}
	return problems
}

// checkTopicMonths는 주제에서 꼽은 달이 그달 글의 주제(지지의 십성)와 같고(AQ8-R15) 아직 끝나지 않았는지 봅니다.
// 늦게 만들면 남은 달에 그 주제의 달이 없을 수 있습니다.
func checkTopicMonths(got gen.NewYearReport, r reading, madeOn time.Time) []string {
	branchGroup := map[string]enginev1.TenGodGroup{}
	for _, month := range r.year.GetMonths() {
		branchGroup[date(month.GetStart()).String()] = groupOf(month.GetReading().GetBranch().GetTenGod())
	}
	var problems []string
	for i, topic := range got.Topics {
		if len(topic.NotableMonths) == 0 && !madeOn.After(toDate(r.year.GetStart())) {
			problems = append(problems, "눈여겨볼 달이 없는 주제")
		}
		for _, month := range topic.NotableMonths {
			if month.End.Before(madeOn) {
				problems = append(problems, "이미 끝난 달을 꼽음")
			}
			if daysBetween(madeOn, month.End.Time)+1 <= endingDays {
				problems = append(problems, "거의 끝난 달을 꼽음")
			}
			if branchGroup[month.Start.String()] != topics[i].group {
				problems = append(problems, "꼽은 달이 다른 주제의 달임")
			}
		}
	}
	return problems
}

// checkLate는 한눈에 본 달이 열두 달의 흐름과 같은지, 끝난 달과 달력의 수가 만드는 날과 맞는지, 권한 날이 모두 달력에 있고 지나지 않았는지 봅니다.
func checkLate(r gen.NewYearReport, madeOn time.Time) []string {
	var problems []string
	fail := func(ok bool, problem string) {
		if !ok {
			problems = append(problems, problem)
		}
	}
	for flow, line := range map[gen.ReportMonthFlow]gen.ReportGlanceMonth{"good": r.Glance.Good, "caution": r.Glance.Caution} {
		left, same := 0, 0
		for _, month := range r.Months {
			fail(*month.Past == month.End.Before(madeOn), "끝난 달의 표시가 다름")
			if month.Flow != flow || *month.Past || isEnding(month) {
				continue
			}
			left++
			if line.Start != nil && *line.Start == month.Start && *line.End == month.End {
				same++
			}
		}
		fail((line.Start == nil && left == 0) || same == 1, "한눈에 본 달이 열두 달의 흐름과 다름: "+string(flow))
	}

	counts, listed := r.Calendar.Counts, map[gen.LuckLevel]int{}
	ahead := map[string]bool{}
	for _, day := range r.Calendar.Days {
		if !day.Date.Before(r.Calendar.CountsFrom.Time) {
			listed[day.LuckLevel]++
			ahead[day.Date.String()] = true
		}
	}
	fail(counts.VeryGood == listed["very_good"] && counts.Good == listed["good"] && counts.Neutral == listed["neutral"] && counts.Caution == listed["caution"], "달력의 수가 날의 목록과 다름")

	recommended := datesSpoken(r.SpecialDays)
	for _, tag := range *r.Tags {
		if tag.AllDates != nil {
			recommended = append(recommended, *tag.AllDates...)
		}
	}
	for _, date := range recommended {
		fail(ahead[date.String()], "권한 날이 남은 달력에 없음")
	}
	return problems
}

// allTexts는 리포트의 모든 단락입니다.
func allTexts(r gen.NewYearReport) []string {
	texts := []gen.ReportText{r.Headline, r.Glance.Good.Text, r.Glance.Caution.Text, r.Glance.Remember, r.Theme.Title, r.Calendar.Text, r.Rarity.Text, r.Wrap}
	texts = append(texts, r.Natal.Paragraphs...)
	texts = append(texts, r.Daeun.Paragraphs...)
	texts = append(texts, r.Theme.Paragraphs...)
	for _, m := range r.Theme.Meetings {
		texts = append(texts, m.Text)
	}
	for _, topic := range r.Topics {
		texts = append(texts, topic.Paragraphs...)
		for _, m := range topic.NotableMonths {
			if m.Text != nil {
				texts = append(texts, *m.Text)
			}
		}
	}
	for _, m := range r.Months {
		texts = append(texts, m.Text)
		if m.Meeting != nil {
			texts = append(texts, m.Meeting.Text)
		}
	}
	if s := r.SpecialDays.Best; s != nil {
		texts = append(texts, s.Text)
	}
	if s := r.SpecialDays.Trip; s != nil {
		texts = append(texts, s.Text)
	}
	if s := r.SpecialDays.Promise; s != nil {
		texts = append(texts, s.Text)
	}
	if s := r.SpecialDays.SameName; s != nil {
		texts = append(texts, s.Text)
	}
	for _, tag := range *r.Tags {
		texts = append(texts, tag.Title, tag.Text)
	}
	return plains(texts)
}

// peopleStats는 조합 검사의 기록입니다.
type peopleStats struct {
	made, broken atomic.Int64
	mu           sync.Mutex
	problems     map[string]int
	// oneIn은 희소성, missing은 만드는 날(madeOnDays의 순서)마다 빠진 특별한 날의 수입니다.
	oneIn   []int
	under   int
	missing [len(madeOnDays)]map[string]int
	// notable은 주제마다 눈여겨볼 달의 모양(good+caution 등)을 센 것입니다.
	notable map[string]int
	// tagCounts는 만드는 날마다 이름표가 몇 개인 사람이 몇 명인지(시간 앎, 모름), tagKinds는 이름표마다 몇 명에게 나왔는지입니다.
	tagCounts [len(madeOnDays)][2][maxTags + 1]int
	tagKinds  [len(madeOnDays)]map[gen.ReportTagKind]int
	// repeated는 이름표의 날짜가 앞에서 말한 날과 겹치는 리포트의 수입니다. 드는 날이 모자랄 때만 겹칩니다.
	repeated [len(madeOnDays)]int
}

func (s *peopleStats) add(r gen.NewYearReport, madeOnIndex int, problems []string) {
	s.made.Add(1)
	s.mu.Lock()
	defer s.mu.Unlock()
	if len(problems) > 0 {
		s.broken.Add(1)
	}
	if s.problems == nil {
		s.problems = map[string]int{}
	}
	for _, p := range problems {
		s.problems[p]++
	}
	if s.missing[madeOnIndex] == nil {
		s.missing[madeOnIndex] = map[string]int{}
	}
	for name, absent := range map[string]bool{
		"최고의 날": r.SpecialDays.Best == nil, "여행": r.SpecialDays.Trip == nil,
		"약속": r.SpecialDays.Promise == nil, "7월 27일": r.SpecialDays.SameName == nil,
	} {
		if absent {
			s.missing[madeOnIndex][name]++
		}
	}
	if s.tagKinds[madeOnIndex] == nil {
		s.tagKinds[madeOnIndex] = map[gen.ReportTagKind]int{}
	}
	if r.Tags != nil {
		group := 0
		if r.Natal.Pillars.Hour == nil {
			group = 1
		}
		s.tagCounts[madeOnIndex][group][len(*r.Tags)]++
		if repeatedTagDates(r) > 0 {
			s.repeated[madeOnIndex]++
		}
		for _, tag := range *r.Tags {
			s.tagKinds[madeOnIndex][tag.Kind]++
		}
	}
	if madeOnIndex == 0 {
		s.countNotable(r)
	}
	if madeOnIndex == 0 && r.Rarity != nil {
		s.oneIn = append(s.oneIn, r.Rarity.OneIn)
		if r.Rarity.Under {
			s.under++
		}
	}
}

func (s *peopleStats) countNotable(r gen.NewYearReport) {
	if s.notable == nil {
		s.notable = map[string]int{}
	}
	cautions := 0
	for _, topic := range r.Topics {
		shape := ""
		for _, month := range topic.NotableMonths {
			shape += "+" + string(month.Kind)
			if month.Kind == "caution" {
				cautions++
			}
		}
		s.notable[string(topic.Topic)+" "+cmp.Or(strings.TrimPrefix(shape, "+"), "없음")]++
	}
	s.notable["리포트의 조심할 달 "+strconv.Itoa(cautions)+"개"]++
}

func (s *peopleStats) report(t *testing.T) {
	t.Helper()
	slices.Sort(s.oneIn)
	require.NotEmpty(t, s.oneIn)
	at := func(share float64) int { return s.oneIn[int(share*float64(len(s.oneIn)-1))] }
	t.Logf("리포트 %d편, 문제 있는 리포트 %d편", s.made.Load(), s.broken.Load())
	t.Logf("희소성(명 중 1명): 흔한 10%% %d, 가운데 %d, 드문 10%% %d, 5000명 중 1명도 안 됨 %d명", at(0.1), at(0.5), at(0.9), s.under)
	for i, day := range madeOnDays {
		t.Logf("%s에 만들면 빠지는 특별한 날: %v", day.Format(time.DateOnly), s.missing[i])
		t.Logf("%s에 만들면 이름표가 0개부터 4개인 사람(시간 앎, 모름): %v, 종류마다: %v", day.Format(time.DateOnly), s.tagCounts[i], s.tagKinds[i])
		t.Logf("%s에 만들면 이름표의 날짜가 앞에서 말한 날과 겹치는 리포트: %d편", day.Format(time.DateOnly), s.repeated[i])
	}
	for _, name := range slices.Sorted(maps.Keys(s.notable)) {
		t.Logf("눈여겨볼 달: %s %d명", name, s.notable[name])
	}
	shown := 0
	for problem, count := range s.problems {
		if shown++; shown > 20 {
			break
		}
		t.Errorf("%d편: %s", count, problem)
	}
	if len(s.problems) > shown {
		t.Errorf("문제의 종류가 모두 %d가지입니다", len(s.problems))
	}
}
