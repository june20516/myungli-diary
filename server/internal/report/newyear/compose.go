package newyear

import (
	"cmp"
	"errors"
	"fmt"
	"slices"
	"strconv"
	"strings"
	"time"

	openapi_types "github.com/oapi-codegen/runtime/types"
	"google.golang.org/protobuf/reflect/protoreflect"

	"github.com/june20516/myungli-diary/server/internal/content/render"
	"github.com/june20516/myungli-diary/server/internal/gen/enginev1"
	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
)

// 글과 여행의 길이는 나이에 따라 다릅니다. 해가 시작하는 날의 만 나이로 고릅니다.
const (
	adultAge  = 19
	middleAge = 40
	seniorAge = 60
)

// daeunYears는 대운 하나의 길이입니다.
const daeunYears = 10

// lateMonths는 끝나면 늦게 만든 리포트로 보는 달의 수입니다. 그 뒤로는 해의 시작을 전제한 글을 쓰지 않습니다.
const lateMonths = 3

// topics는 주제와 그 주제가 보는 십성 묶음입니다. 응답의 순서입니다.
var topics = []struct {
	kind  gen.ReportTopicKind
	group enginev1.TenGodGroup
}{
	{kind: "work", group: enginev1.TenGodGroup_TEN_GOD_GROUP_GWANSEONG},
	{kind: "money", group: enginev1.TenGodGroup_TEN_GOD_GROUP_JAESEONG},
	{kind: "people", group: enginev1.TenGodGroup_TEN_GOD_GROUP_BIGYEOP},
	{kind: "rest", group: enginev1.TenGodGroup_TEN_GOD_GROUP_INSEONG},
}

// tripDirections는 용신 오행의 방위와 글 키입니다.
var tripDirections = map[enginev1.Element]struct {
	direction gen.Direction
	key       string
}{
	enginev1.Element_ELEMENT_WATER: {"n", "north"},
	enginev1.Element_ELEMENT_FIRE:  {"s", "south"},
	enginev1.Element_ELEMENT_WOOD:  {"e", "east"},
	enginev1.Element_ELEMENT_METAL: {"w", "west"},
}

type (
	values   = map[string]render.Value
	sentence = []render.Segment
	// textSource는 슬롯과 키의 문장을 돌려줍니다. 없으면 false입니다.
	textSource func(slot, key string, params values) (sentence, bool)
)

// composer는 리포트 한 편을 만드는 동안의 값입니다. 첫 오류만 남기고 끝에 한 번 확인합니다.
type composer struct {
	edition edition
	reading reading
	bornOn  time.Time
	// madeOn은 만드는 날입니다(UTC 0시로 나타낸 한국 날짜).
	madeOn time.Time
	texts  textSource
	// variants는 글 키의 뒷부분입니다. 앞에 있는 것부터 찾습니다.
	variants []string
	err      error
}

// compose는 고른 값과 문장으로 리포트 본문을 만듭니다. 문장이 하나라도 없거나 엔진 값이 계약에 없으면 오류입니다.
func compose(e edition, r reading, bornOn, madeOn time.Time, texts textSource) (gen.NewYearReport, error) {
	if len(r.days) == 0 || len(r.year.GetMonths()) != 12 {
		return gen.NewYearReport{}, errors.New("엔진의 해 풀이나 달력이 비어 있습니다")
	}
	c := &composer{edition: e, reading: r, bornOn: bornOn, madeOn: dayOf(madeOn), texts: texts}
	c.variants = c.textVariants()
	year := r.year
	days := toDays(r, e)
	glance := c.glance()
	topics, months := c.topics(), c.months()
	special := c.specialDays(daysLeft(days, c.madeOn), notableMonth(topics, "people", "caution"))
	report := gen.NewYearReport{
		Year: e.year, Pillar: c.pillar(year.GetReading().GetPillar()), Start: date(year.GetStart()), End: date(year.GetEnd()),
		Headline:    c.headline(),
		Glance:      glance,
		Natal:       c.natal(),
		Daeun:       c.daeun(),
		Theme:       c.theme(glance.Good),
		Topics:      topics,
		Months:      months,
		MonthsAhead: c.monthsAheadText(),
		MonthsPast:  c.monthsPastText(),
		Calendar:    c.calendar(days),
		SpecialDays: special,
		Rarity:      c.rarity(),
	}
	report.Tags = c.tags(days, report.SpecialDays)
	c.addPromiseNote(&report)
	c.addRestNote(&report)
	report.Wrap = c.wrap(report)
	return report, c.err
}

// dayOf는 시각이 든 한국 날짜를 UTC 0시로 나타냅니다.
func dayOf(at time.Time) time.Time {
	kst := at.In(time.FixedZone("KST", 9*60*60))
	return time.Date(kst.Year(), kst.Month(), kst.Day(), 0, 0, 0, 0, time.UTC)
}

func (c *composer) fail(err error) { c.err = cmp.Or(c.err, err) }

// textVariants는 늦게 만든 리포트의 글, 나이에 맞는 글, 기본 글의 차례입니다. 기본 글만 꼭 있습니다.
func (c *composer) textVariants() []string {
	age := c.ageGroup()
	var out []string
	if c.isLate() {
		if age != "" {
			out = append(out, ".late."+age)
		}
		out = append(out, ".late")
	}
	if age != "" {
		out = append(out, "."+age)
	}
	return append(out, "")
}

// isLate는 해의 첫 석 달이 끝난 뒤에 만드는지입니다.
func (c *composer) isLate() bool {
	return !c.madeOn.Before(toDate(c.reading.year.GetMonths()[lateMonths].GetStart()))
}

// find는 이 사람에게 가장 맞는 문장을 찾습니다.
func (c *composer) find(slot, key string, params values) (sentence, bool) {
	for _, variant := range c.variants {
		if found, ok := c.texts(slot, key+variant, params); ok {
			return found, true
		}
	}
	return nil, false
}

// say는 꼭 있어야 하는 문장입니다.
func (c *composer) say(slot, key string, params values) sentence {
	found, ok := c.find(slot, key, params)
	if !ok {
		c.fail(fmt.Errorf("문장 %s가 없습니다", key))
	}
	return found
}

// editionKey는 그해에만 맞는 문장의 슬롯과 키입니다.
func (c *composer) editionKey(slot string, key ...string) (string, string) {
	slot = c.edition.slots + "." + slot
	return slot, slot + "." + strings.Join(key, ".")
}

// editionText는 그해에만 맞는 문장입니다.
func (c *composer) editionText(slot string, key ...string) sentence {
	slot, name := c.editionKey(slot, key...)
	return c.say(slot, name, nil)
}

// optionalEditionText는 그해에만 맞는 문장 가운데 없어도 되는 것입니다. 없으면 빈 문장입니다.
func (c *composer) optionalEditionText(slot, key string, params values) sentence {
	slot, name := c.editionKey(slot, key)
	found, _ := c.find(slot, name, params)
	return found
}

// text는 문장들을 띄어쓰기로 이어 한 단락으로 만듭니다. 빈 문장은 건너뜁니다.
func (c *composer) text(sentences ...sentence) gen.ReportText {
	segments := []gen.Segment{}
	for _, s := range sentences {
		if len(s) > 0 && len(segments) > 0 {
			segments = append(segments, gen.Segment{Text: " "})
		}
		segments = append(segments, toSegments(s)...)
	}
	return withLead(segments)
}

func toSegments(s sentence) []gen.Segment {
	out := make([]gen.Segment, len(s))
	for i, part := range s {
		out[i] = gen.Segment{Text: part.Text}
		if part.Term != "" {
			out[i].Term = &part.Term
		}
	}
	return out
}

// withLead는 첫 문장이 끝나는 곳에서 조각을 나누고, 첫 문장이 몇 조각인지 적습니다. 한 문장뿐이면 모든 조각입니다.
func withLead(segments []gen.Segment) gen.ReportText {
	for i, segment := range segments {
		last := i == len(segments)-1
		end := sentenceEnd(segment.Text, last || strings.HasPrefix(segments[i+1].Text, " "))
		if end < 0 {
			continue
		}
		if end < len(segment.Text) {
			lead, rest := segment, segment
			lead.Text, rest.Text = segment.Text[:end], segment.Text[end:]
			segments = slices.Replace(segments, i, i+1, lead, rest)
		}
		count := i + 1
		return gen.ReportText{Segments: segments, LeadCount: &count}
	}
	count := len(segments)
	return gen.ReportText{Segments: segments, LeadCount: &count}
}

// sentenceEnd는 text 안에서 첫 문장이 끝나는 자리입니다. 없으면 -1입니다.
// 마침표, 물음표, 느낌표 다음이 띄어쓰기일 때만 문장의 끝이라 "3.5" 같은 수는 나누지 않습니다.
// spaceAfter는 text 바로 뒤가 띄어쓰기거나 글의 끝인지입니다.
func sentenceEnd(text string, spaceAfter bool) int {
	for i := range len(text) {
		if !strings.ContainsRune(".?!", rune(text[i])) {
			continue
		}
		if next := i + 1; next < len(text) && text[next] == ' ' || next == len(text) && spaceAfter {
			return next
		}
	}
	return -1
}

func (c *composer) dayStem() string { return enumName(c.reading.chart.GetPillars().GetDay().GetStem()) }

func (c *composer) yongsin() enginev1.Element { return c.reading.chart.GetYongsin().GetYongsin() }

// tone은 한 해의 흐름에 맞춘 말투(글 키)입니다. 첫머리와 맺음이 같은 것을 씁니다.
func (c *composer) tone() string {
	if c.reading.year.GetReading().GetFlow() == enginev1.LuckFlow_LUCK_FLOW_CAUTION {
		return "careful"
	}
	return "open"
}

func (c *composer) headline() gen.ReportText {
	return c.text(c.editionText("headline", c.dayStem(), c.tone()))
}

// glance는 한 해를 한눈에 보는 석 줄입니다. 힘낼 달은 흐름이 good인 달, 조심할 달은 caution인 달에서만 고릅니다.
func (c *composer) glance() *gen.ReportGlance {
	return &gen.ReportGlance{
		Good:     c.glanceGood(),
		Caution:  c.glanceCaution(),
		Remember: c.text(c.editionText("remember", c.dayStem(), c.tone())),
	}
}

// glanceMonth의 글은 그달의 달 글과 같은 까닭을 말하도록 천간과 지지마다 따로 있습니다(AQ10-R5).
func (c *composer) glanceMonth(kind string, month *enginev1.MonthLuck) gen.ReportGlanceMonth {
	start, end := date(month.GetStart()), date(month.GetEnd())
	branch := string(c.pillar(month.GetReading().GetPillar()).Branch)
	return gen.ReportGlanceMonth{Start: &start, End: &end, Text: c.text(c.editionText("glance", c.dayStem(), branch, kind))}
}

// glanceGood은 가장 힘낼 달입니다. 비슷하게 좋은 달의 날짜를 함께 담고, 남은 달에 좋은 달이 없으면 지나온 가장 좋은 달을 담습니다.
func (c *composer) glanceGood() gen.ReportGlanceMonth {
	const good = enginev1.LuckFlow_LUCK_FLOW_GOOD
	best := c.byStrength(monthsAhead(c.reading.year.GetMonths(), c.madeOn), good)
	if len(best) == 0 {
		return c.glancePassed(c.byStrength(c.monthsPassed(), good))
	}
	out := c.glanceMonth("good", best[0])
	similar := similarMonths(best)
	shown := similar[:min(maxSimilarMonths, len(similar))]
	slices.SortFunc(shown, byStart)
	out.Periods = ptr(periodsOf(shown))
	if len(shown) > 1 {
		out.Similar = &gen.ReportGlanceSimilar{Text: c.similarText(len(similar))}
		for _, month := range shown {
			if month != best[0] {
				out.Similar.Months = append(out.Similar.Months, gen.ReportSimilarMonth{
					Start: date(month.GetStart()), End: date(month.GetEnd()), Text: c.glanceMonth("good", month).Text,
				})
			}
		}
	}
	return out
}

// similarText는 비슷하게 좋은 달의 머리말입니다. count는 가장 좋은 달을 넣은 수이고, 다 보이지 못하면 더 있다고 말합니다.
func (c *composer) similarText(count int) gen.ReportText {
	key := map[int]string{2: "two", 3: "three"}[count]
	if count > maxSimilarMonths {
		key = "more"
	}
	return c.text(c.say("new_year.glance_similar", "new_year.glance.good.similar."+key, nil))
}

// glancePassed는 남은 달에 좋은 달이 없을 때의 가장 힘낼 때입니다. 지나온 가장 좋은 달을 말합니다(AQ11-R1).
// 남은 날 가운데 가장 좋은 날은 화면이 specialDays.best로 크게 보여 글에서 되풀이하지 않습니다.
func (c *composer) glancePassed(passed []*enginev1.MonthLuck) gen.ReportGlanceMonth {
	if len(passed) == 0 {
		c.fail(errors.New("한 해에 좋은 달이 없습니다"))
		return gen.ReportGlanceMonth{}
	}
	month := periodsOf(passed[:1])[0]
	editionSlot, key := c.editionKey("glance", c.dayStem(), "passed")
	text := c.text(c.say(editionSlot, key, values{"month_date": c.dateText(month.Start.Time)}))
	return gen.ReportGlanceMonth{Passed: &month, Text: text}
}

// glanceCaution은 가장 조심할 달입니다. 그달과 점수가 같은 달, 그 달들과 이어진 조심할 달을 함께 담습니다(AQ11-S1, R2).
// 조심할 때가 떨어져 있으면 때마다 글이 하나씩 있습니다(AQ13-R2).
func (c *composer) glanceCaution() gen.ReportGlanceMonth {
	const caution = enginev1.LuckFlow_LUCK_FLOW_CAUTION
	ahead := monthsAhead(c.reading.year.GetMonths(), c.madeOn)
	hardest := c.byStrength(ahead, caution)
	if len(hardest) == 0 {
		return c.noCautionLeft()
	}
	runs := cautionRuns(ahead, scoreOf(hardest[0]))
	out := c.glanceMonth("caution", hardest[0])
	out.Periods = ptr(periodsOf(slices.Concat(runs...)))
	if len(runs) > 1 {
		out.Similar = &gen.ReportGlanceSimilar{Text: c.text(c.say("new_year.glance_similar", "new_year.glance.caution.similar.two", nil))}
	}
	for _, run := range runs {
		month := c.byStrength(run, caution)[0]
		text := c.cautionText(month, run)
		if month == hardest[0] {
			out.Text = text
			continue
		}
		out.Similar.Months = append(out.Similar.Months, gen.ReportSimilarMonth{Start: date(month.GetStart()), End: date(month.GetEnd()), Text: text})
	}
	return out
}

// noCautionLeft는 남은 달에 조심할 달이 없을 때의 글입니다. 조심할 달이 며칠 남아 있으면 모두 지났다고 하지 않습니다(AQ11-R6).
func (c *composer) noCautionLeft() gen.ReportGlanceMonth {
	const slot, key = "new_year.glance", "new_year.glance.caution.none"
	left := monthsLeft(c.reading.year.GetMonths(), c.madeOn)
	if len(left) > 0 && isCautionMonth(left[0]) {
		return gen.ReportGlanceMonth{Text: c.text(c.say(slot, key+".ending", nil))}
	}
	return gen.ReportGlanceMonth{Text: c.text(c.say(slot, key, nil))}
}

// cautionText는 이어진 때(run)에서 가장 조심할 달의 글입니다. 이어진 달이 더 있으면, 글이 어느 달 이야기인지 먼저 말합니다.
func (c *composer) cautionText(hardest *enginev1.MonthLuck, run []*enginev1.MonthLuck) gen.ReportText {
	const slot = "new_year.glance"
	branch := string(c.pillar(hardest.GetReading().GetPillar()).Branch)
	text := c.editionText("glance", c.dayStem(), branch, "caution")
	key := cautionLead(hardest, run)
	if key == "" {
		return c.text(text)
	}
	start := values{"month_date": c.dateText(toDate(hardest.GetStart()))}
	return c.text(c.say(slot, slot+".caution."+key, start), text)
}

// cautionLead는 조심할 때의 머리말 키입니다. 한 달뿐이면 빈 문자열입니다.
// 이어진 달의 점수가 똑같으면 한 달만 "가장"이라고 하지 않도록 키를 나눕니다(AQ11-R2).
func cautionLead(hardest *enginev1.MonthLuck, run []*enginev1.MonthLuck) string {
	key := map[int]string{2: "run.two", 3: "run.three"}[len(run)]
	isTied := slices.ContainsFunc(run, func(m *enginev1.MonthLuck) bool { return m != hardest && scoreOf(m) == scoreOf(hardest) })
	if key != "" && isTied {
		key += ".tied"
	}
	return key
}

// monthsPassed는 앞일로 말하지 않는 달입니다. 끝난 달과 거의 끝난 달입니다.
func (c *composer) monthsPassed() []*enginev1.MonthLuck {
	months := c.reading.year.GetMonths()
	return months[:len(months)-len(monthsAhead(months, c.madeOn))]
}

// daysLeftIn은 만든 날보다 먼저 시작해 아직 끝나지 않은 달의 남은 날 수입니다. 그 밖의 달은 nil입니다.
func (c *composer) daysLeftIn(month *enginev1.MonthLuck) *int {
	if !toDate(month.GetStart()).Before(c.madeOn) || toDate(month.GetEnd()).Before(c.madeOn) {
		return nil
	}
	return ptr(daysUntilEnd(month, c.madeOn))
}

// byStrength는 months에서 흐름이 flow인 달을 그 흐름이 뚜렷한 차례로 돌려줍니다.
// 점수, 그달 날들의 평균, 이른 달 차례입니다.
func (c *composer) byStrength(months []*enginev1.MonthLuck, flow enginev1.LuckFlow) []*enginev1.MonthLuck {
	months = slices.DeleteFunc(slices.Clone(months), func(m *enginev1.MonthLuck) bool {
		return m.GetReading().GetFlow() != flow
	})
	clearer := func(a, b float64) int { return cmp.Compare(b, a) }
	if flow == enginev1.LuckFlow_LUCK_FLOW_CAUTION {
		clearer = cmp.Compare[float64]
	}
	slices.SortStableFunc(months, func(a, b *enginev1.MonthLuck) int {
		return cmp.Or(
			clearer(float64(scoreOf(a)), float64(scoreOf(b))),
			clearer(c.averageDay(a), c.averageDay(b)),
		)
	})
	return months
}

// maxSimilarMonths는 가장 좋은 달을 넣어 함께 보이는 달의 수입니다.
const maxSimilarMonths = 3

// similarMonths는 뚜렷한 차례로 놓인 months에서 첫째와 비슷하게 좋은 달입니다. 첫째를 넣고, 차례는 그대로입니다.
// 첫째와 점수가 같은 달이 있으면 그 달들이고, 첫째가 혼자면 1점 아래까지입니다(AQ11-S1, S3).
func similarMonths(months []*enginev1.MonthLuck) []*enginev1.MonthLuck {
	least := scoreOf(months[0])
	if len(months) > 1 && scoreOf(months[1]) < least {
		least--
	}
	return slices.DeleteFunc(slices.Clone(months), func(m *enginev1.MonthLuck) bool { return scoreOf(m) < least })
}

func byStart(a, b *enginev1.MonthLuck) int {
	return toDate(a.GetStart()).Compare(toDate(b.GetStart()))
}

// cautionRuns는 이어진 조심할 달의 묶음 가운데 점수가 hardest인 달이 하나라도 든 것입니다. months는 날짜 순서입니다.
func cautionRuns(months []*enginev1.MonthLuck, hardest int) [][]*enginev1.MonthLuck {
	var out [][]*enginev1.MonthLuck
	for len(months) > 0 {
		end := slices.IndexFunc(months, func(m *enginev1.MonthLuck) bool {
			return m.GetReading().GetFlow() != enginev1.LuckFlow_LUCK_FLOW_CAUTION
		})
		if end < 0 {
			end = len(months)
		}
		run := months[:end]
		if slices.ContainsFunc(run, func(m *enginev1.MonthLuck) bool { return scoreOf(m) == hardest }) {
			out = append(out, run)
		}
		months = months[min(end+1, len(months)):]
	}
	return out
}

// periodsOf는 날짜 순서로 놓인 달을 기간으로 바꿉니다. 잇따르는 달은 한 덩이로 묶습니다.
func periodsOf(months []*enginev1.MonthLuck) []gen.ReportPeriod {
	var out []gen.ReportPeriod
	for _, m := range months {
		start, end := date(m.GetStart()), date(m.GetEnd())
		if last := len(out) - 1; last >= 0 && daysBetween(out[last].End.Time, start.Time) == 1 {
			out[last].End = end
			continue
		}
		out = append(out, gen.ReportPeriod{Start: start, End: end})
	}
	return out
}

// averageDay는 그달 날들의 평균 점수입니다.
func (c *composer) averageDay(month *enginev1.MonthLuck) float64 {
	sum, count := 0, 0
	for _, d := range c.reading.days {
		if date := toDate(d.GetDate()); !date.Before(toDate(month.GetStart())) && !date.After(toDate(month.GetEnd())) {
			sum += int(d.GetScore())
			count++
		}
	}
	return float64(sum) / float64(max(count, 1))
}

func (c *composer) natal() gen.ReportNatal {
	const slot = "new_year.natal"
	pillars := c.reading.chart.GetPillars()
	strength := contractEnum[gen.StrengthLevel](c, c.reading.chart.GetStrength().GetLevel())
	yongsin := contractEnum[gen.FiveElement](c, c.yongsin())
	out := gen.ReportNatal{
		Pillars:  gen.ChartPillars{Year: c.pillar(pillars.GetYear()), Month: c.pillar(pillars.GetMonth()), Day: c.pillar(pillars.GetDay())},
		Strength: strength, Yongsin: yongsin,
		Paragraphs: []gen.ReportText{
			c.text(c.say(slot, slot+".day_stem."+c.dayStem(), nil)),
			c.text(
				c.say(slot, slot+".strength."+string(strength), nil),
				c.say(slot, slot+".yongsin."+c.yongsinGroup(), c.yongsinValue()),
			),
		},
	}
	if pillars.GetHour() != nil {
		hour := c.pillar(pillars.GetHour())
		out.Pillars.Hour = &hour
	}
	if year := c.sajuYear(); year != c.bornOn.Year() || c.reading.beforeLunarNewYear {
		params := values{"year": {Kind: render.ValueText, Text: strconv.Itoa(year)}}
		out.YearNote = ptr(c.text(c.say("new_year.natal_year", slot+".year_note", params)))
	}
	return out
}

// sajuYear는 사주에서 보는 태어난 해입니다. 해가 입춘에 바뀌어, 입춘 전에 태어났으면 생일의 앞 해입니다(AQ13-S2).
func (c *composer) sajuYear() int {
	const branches, firstYear = 12, 4 // 서기 4년이 자(子)년입니다.
	year := c.bornOn.Year()
	calendarBranch := enginev1.Branch((year-firstYear)%branches + 1)
	if c.reading.chart.GetPillars().GetYear().GetBranch() != calendarBranch {
		return year - 1
	}
	return year
}

// yongsinGroup은 용신 오행이 든 십성 묶음입니다.
func (c *composer) yongsinGroup() string {
	for _, g := range c.reading.year.GetReading().GetGroups() {
		if g.GetRole() == enginev1.YongsinRole_YONGSIN_ROLE_YONGSIN {
			return enumName(g.GetGroup())
		}
	}
	c.fail(errors.New("용신이 든 십성 묶음이 없습니다"))
	return ""
}

func (c *composer) daeun() gen.ReportDaeun {
	const slot = "new_year.daeun"
	period := c.reading.year.GetDaeun()
	if period == nil {
		return gen.ReportDaeun{Paragraphs: []gen.ReportText{c.text(c.say(slot, slot+"."+c.missingDaeun(), nil))}}
	}
	start := int(period.GetStartYear())
	end := start + daeunYears - 1
	var change sentence
	switch c.edition.year {
	case start:
		change = c.say(slot, slot+".change.starts", nil)
	case end:
		change = c.say(slot, slot+".change.last", nil)
	}
	out := gen.ReportDaeun{
		Period:     &gen.ReportDaeunPeriod{Pillar: c.pillar(period.GetPillar()), StartYear: start, EndYear: end},
		Paragraphs: []gen.ReportText{c.text(c.say(slot, slot+".now."+enumName(period.GetStemTenGod()), nil), change)},
	}
	// 대운과 해의 글자가 겹칠 때만 덧붙입니다(AQ8-R13).
	if overlap := c.reading.year.GetDaeunOverlap(); overlap != nil {
		out.Paragraphs = append(out.Paragraphs, c.text(c.say(slot, slot+".overlap."+enumName(overlap.GetKind()), nil)))
	}
	return out
}

// missingDaeun은 대운이 없는 해가 첫 대운 전인지 마지막 대운 뒤인지입니다.
func (c *composer) missingDaeun() string {
	periods := c.reading.chart.GetDaeun().GetPeriods()
	if len(periods) > 0 && int(periods[0].GetStartYear()) <= c.edition.year {
		return "after_last"
	}
	return "before_first"
}

// theme은 올해의 이름과 풀이입니다. good은 한눈에의 가장 힘이 붙는 때입니다.
func (c *composer) theme(good gen.ReportGlanceMonth) gen.ReportTheme {
	const roleSlot, meetSlot = "new_year.year_role", "new_year.year_meet"
	year := c.reading.year.GetReading()
	out := gen.ReportTheme{
		Title: c.text(c.editionText("title", c.dayStem())),
		Paragraphs: []gen.ReportText{
			c.text(c.editionText("stem", c.dayStem()), c.say(roleSlot, "new_year.year.stem_role."+letterKey(year.GetStem()), nil), c.whenText(good)),
			c.text(c.editionText("branch", c.dayStem()), c.say(roleSlot, "new_year.year.branch_role."+letterKey(year.GetBranch()), nil)),
		},
		Meetings: []gen.ReportMeeting{},
	}
	for _, m := range yearMeetings(meetings(year.GetRelations())) {
		out.Meetings = append(out.Meetings, c.meeting(m, meetSlot, "new_year.year.meet."))
	}
	if len(out.Meetings) == 0 {
		key := "new_year.year.meet.none"
		if !c.timeKnown() {
			key += ".time_unknown"
		}
		out.Paragraphs = append(out.Paragraphs, c.text(c.say(meetSlot, key, nil)))
	}
	return out
}

// letterKey는 해의 글자 하나의 글 키(십성 묶음과 역할)입니다.
// whenText는 올해의 이름을 가장 힘이 붙는 때에 꺼내 보라고 권하는 문장입니다.
// 비슷하게 좋은 때가 여럿이면 아직 시작하지 않은 첫 때를 말하고, 모두 시작했으면 없습니다(AQ14-R2).
func (c *composer) whenText(good gen.ReportGlanceMonth) sentence {
	if good.Periods == nil {
		return nil
	}
	for _, period := range *good.Periods {
		if !period.Start.Before(c.madeOn) {
			return c.optionalEditionText("when", c.dayStem(), values{"month_date": c.dateText(period.Start.Time)})
		}
	}
	return nil
}

func letterKey(letter *enginev1.LuckTenGod) string {
	return enumName(groupOf(letter.GetTenGod())) + "." + enumName(letter.GetRole())
}

func (c *composer) timeKnown() bool { return c.reading.chart.GetPillars().GetHour() != nil }

func (c *composer) meeting(m meeting, slot, keyPrefix string) gen.ReportMeeting {
	return gen.ReportMeeting{
		Kind: gen.RelationKind(m.kind), NatalPosition: gen.Position(m.position),
		Text: c.text(c.say(slot, keyPrefix+m.kind+"."+m.palace(), nil)),
	}
}

func (c *composer) topics() []gen.ReportTopic {
	const slot = "new_year.topic"
	out := make([]gen.ReportTopic, len(topics))
	for i, topic := range topics {
		state := c.group(c.reading.year.GetReading(), topic.group)
		key := strings.Join([]string{slot, string(topic.kind), enumName(state.GetLevel()), welcome(state.GetRole())}, ".")
		body := []sentence{c.topicText(topic.kind, key, state.GetNatalCount())}
		if topic.kind == "work" {
			body = slices.Insert(body, 0, c.optionalEditionText("work_link", c.dayStem(), nil))
		}
		if topic.kind == "rest" {
			body = append(body, c.say("new_year.topic_recover", slot+".rest.recover."+c.yongsinGroup(), nil))
		}
		out[i] = gen.ReportTopic{
			Topic:         topic.kind,
			Paragraphs:    []gen.ReportText{c.text(body...)},
			NotableMonths: []gen.ReportNotableMonth{},
		}
		for _, notable := range c.notableMonths(monthsAhead(c.reading.year.GetMonths(), c.madeOn), topic.group, state.GetRole()) {
			text := c.text(c.say("new_year.topic_month", slot+"."+string(topic.kind)+".month."+string(notable.Kind), nil))
			notable.Text = &text
			out[i].NotableMonths = append(out[i].NotableMonths, notable)
		}
	}
	return out
}

// topicText는 주제의 바탕 글입니다. 일, 돈, 사람은 그 십성이 타고난 사주에 몇 글자 있는지로도 나눕니다(AQ11-R4, R6).
// 나눈 글이 없으면 나누지 않은 글을 씁니다.
func (c *composer) topicText(topic gen.ReportTopicKind, key string, natalCount int32) sentence {
	const slot = "new_year.topic"
	if topic != "rest" {
		if text, ok := c.find(slot, key+"."+natalAmount(natalCount), nil); ok {
			return text
		}
	}
	return c.say(slot, key, nil)
}

// natalAmount는 타고난 글자 수의 갈래입니다.
func natalAmount(count int32) string {
	switch count {
	case 0:
		return "none"
	case 1:
		return "one"
	default:
		return "many"
	}
}

// welcome은 기운이 이 사람에게 반가운 정도(글 키)입니다.
func welcome(role enginev1.YongsinRole) string {
	switch role {
	case enginev1.YongsinRole_YONGSIN_ROLE_YONGSIN, enginev1.YongsinRole_YONGSIN_ROLE_HUISIN:
		return "welcome"
	case enginev1.YongsinRole_YONGSIN_ROLE_GISIN:
		return "heavy"
	default:
		return "plain"
	}
}

// hasTurned는 그해의 첫날(입춘)에 만 age세가 되었는지입니다.
func (c *composer) hasTurned(age int) bool {
	return !dayOf(c.bornOn).AddDate(age, 0, 0).After(toDate(c.reading.year.GetStart()))
}

// ageGroup은 나이에 맞는 글의 이름입니다. 만 19세부터 39세까지는 기본 글이라 비어 있습니다.
func (c *composer) ageGroup() string {
	switch {
	case c.hasTurned(seniorAge):
		return "senior"
	case c.hasTurned(middleAge):
		return "middle"
	case c.hasTurned(adultAge):
		return ""
	default:
		return "teen"
	}
}

func (c *composer) group(r *enginev1.LuckReading, group enginev1.TenGodGroup) *enginev1.LuckGroupState {
	for _, state := range r.GetGroups() {
		if state.GetGroup() == group {
			return state
		}
	}
	c.fail(fmt.Errorf("십성 묶음 %s의 풀이가 없습니다", group))
	return nil
}

// notableMonths는 한 주제에서 눈여겨볼 달을 months에서 고릅니다. 잘 풀리는 달(good)이나 챙길 것이 많은 달(busy) 하나와 조심할 달 하나까지입니다.
// 열두 달의 글은 그달 지지의 십성으로 쓰여서, 그 십성이 주제의 묶음에 드는 달에서만 고릅니다(AQ8-R15).
// months는 아직 끝나지 않은 달이라, 늦게 만들면 없을 수 있습니다.
// 흐름이 보통인 달은 묶음이 반가운 기운일 때만 good입니다. 기신이면 good과 caution을 내지 않습니다(AQ8-R6, R16).
// 잘 풀리는 달이 여럿이면 한눈에와 같은 차례로 가장 뚜렷한 달을 골라, 둘이 다른 달을 말하지 않게 합니다(AQ13-R5).
func (c *composer) notableMonths(months []*enginev1.MonthLuck, group enginev1.TenGodGroup, role enginev1.YongsinRole) []gen.ReportNotableMonth {
	const good, neutral, caution = enginev1.LuckFlow_LUCK_FLOW_GOOD, enginev1.LuckFlow_LUCK_FLOW_NEUTRAL, enginev1.LuckFlow_LUCK_FLOW_CAUTION
	pick := func(kind gen.ReportNotableMonthKind, flows ...enginev1.LuckFlow) []gen.ReportNotableMonth {
		candidates := months
		if kind == "good" {
			candidates = slices.Concat(c.byStrength(months, good), months)
		}
		month := pickMonth(candidates, group, flows...)
		if month == nil {
			return nil
		}
		return []gen.ReportNotableMonth{{Kind: kind, Start: date(month.GetStart()), End: date(month.GetEnd())}}
	}
	switch welcome(role) {
	case "heavy":
		return pick("busy", caution, neutral)
	case "welcome":
		return append(pick("good", good, neutral), pick("caution", caution)...)
	default:
		main := pick("good", good)
		if main == nil {
			main = pick("busy", neutral)
		}
		return append(main, pick("caution", caution)...)
	}
}

// pickMonth는 지지의 십성이 group에 들고 흐름이 flows에 있는 달 하나입니다. flows의 앞에 있는 흐름, months의 앞에 있는 달 차례로 고릅니다.
func pickMonth(months []*enginev1.MonthLuck, group enginev1.TenGodGroup, flows ...enginev1.LuckFlow) *enginev1.MonthLuck {
	for _, flow := range flows {
		for _, month := range months {
			if month.GetReading().GetFlow() == flow && groupOf(month.GetReading().GetBranch().GetTenGod()) == group {
				return month
			}
		}
	}
	return nil
}

// groupOf는 십성이 든 묶음입니다. 엔진 enum에서 묶음은 십성 두 개씩을 차례로 묶은 것입니다.
func groupOf(tenGod enginev1.TenGod) enginev1.TenGodGroup {
	return enginev1.TenGodGroup((tenGod + 1) / 2)
}

// months는 열두 달입니다. 이미 끝난 달은 돌아보는 짧은 글만 내고 만남은 내지 않습니다(AQ10-R5).
func (c *composer) months() []gen.ReportMonth {
	months := c.reading.year.GetMonths()
	meets := monthMeetings(months, c.peopleMonths())
	out := make([]gen.ReportMonth, len(months))
	for i, month := range months {
		pillar := c.pillar(month.GetReading().GetPillar())
		flow := contractEnum[gen.ReportMonthFlow](c, month.GetReading().GetFlow())
		past := toDate(month.GetEnd()).Before(c.madeOn)
		out[i] = gen.ReportMonth{
			Pillar: pillar, Start: date(month.GetStart()), End: date(month.GetEnd()), Flow: flow, Past: &past,
			DaysLeft: c.daysLeftIn(month),
		}
		if past {
			out[i].Text = c.pastMonthText(pillar.Branch, flow)
			continue
		}
		if left := out[i].DaysLeft; left != nil && *left <= endingDays {
			out[i].Text = c.endingMonthText(month, *left)
			continue
		}
		out[i].Text = c.monthText(pillar.Branch, flow)
		if m, ok := meets[i]; ok {
			meeting := c.meeting(m, "new_year.month_meet", "new_year.month.meet.")
			out[i].Meeting = &meeting
		}
	}
	return out
}

// monthText는 한 달의 글입니다. 흐름이 뚜렷한 달은 그 흐름에 맞춰 통째로 따로 쓴 글입니다(AQ10-R2).
func (c *composer) monthText(branch gen.Branch, flow gen.ReportMonthFlow) gen.ReportText {
	return c.text(c.editionText("month", append([]string{c.dayStem()}, monthKey(branch, flow)...)...))
}

func (c *composer) pastMonthText(branch gen.Branch, flow gen.ReportMonthFlow) gen.ReportText {
	return c.text(c.editionText("month_past", append([]string{c.dayStem()}, monthKey(branch, flow)...)...))
}

// endingMonthText는 거의 끝난 달의 글입니다. 며칠 남았는지와 그 안에 할 일 하나를 말합니다.
func (c *composer) endingMonthText(month *enginev1.MonthLuck, daysLeft int) gen.ReportText {
	const slot = "new_year.month_ending"
	group := enumName(groupOf(month.GetReading().GetBranch().GetTenGod()))
	return c.text(c.say(slot, slot+"."+group, values{"days": number(daysLeft), "end_date": c.dateText(toDate(month.GetEnd()))}))
}

// monthsAheadText는 남은 달의 머리글입니다. 끝난 달이 없거나 앞일로 말할 달이 없으면 nil입니다.
func (c *composer) monthsAheadText() *gen.ReportText {
	const lastMonths = 3
	months := c.reading.year.GetMonths()
	left, ahead := monthsLeft(months, c.madeOn), monthsAhead(months, c.madeOn)
	if len(left) == len(months) || len(ahead) == 0 {
		return nil
	}
	when := "late"
	if len(left) <= lastMonths {
		when = "last"
	}
	return ptr(c.text(c.editionText("ahead", c.dayStem(), when, flowMix(ahead))))
}

// monthsPastText는 지나온 달을 묶는 글입니다. 끝난 달이 셋보다 적으면 nil입니다(AQ11-R1).
func (c *composer) monthsPastText() *gen.ReportText {
	const leastPast = 3
	months := c.reading.year.GetMonths()
	past := months[:len(months)-len(monthsLeft(months, c.madeOn))]
	if len(past) < leastPast {
		return nil
	}
	params := values{}
	if best := c.byStrength(past, enginev1.LuckFlow_LUCK_FLOW_GOOD); len(best) > 0 {
		params["good_date"] = c.dateText(toDate(best[0].GetStart()))
	}
	if hardest := c.byStrength(past, enginev1.LuckFlow_LUCK_FLOW_CAUTION); len(hardest) > 0 {
		params["caution_date"] = c.dateText(toDate(hardest[0].GetStart()))
	}
	slot, key := c.editionKey("past", c.dayStem(), flowMix(past))
	return ptr(c.text(c.say(slot, key, params)))
}

// flowMix는 달들에 좋은 달과 조심할 달 가운데 무엇이 있는지를 글 키로 나타냅니다.
func flowMix(months []*enginev1.MonthLuck) string {
	has := func(flow enginev1.LuckFlow) bool {
		return slices.ContainsFunc(months, func(m *enginev1.MonthLuck) bool { return m.GetReading().GetFlow() == flow })
	}
	good, caution := has(enginev1.LuckFlow_LUCK_FLOW_GOOD), has(enginev1.LuckFlow_LUCK_FLOW_CAUTION)
	switch {
	case good && caution:
		return "mixed"
	case good:
		return "good"
	case caution:
		return "caution"
	default:
		return "plain"
	}
}

// monthKey는 달 글의 키에서 그달을 말하는 부분입니다. 흐름은 뚜렷할 때만 붙습니다.
func monthKey(branch gen.Branch, flow gen.ReportMonthFlow) []string {
	if flow == "neutral" {
		return []string{string(branch)}
	}
	return []string{string(branch), string(flow)}
}

// peopleMonths는 언제 만들든 관계 주제에서 꼽을 수 있는 달과 그 종류(달의 순서 → 종류)입니다.
// 만드는 날에 꼽은 달만 보면, 이미 지난 달에 붙는 만남이 만드는 날에 따라 달라집니다.
func (c *composer) peopleMonths() map[int]gen.ReportNotableMonthKind {
	const group = enginev1.TenGodGroup_TEN_GOD_GROUP_BIGYEOP
	months := c.reading.year.GetMonths()
	role := c.group(c.reading.year.GetReading(), group).GetRole()
	out := map[int]gen.ReportNotableMonthKind{}
	for from := range months {
		for _, notable := range c.notableMonths(months[from:], group, role) {
			i := slices.IndexFunc(months, func(m *enginev1.MonthLuck) bool { return date(m.GetStart()) == notable.Start })
			out[i] = notable.Kind
		}
	}
	return out
}

// calendar는 하루하루 달력입니다. 수는 만드는 날부터(그해 전이면 첫날부터) 셉니다.
func (c *composer) calendar(days []day) gen.ReportCalendar {
	var counts gen.ReportLevelCounts
	from, key := days[0].date, "new_year.calendar"
	if c.madeOn.After(from) {
		from, key = c.madeOn, "new_year.calendar.left"
	}
	out := gen.ReportCalendar{Days: make([]gen.ReportDay, len(days))}
	for i, d := range days {
		level := contractEnum[gen.LuckLevel](c, d.level)
		out.Days[i] = gen.ReportDay{Date: openapi_types.Date{Time: d.date}, LuckLevel: level}
		if d.date.Before(from) {
			continue
		}
		switch level {
		case "very_good":
			counts.VeryGood++
		case "good":
			counts.Good++
		case "neutral":
			counts.Neutral++
		case "caution":
			counts.Caution++
		}
	}
	out.Counts, out.CountsFrom = counts, &openapi_types.Date{Time: from}
	parts := []sentence{c.say("new_year.calendar", key, values{
		"good_days": number(counts.VeryGood + counts.Good), "caution_days": number(counts.Caution),
	})}
	if c.hasGoodDayInCaution(days) {
		note, _ := c.find("new_year.calendar", "new_year.calendar.good_in_caution", nil)
		parts = append(parts, note)
	}
	out.Text = c.text(parts...)
	return out
}

// hasGoodDayInCaution은 앞으로의 조심할 달에 잘 풀리는 날이 남아 있는지입니다.
// 달의 흐름과 날의 등급은 따로 세어 거의 모든 사람에게 있습니다.
func (c *composer) hasGoodDayInCaution(days []day) bool {
	ahead := monthsAhead(c.reading.year.GetMonths(), c.madeOn)
	return slices.ContainsFunc(daysLeft(days, c.madeOn), func(d day) bool {
		return d.hardMonth && d.isGood() && d.isPickable() && slices.Contains(ahead, monthOf(c.reading.year.GetMonths(), d.date))
	})
}

func number(n int) render.Value { return render.Value{Kind: render.ValueNumber, Text: strconv.Itoa(n)} }

// specialDays는 남은 날에서 특별한 날을 고릅니다. 하나만 고르는 것은 그해 안에서 먼저 고르고, 없을 때만 풀이의 끝까지 봅니다(AQ10-R1).
// 약속의 날은 목록이라 풀이의 끝까지 모두 담습니다(AQ12-R9).
// 그래도 없는 종류는 뺍니다. 관계에서 조심하라고 한 달(hardMonth)에는 약속을 권하지 않습니다(AQ8-R13).
func (c *composer) specialDays(left []day, hardMonth *gen.ReportNotableMonth) gen.ReportSpecialDays {
	const slot = "new_year.day"
	var out gen.ReportSpecialDays
	ranges := [][]day{withinYear(left, c.edition.year), left}
	lengths := tripLengths
	if !c.hasTurned(adultAge) {
		lengths = teenTripLengths
	}
	trip, hasTrip := firstFound(ranges, func(days []day) ([]day, bool) { return bestTrip(days, lengths) })
	if best, ok := firstFound(ranges, bestDay); ok {
		out.Best = &gen.ReportBestDay{Date: openapi_types.Date{Time: best.date}, Text: c.bestText(best, trip)}
	}
	if hasTrip {
		direction, key := c.tripDirection()
		length := "long"
		if len(trip) == 2 {
			length = "two"
		}
		out.Trip = &gen.ReportTrip{
			Start: openapi_types.Date{Time: trip[0].date}, End: openapi_types.Date{Time: trip[len(trip)-1].date},
			Direction: direction,
			Text:      c.text(c.say(slot, slot+".trip."+key, c.yongsinValue()), c.tripReason(trip), c.say(slot, slot+".trip_length."+length, nil)),
		}
	}
	if promises := promiseDays(left, hardMonth); len(promises) > 0 {
		out.Promise = &gen.ReportPromiseDays{Text: c.text(c.say(slot, slot+".promise", nil)), Dates: datesOf(promises)}
	}
	if i := slices.IndexFunc(left, func(d day) bool { return d.sameName }); i >= 0 {
		level := contractEnum[gen.LuckLevel](c, left[i].level)
		out.SameName = &gen.ReportSameNameDay{
			Date: openapi_types.Date{Time: left[i].date}, LuckLevel: level,
			Text: c.sameNameText(left[i], level),
		}
	}
	return out
}

// bestText는 가장 좋은 날의 글입니다. 화면이 첫 문장을 할 일로 크게 보이므로, 그날에 맞는 권유를 먼저 쓰고 고른 까닭을 잇습니다(AQ12).
// 올해의 이름이나 귀인을 따르는 일은 까닭보다 먼저 나오면 할 일이 둘로 들려 맨 끝에 둡니다(AQ14).
func (c *composer) bestText(best bestChoice, trip []day) gen.ReportText {
	const slot = "new_year.day"
	advice := func(key string, params values) sentence { return c.say(slot, slot+".best."+key, params) }
	link := c.optionalEditionText("best_use", c.dayStem(), nil)
	// 귀인의 날은 돕는 사람이 드는 것이 까닭이라, 올해의 이름이 아니라 귀인을 따르는 일을 잇습니다(AQ14-R11).
	if best.kind == enginev1.DayKind_DAY_KIND_GWIIN_DAY {
		link, _ = c.find(slot, slot+".best_use.gwiin", nil)
	}
	var use sentence
	holiday, isHoliday := c.edition.holidayName(best.date)
	switch {
	case slices.ContainsFunc(trip, func(d day) bool { return d.date.Equal(best.date) }):
		use, link = advice("trip", nil), nil
	case isHoliday:
		use = advice("holiday", values{"holiday": {Kind: render.ValueText, Text: holiday}})
	case c.edition.isDayOff(best.date):
		use = advice("weekend", nil)
	case !c.hasTurned(adultAge) && isSchoolBreak(best.date):
		use = advice("school_break", nil)
	default:
		use = advice("weekday", nil)
	}
	return c.text(slices.Concat([]sentence{use}, c.bestReasons(best), []sentence{link})...)
}

// tripReason은 그때를 여행으로 고른 까닭입니다. 역마는 드는 날이 있을 때만 말합니다(AQ13, N11).
func (c *composer) tripReason(trip []day) sentence {
	const slot, key = "new_year.day", "new_year.day.trip_reason."
	var travelDates []string
	for _, d := range trip {
		if d.travel {
			travelDates = append(travelDates, c.dateText(d.date).Text)
		}
	}
	if len(travelDates) == 0 {
		return c.say(slot, key+"plain", nil)
	}
	return c.say(slot, key+"yeokma", values{"yeokma_dates": textValue(strings.Join(travelDates, ", "))})
}

func (c *composer) inCautionMonth(date time.Time) bool {
	return isCautionMonth(monthOf(c.reading.year.GetMonths(), date))
}

// sameNameText는 해, 달, 날의 간지가 같은 날의 글입니다. 조심할 달에 든 좋은 날이면 그 까닭을 덧붙이고,
// 무난한 날이면 평소처럼 지내라고 하지 않습니다(AQ13, N11).
// 화면에서 달력 아래에 있어 특별한 날보다 먼저 읽히므로 여기서 따로 말합니다(AQ11-S5).
func (c *composer) sameNameText(d day, level gen.LuckLevel) gen.ReportText {
	const slot = "new_year.day"
	isHardMonth, key := c.inCautionMonth(d.date), slot+".same_name."+string(level)
	if isHardMonth && level == "neutral" {
		key += ".caution_month"
	}
	parts := []sentence{c.editionText("day", c.edition.sameNameKey), c.say(slot, key, nil)}
	if isHardMonth && d.isGood() {
		parts = append(parts, c.dayNote("same_name", nil))
	}
	return c.text(parts...)
}

// bestReasons는 가장 좋은 날을 고른 까닭입니다. 등급 점수를 가장 크게 올린 날의 성격을 말하고, 덕일이 들면 덧붙입니다.
// 늦게 만들어 다른 성격의 날이 뽑히면 틀린 까닭을 말하지 않고 비웁니다(AQ8-R14).
func (c *composer) bestReasons(best bestChoice) []sentence {
	const slot, key = "new_year.day", "new_year.day.best_reason."
	if best.kind != enginev1.DayKind_DAY_KIND_YONGSIN_DAY && best.kind != enginev1.DayKind_DAY_KIND_GWIIN_DAY {
		return nil
	}
	reasons := []sentence{c.say(slot, key+enumName(best.kind), c.yongsinValue())}
	if best.virtues > 0 {
		virtue, ok := c.find(slot, key+"virtue."+virtueKey(best.day), nil)
		if !ok {
			virtue = c.say(slot, key+"virtue", nil)
		}
		reasons = append(reasons, virtue)
	}
	// 글이 "연말까지"의 날과 견주므로, 그해가 거의 지나 이듬해의 날을 고른 사람에게는 잇지 않습니다.
	if best.pick == "" || best.date.Year() > c.edition.year {
		return reasons
	}
	// 앞의 까닭은 점수가 같은 여러 날에 함께 맞는 말이라, 그 가운데 왜 이날인지를 잇습니다(AQ14-R7).
	pick, _ := c.find(slot, key+"pick."+best.pick, values{"count": number(best.tied)})
	return append(reasons, pick)
}

// virtueKey는 옛 책이 꼽은 좋은 날 가운데 어느 것인지의 글 키입니다.
func virtueKey(d day) string {
	virtues := d.engine.GetDayVirtues()
	switch {
	case len(virtues) > 1:
		return "both"
	case slices.Contains(virtues, enginev1.DayVirtue_DAY_VIRTUE_CHEONDEOK_DAY):
		return "cheondeok"
	default:
		return "woldeok"
	}
}

// yongsinValue는 이 사람에게 가장 필요한 기운(용신 오행)의 이름을 문장에 넣는 값입니다.
func (c *composer) yongsinValue() values {
	element := contractEnum[gen.FiveElement](c, c.yongsin())
	return values{"element": {Kind: render.ValueEnum, Enum: string(element)}}
}

// tripDirection은 용신 오행의 방위입니다. 土는 해의 지지가 丑이나 寅과 충하면 남서, 아니면 북동입니다(AQ8-R5, 엔진의 방위 규칙과 같음).
func (c *composer) tripDirection() (gen.Direction, string) {
	if d, ok := tripDirections[c.yongsin()]; ok {
		return d.direction, d.key
	}
	switch c.reading.year.GetReading().GetPillar().GetBranch() {
	case enginev1.Branch_BRANCH_MI, enginev1.Branch_BRANCH_SHIN:
		return "sw", "southwest"
	default:
		return "ne", "northeast"
	}
}

func (c *composer) rarity() *gen.ReportRarity {
	key := rarityKey(c.dayStem(), enumName(c.yongsin()), meetings(c.reading.year.GetReading().GetRelations()))
	const slot = "new_year.rarity"
	textKey := slot
	if !c.timeKnown() {
		textKey = slot + ".time_unknown"
	}
	oneIn, under := c.edition.rarity.oneIn(key, c.timeKnown())
	return &gen.ReportRarity{OneIn: oneIn, Under: under, Text: c.text(c.say(slot, textKey, nil))}
}

// wrap은 맺음입니다. 올해의 제목을 다시 부르고, 한눈에 본 두 달과 가장 좋은 날을 되짚습니다(AQ8-R12). 없는 것은 뺍니다.
func (c *composer) wrap(r gen.NewYearReport) gen.ReportText {
	const slot = "new_year.wrap_dates"
	parts := []sentence{c.editionText("wrap_open", c.dayStem()), c.wrapMonth("good", r.Glance.Good), c.wrapMonth("caution", r.Glance.Caution)}
	if best := r.SpecialDays.Best; best != nil {
		parts = append(parts, c.say(slot, slot+".best", values{"best_date": c.dateText(best.Date.Time)}))
	}
	return c.text(append(parts, c.editionText("wrap_close", c.dayStem(), c.tone()))...)
}

// longestMonth는 한 달의 가장 긴 날수입니다. 이보다 긴 때는 이어진 달입니다.
const longestMonth = 32

// wrapMonth는 맺음에서 다시 말하는 힘낼 때나 조심할 때입니다. 한눈에가 보이는 기간을 모두 말해, 한 달만 "가장"이라고 하지 않습니다.
// 이미 시작한 때는 시작하는 날 대신 지금이라고 말합니다.
func (c *composer) wrapMonth(kind string, month gen.ReportGlanceMonth) sentence {
	const slot = "new_year.wrap_dates"
	if month.Periods == nil || len(*month.Periods) == 0 {
		return nil
	}
	periods := *month.Periods
	first, key := periods[0], slot+"."+kind
	isNow := first.Start.Before(c.madeOn)
	isSpan := daysBetween(first.Start.Time, first.End.Time) > longestMonth
	params := values{"month_date": c.dateText(first.Start.Time), "start_date": c.dateText(first.Start.Time), "end_date": c.dateText(first.End.Time)}
	if len(periods) > 1 {
		if isNow {
			key, periods = key+".some_now", periods[1:]
		} else {
			key += ".some"
		}
		params["start_dates"], params["periods"] = c.startDates(periods), c.periodsText(periods)
		return c.say(slot, key, params)
	}
	if isSpan {
		key += ".span"
	}
	if isNow {
		key += "_now"
	}
	return c.say(slot, key, params)
}

// notableMonth는 고른 달 가운데 주제와 종류가 맞는 것입니다. 없으면 nil입니다.
func notableMonth(topics []gen.ReportTopic, kind gen.ReportTopicKind, month gen.ReportNotableMonthKind) *gen.ReportNotableMonth {
	for _, topic := range topics {
		for i := range topic.NotableMonths {
			if topic.Topic == kind && topic.NotableMonths[i].Kind == month {
				return &topic.NotableMonths[i]
			}
		}
	}
	return nil
}

// dateText는 문장에 넣을 날짜입니다. 이듬해 날짜는 지난 날로 읽히지 않게 해를 붙입니다.
func (c *composer) dateText(day time.Time) render.Value {
	text := monthDay(day)
	if day.Year() != c.edition.year {
		text = fmt.Sprintf("%d년 %s", day.Year(), text)
	}
	return textValue(text)
}

func monthDay(day time.Time) string { return fmt.Sprintf("%d월 %d일", day.Month(), day.Day()) }

func textValue(text string) render.Value { return render.Value{Kind: render.ValueText, Text: text} }

// startDates는 떨어진 때들이 시작하는 날을 쉼표로 이은 글입니다.
func (c *composer) startDates(periods []gen.ReportPeriod) render.Value {
	dates := make([]string, len(periods))
	for i, period := range periods {
		dates[i] = c.dateText(period.Start.Time).Text
	}
	return textValue(strings.Join(dates, ", "))
}

// periodsText는 떨어진 때들을 "시작~끝"으로 적어 쉼표로 이은 글입니다. 이듬해의 때도 해는 한 번만 말합니다.
func (c *composer) periodsText(periods []gen.ReportPeriod) render.Value {
	spans := make([]string, len(periods))
	for i, period := range periods {
		start, end := c.dateText(period.Start.Time).Text, c.dateText(period.End.Time).Text
		if period.Start.Year() == period.End.Year() {
			end = monthDay(period.End.Time)
		}
		spans[i] = start + "~" + end
	}
	return textValue(strings.Join(spans, ", "))
}

func (c *composer) pillar(p *enginev1.Pillar) gen.Pillar {
	return gen.Pillar{Stem: contractEnum[gen.Stem](c, p.GetStem()), Branch: contractEnum[gen.Branch](c, p.GetBranch())}
}

func date(d *enginev1.LocalDate) openapi_types.Date { return openapi_types.Date{Time: toDate(d)} }

// contractEnum은 엔진 값을 계약 enum으로 바꿉니다. 계약에 없는 값이면 오류를 남깁니다.
func contractEnum[T interface {
	~string
	Valid() bool
}](c *composer, value protoreflect.Enum) T {
	out := T(enumName(value))
	if !out.Valid() {
		c.fail(fmt.Errorf("엔진 %s 값 %d가 계약 enum에 없습니다", value.Descriptor().Name(), value.Number()))
	}
	return out
}

// enumName은 proto enum 값의 이름에서 앞부분을 떼고 소문자로 바꿉니다. 예: LUCK_LEVEL_VERY_GOOD → very_good.
func enumName(value protoreflect.Enum) string {
	names := value.Descriptor().Values()
	found := names.ByNumber(value.Number())
	if found == nil {
		return ""
	}
	prefix := strings.TrimSuffix(string(names.ByNumber(0).Name()), "UNSPECIFIED")
	return strings.ToLower(strings.TrimPrefix(string(found.Name()), prefix))
}

func ptr[T any](v T) *T { return &v }
