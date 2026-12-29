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

// 주제의 글은 나이에 맞는 장면으로 네 벌이고, 여행의 길이도 나이에 따라 다릅니다. 해가 시작하는 날의 만 나이로 고릅니다.
const (
	adultAge  = 19
	middleAge = 40
	seniorAge = 60
)

// daeunYears는 대운 하나의 길이입니다.
const daeunYears = 10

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
	err    error
}

// compose는 고른 값과 문장으로 리포트 본문을 만듭니다. 문장이 하나라도 없거나 엔진 값이 계약에 없으면 오류입니다.
func compose(e edition, r reading, bornOn, madeOn time.Time, texts textSource) (gen.NewYearReport, error) {
	if len(r.days) == 0 || len(r.year.GetMonths()) != 12 {
		return gen.NewYearReport{}, errors.New("엔진의 해 풀이나 달력이 비어 있습니다")
	}
	c := &composer{edition: e, reading: r, bornOn: bornOn, madeOn: dayOf(madeOn), texts: texts}
	year := r.year
	days := toDays(r, e.sameName)
	topics := c.topics()
	report := gen.NewYearReport{
		Year: e.year, Pillar: c.pillar(year.GetReading().GetPillar()), Start: date(year.GetStart()), End: date(year.GetEnd()),
		Headline:    c.headline(),
		Natal:       c.natal(),
		Daeun:       c.daeun(),
		Theme:       c.theme(),
		Topics:      topics,
		Months:      c.months(topics),
		Calendar:    c.calendar(days),
		SpecialDays: c.specialDays(daysToChoose(days, c.madeOn), notableMonth(topics, "people", "caution")),
		Rarity:      c.rarity(),
	}
	report.Tags = c.tags(days, report.SpecialDays)
	report.Wrap = c.wrap(report)
	return report, c.err
}

// dayOf는 시각이 든 한국 날짜를 UTC 0시로 나타냅니다.
func dayOf(at time.Time) time.Time {
	kst := at.In(time.FixedZone("KST", 9*60*60))
	return time.Date(kst.Year(), kst.Month(), kst.Day(), 0, 0, 0, 0, time.UTC)
}

func (c *composer) fail(err error) { c.err = cmp.Or(c.err, err) }

// say는 문장 하나를 찾습니다.
func (c *composer) say(slot, key string, params values) sentence {
	found, ok := c.texts(slot, key, params)
	if !ok {
		c.fail(fmt.Errorf("문장 %s가 없습니다", key))
	}
	return found
}

// editionText는 그해에만 맞는 문장입니다.
func (c *composer) editionText(slot string, key ...string) sentence {
	slot = c.edition.slots + "." + slot
	return c.say(slot, slot+"."+strings.Join(key, "."), nil)
}

// text는 문장들을 띄어쓰기로 이어 한 단락으로 만듭니다. 빈 문장은 건너뜁니다.
func (c *composer) text(sentences ...sentence) gen.ReportText {
	segments := []gen.Segment{}
	for _, s := range sentences {
		if len(s) > 0 && len(segments) > 0 {
			segments = append(segments, gen.Segment{Text: " "})
		}
		for _, part := range s {
			segment := gen.Segment{Text: part.Text}
			if part.Term != "" {
				segment.Term = &part.Term
			}
			segments = append(segments, segment)
		}
	}
	return withLead(segments)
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
				c.say(slot, slot+".yongsin."+c.yongsinGroup(), values{"element": {Kind: render.ValueEnum, Enum: string(yongsin)}}),
			),
		},
	}
	if pillars.GetHour() != nil {
		hour := c.pillar(pillars.GetHour())
		out.Pillars.Hour = &hour
	}
	return out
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

func (c *composer) theme() gen.ReportTheme {
	const roleSlot, meetSlot = "new_year.year_role", "new_year.year_meet"
	year := c.reading.year.GetReading()
	out := gen.ReportTheme{
		Title: c.text(c.editionText("title", c.dayStem())),
		Paragraphs: []gen.ReportText{
			c.text(c.editionText("stem", c.dayStem()), c.say(roleSlot, "new_year.year.stem_role."+letterKey(year.GetStem()), nil)),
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
		key := append([]string{slot, string(topic.kind), enumName(state.GetLevel()), welcome(state.GetRole())}, c.ageGroup()...)
		body := []sentence{c.say(slot, strings.Join(key, "."), nil)}
		if topic.kind == "rest" {
			body = append(body, c.say("new_year.topic_recover", slot+".rest.recover."+c.yongsinGroup(), nil))
		}
		out[i] = gen.ReportTopic{
			Topic:         topic.kind,
			Paragraphs:    []gen.ReportText{c.text(body...)},
			NotableMonths: []gen.ReportNotableMonth{},
		}
		for _, notable := range c.notableMonths(topic.group, state.GetRole()) {
			text := c.text(c.say("new_year.topic_month", slot+"."+string(topic.kind)+".month."+string(notable.Kind), nil))
			notable.Text = &text
			out[i].NotableMonths = append(out[i].NotableMonths, notable)
		}
	}
	return out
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

// ageGroup은 나이에 맞는 글의 키 뒷부분입니다. 만 19세부터 39세까지는 없습니다.
func (c *composer) ageGroup() []string {
	switch {
	case c.hasTurned(seniorAge):
		return []string{"senior"}
	case c.hasTurned(middleAge):
		return []string{"middle"}
	case c.hasTurned(adultAge):
		return nil
	default:
		return []string{"teen"}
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

// notableMonths는 한 주제에서 눈여겨볼 달입니다. 잘 풀리는 달(good)이나 챙길 것이 많은 달(busy) 하나와 조심할 달 하나까지입니다.
// 열두 달의 글은 그달 지지의 십성으로 쓰여서, 그 십성이 주제의 묶음에 드는 달에서만 고릅니다(AQ8-R15).
// 이미 끝난 달은 꼽지 않아서, 늦게 만들면 없을 수 있습니다.
// 흐름이 보통인 달은 묶음이 반가운 기운일 때만 good입니다. 기신이면 good과 caution을 내지 않습니다(AQ8-R6, R16).
func (c *composer) notableMonths(group enginev1.TenGodGroup, role enginev1.YongsinRole) []gen.ReportNotableMonth {
	const good, neutral, caution = enginev1.LuckFlow_LUCK_FLOW_GOOD, enginev1.LuckFlow_LUCK_FLOW_NEUTRAL, enginev1.LuckFlow_LUCK_FLOW_CAUTION
	pick := func(kind gen.ReportNotableMonthKind, flows ...enginev1.LuckFlow) []gen.ReportNotableMonth {
		month := c.pickMonth(group, flows...)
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

// pickMonth는 지지의 십성이 group에 들고 흐름이 flows에 있는 달 하나입니다. flows의 앞에 있는 흐름, 이른 달 차례로 고릅니다.
func (c *composer) pickMonth(group enginev1.TenGodGroup, flows ...enginev1.LuckFlow) *enginev1.MonthLuck {
	for _, flow := range flows {
		for _, month := range monthsLeft(c.reading.year.GetMonths(), c.madeOn) {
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

func (c *composer) months(topics []gen.ReportTopic) []gen.ReportMonth {
	months := c.reading.year.GetMonths()
	people := map[int]gen.ReportNotableMonthKind{}
	for i, month := range months {
		for _, kind := range []gen.ReportNotableMonthKind{"good", "caution"} {
			if m := notableMonth(topics, "people", kind); m != nil && m.Start == date(month.GetStart()) {
				people[i] = kind
			}
		}
	}
	meets := monthMeetings(months, people)
	out := make([]gen.ReportMonth, len(months))
	for i, month := range months {
		pillar := c.pillar(month.GetReading().GetPillar())
		flow := contractEnum[gen.ReportMonthFlow](c, month.GetReading().GetFlow())
		parts := []sentence{c.editionText("month", c.dayStem(), string(pillar.Branch))}
		if flow != "neutral" {
			parts = append(parts, c.editionText("month_ending", c.dayStem(), string(pillar.Branch), string(flow)))
		}
		out[i] = gen.ReportMonth{
			Pillar: pillar, Start: date(month.GetStart()), End: date(month.GetEnd()), Flow: flow, Text: c.text(parts...),
		}
		if m, ok := meets[i]; ok {
			meeting := c.meeting(m, "new_year.month_meet", "new_year.month.meet.")
			out[i].Meeting = &meeting
		}
	}
	return out
}

func (c *composer) calendar(days []day) gen.ReportCalendar {
	var counts gen.ReportLevelCounts
	out := gen.ReportCalendar{Days: make([]gen.ReportDay, len(days))}
	for i, d := range days {
		level := contractEnum[gen.LuckLevel](c, d.level)
		out.Days[i] = gen.ReportDay{Date: openapi_types.Date{Time: d.date}, LuckLevel: level}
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
	out.Counts = counts
	out.Text = c.text(c.say("new_year.calendar", "new_year.calendar", values{
		"good_days": number(counts.VeryGood + counts.Good), "caution_days": number(counts.Caution),
	}))
	return out
}

func number(n int) render.Value { return render.Value{Kind: render.ValueNumber, Text: strconv.Itoa(n)} }

// specialDays는 고를 수 있는 날에서 특별한 날을 고릅니다. 고를 날이 없는 종류는 뺍니다.
// 관계에서 조심하라고 한 달(hardMonth)에는 약속을 권하지 않습니다(AQ8-R13).
func (c *composer) specialDays(days []day, hardMonth *gen.ReportNotableMonth) gen.ReportSpecialDays {
	const slot = "new_year.day"
	var out gen.ReportSpecialDays
	lengths := tripLengths
	if !c.hasTurned(adultAge) {
		lengths = teenTripLengths
	}
	trip, hasTrip := bestTrip(days, lengths)
	if best, ok := bestDay(days); ok {
		out.Best = &gen.ReportBestDay{Date: openapi_types.Date{Time: best.date}, Text: c.bestText(best, trip)}
	}
	if hasTrip {
		direction, key := c.tripDirection()
		out.Trip = &gen.ReportTrip{
			Start: openapi_types.Date{Time: trip[0].date}, End: openapi_types.Date{Time: trip[len(trip)-1].date},
			Direction: direction, Text: c.text(c.say(slot, slot+".trip."+key, nil)),
		}
	}
	if promises := promiseDays(days, hardMonth); len(promises) > 0 {
		out.Promise = &gen.ReportPromiseDays{Text: c.text(c.say(slot, slot+".promise", nil))}
		for _, d := range promises {
			out.Promise.Dates = append(out.Promise.Dates, openapi_types.Date{Time: d.date})
		}
	}
	if i := slices.IndexFunc(days, func(d day) bool { return d.sameName }); i >= 0 {
		level := contractEnum[gen.LuckLevel](c, days[i].level)
		out.SameName = &gen.ReportSameNameDay{
			Date: openapi_types.Date{Time: days[i].date}, LuckLevel: level,
			Text: c.text(c.editionText("day", c.edition.sameNameKey)),
		}
	}
	return out
}

// bestText는 가장 좋은 날의 글입니다. 고른 까닭, 그날에 맞는 권유, 조심할 달에 들었을 때의 설명을 잇습니다.
func (c *composer) bestText(best day, trip []day) gen.ReportText {
	const slot = "new_year.day"
	key := "weekday"
	switch {
	case slices.ContainsFunc(trip, func(d day) bool { return d.date.Equal(best.date) }):
		key = "trip"
	case c.edition.isDayOff(best.date):
		key = "weekend"
	}
	parts := append(c.bestReasons(best), c.say(slot, slot+".best."+key, nil))
	if monthOf(c.reading.year.GetMonths(), best.date).GetReading().GetFlow() == enginev1.LuckFlow_LUCK_FLOW_CAUTION {
		parts = append(parts, c.say(slot, slot+".best.caution_month", nil))
	}
	return c.text(parts...)
}

// bestReasons는 가장 좋은 날을 고른 까닭입니다. 등급 점수를 가장 크게 올린 날의 성격을 말하고, 덕일이 들면 덧붙입니다.
// 늦게 만들어 다른 성격의 날이 뽑히면 틀린 까닭을 말하지 않고 비웁니다(AQ8-R14).
func (c *composer) bestReasons(best day) []sentence {
	const slot, key = "new_year.day", "new_year.day.best_reason."
	if best.kind != enginev1.DayKind_DAY_KIND_YONGSIN_DAY && best.kind != enginev1.DayKind_DAY_KIND_GWIIN_DAY {
		return nil
	}
	reasons := []sentence{c.say(slot, key+enumName(best.kind), nil)}
	if best.virtues > 0 {
		reasons = append(reasons, c.say(slot, key+"virtue", nil))
	}
	return reasons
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

// wrap은 맺음입니다. 올해의 제목을 다시 부르고, 앞에서 본 날짜 가운데 아직 오지 않은 것을 되짚습니다(AQ8-R12).
func (c *composer) wrap(r gen.NewYearReport) gen.ReportText {
	const slot = "new_year.wrap_dates"
	dates := values{}
	if month := notableMonth(r.Topics, "rest", "good"); month != nil && !month.Start.Before(c.madeOn) {
		dates["month_date"] = c.dateText(month.Start.Time)
	}
	if best := r.SpecialDays.Best; best != nil && !best.Date.Before(c.madeOn) {
		dates["best_date"] = c.dateText(best.Date.Time)
	}
	_, hasMonth := dates["month_date"]
	_, hasBest := dates["best_date"]
	var middle sentence
	switch {
	case hasMonth && hasBest:
		middle = c.say(slot, slot+".both", dates)
	case hasMonth:
		middle = c.say(slot, slot+".month", dates)
	case hasBest:
		middle = c.say(slot, slot+".best", dates)
	}
	return c.text(c.editionText("wrap_open", c.dayStem()), middle, c.editionText("wrap_close", c.dayStem(), c.tone()))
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
	text := fmt.Sprintf("%d월 %d일", day.Month(), day.Day())
	if day.Year() != c.edition.year {
		text = fmt.Sprintf("%d년 %s", day.Year(), text)
	}
	return render.Value{Kind: render.ValueText, Text: text}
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
