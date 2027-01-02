package newyear

import (
	"cmp"
	"slices"
	"strings"
	"time"

	openapi_types "github.com/oapi-codegen/runtime/types"

	"github.com/june20516/myungli-diary/server/internal/gen/enginev1"
	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
)

const (
	// maxTags는 리포트에 내는 이름표의 수, maxTagDates는 글로 적는 날짜의 수입니다.
	maxTags     = 4
	maxTagDates = 3

	// 이어지는 기간은 이만큼 길어야 이름표가 됩니다(core 열여덟 후보 규칙).
	minGoodDays   = 4
	minCalmDays   = 21
	minGoodMonths = 3

	// 이보다 흔한 이름표에는 드문 정도를 말하지 않습니다. "3명 중 1명"은 오히려 김을 뺍니다(AQ10).
	minOneIn = 5

	// gwiinYearMonths는 "귀인의 해"를 내려면 남아 있어야 하는 달입니다. 해가 거의 끝날 때 한 해를 말하지 않기 위해서입니다.
	gwiinYearMonths = 3
)

// tagPerson은 이름표를 고를 때 보는 한 사람의 값입니다. 만드는 날 앞의 날과 이미 끝난 달은 없습니다.
type tagPerson struct {
	days   []day
	months []*enginev1.MonthLuck
	// natal은 원국에 있는 신살입니다.
	natal []enginev1.Shinsal
	// gwiinYear는 해의 지지가 천을귀인이고 그 해가 아직 넉넉히 남았는지입니다.
	gwiinYear bool
}

// tagHit은 한 사람에게 드는 이름표입니다.
type tagHit struct {
	rule tagRule
	// value는 드는 날의 수나 이어지는 날, 달의 수입니다. 한 해를 말하는 이름표는 1입니다.
	value int
	// days는 드는 날 전부입니다. 날을 말하는 이름표에만 있습니다.
	days []day
	// period는 이어지는 기간입니다. 기간을 말하는 이름표에만 있습니다.
	period *gen.ReportTagPeriod
	// periods는 period와 같은 길이로 이어지는 때 전부입니다.
	periods []gen.ReportTagPeriod
}

// tagRule은 이름표 한 가지의 갈래와 고르는 법입니다.
type tagRule struct {
	kind   gen.ReportTagKind
	family gen.ReportTagFamily
	find   func(tagPerson) (tagHit, bool)
}

// tagRules는 열여덟 가지 이름표입니다. 드문 정도가 같으면 앞의 것을 씁니다.
// 규칙의 근거는 core/docs/specs/2026-12-29-day-facts-design.md 6절입니다.
var tagRules = []tagRule{
	{kind: "samhap", family: "people", find: onDays(completesTriple)},
	{kind: "samhap_with_year", family: "people", find: onDays(completesTripleWithYear)},
	{kind: "bigyeop_day", family: "people", find: onDays(fullOf(enginev1.TenGodGroup_TEN_GOD_GROUP_BIGYEOP))},
	{kind: "siksin_jaeseong", family: "money", find: onDays(stemMeets(enginev1.TenGod_TEN_GOD_SIKSIN, enginev1.TenGodGroup_TEN_GOD_GROUP_JAESEONG))},
	{kind: "jaeseong_day", family: "money", find: onDays(isMoneyDay)},
	{kind: "jeonggwan_inseong", family: "work", find: onDays(stemMeets(enginev1.TenGod_TEN_GOD_JEONGGWAN, enginev1.TenGodGroup_TEN_GOD_GROUP_INSEONG))},
	{kind: "gwanseong_day", family: "work", find: onDays(fullOf(enginev1.TenGodGroup_TEN_GOD_GROUP_GWANSEONG))},
	{kind: "inseong_day", family: "learning", find: onDays(fullOf(enginev1.TenGodGroup_TEN_GOD_GROUP_INSEONG))},
	{kind: "siksang_day", family: "expression", find: onDays(fullOf(enginev1.TenGodGroup_TEN_GOD_GROUP_SIKSANG))},
	{kind: "gwiin_virtue", family: "helper", find: onDays(isGwiinWithVirtues)},
	{kind: "gwiin_year", family: "helper", find: findGwiinYear},
	{kind: "yeokma", family: "movement", find: onDays(repeatsNatal(enginev1.Shinsal_SHINSAL_YEOKMA))},
	{kind: "dohwa", family: "attention", find: onDays(repeatsNatal(enginev1.Shinsal_SHINSAL_DOHWA))},
	{kind: "hwagae", family: "focus", find: onDays(repeatsNatal(enginev1.Shinsal_SHINSAL_HWAGAE))},
	{kind: "good_days_run", family: "timing", find: longestDays(minGoodDays, day.isGood)},
	{kind: "no_caution_run", family: "timing", find: findCalmDays},
	{kind: "good_months_run", family: "timing", find: findGoodMonths},
	{kind: "cheonsa", family: "fresh_start", find: onDays(func(d day, _ tagPerson) bool { return d.engine.GetIsCheonsaDay() && d.isGood() })},
}

// newTagPerson은 madeOn에 만드는 리포트의 이름표를 left(남은 날)에서 고를 값입니다.
func newTagPerson(r reading, left []day, madeOn time.Time) tagPerson {
	var natal []enginev1.Shinsal
	for _, hit := range r.chart.GetShinsal() {
		natal = append(natal, hit.GetKind())
	}
	enoughLeft := !madeOn.AddDate(0, gwiinYearMonths, 0).After(toDate(r.year.GetEnd()))
	return tagPerson{
		days: left, months: monthsLeft(r.year.GetMonths(), madeOn),
		natal: natal, gwiinYear: r.year.GetIsCheoneulGwiinYear() && enoughLeft,
	}
}

// tagsOn은 madeOn에 만드는 리포트에 드는 이름표 전부입니다. 그해 안에서 찾고, 하나도 없을 때만 풀이의 끝까지 봅니다(AQ10-R3).
func tagsOn(r reading, days []day, madeOn time.Time) []tagHit {
	left := daysLeft(days, madeOn)
	thisYear := withinYear(left, int(r.year.GetStart().GetYear()))
	if hits := findTags(newTagPerson(r, thisYear, madeOn)); len(hits) > 0 {
		return hits
	}
	return findTags(newTagPerson(r, left, madeOn))
}

// findTags는 이 사람에게 드는 이름표 전부입니다.
func findTags(p tagPerson) []tagHit {
	var hits []tagHit
	for _, rule := range tagRules {
		if hit, ok := rule.find(p); ok {
			hit.rule = rule
			hits = append(hits, hit)
		}
	}
	return hits
}

// chosenTag는 리포트에 내는 이름표와 그만큼 드는 사람의 비율입니다.
type chosenTag struct {
	tagHit
	share tagShare
}

// chooseTags는 드문 차례로 많아야 넷을 고릅니다. 같은 갈래에서는 하나만 고르고, 절반이 넘는 사람에게 있는 것은 고르지 않습니다.
// 남는 것이 적으면 채우지 않습니다. madeOn은 edition.dayNumber입니다.
func chooseTags(hits []tagHit, shares tagShares, madeOn int) []chosenTag {
	var candidates []chosenTag
	for _, hit := range hits {
		if share := shares.of(hit.rule.kind, hit.value, madeOn); !share.common() {
			candidates = append(candidates, chosenTag{tagHit: hit, share: share})
		}
	}
	slices.SortStableFunc(candidates, func(a, b chosenTag) int { return cmp.Compare(a.share, b.share) })
	var chosen []chosenTag
	for _, tag := range candidates {
		taken := slices.ContainsFunc(chosen, func(c chosenTag) bool { return c.rule.family == tag.rule.family })
		if !taken && len(chosen) < maxTags {
			chosen = append(chosen, tag)
		}
	}
	return chosen
}

// throughEnd는 그해에서 찾은 이름표(hit)의 드는 날과 때를 풀이의 끝까지 늘린 것입니다. whole은 풀이의 끝까지 본 이름표 전부입니다.
// 화면이 이듬해 1월까지 그리므로 있는 날을 없다고 말하지 않게 합니다(AQ12-R9).
// 더 긴 기간이 이듬해에 시작하면 그해의 기간을 지킵니다. 올해의 이름표가 이듬해만 말하지 않기 위해서입니다.
func throughEnd(hit tagHit, whole []tagHit) tagHit {
	i := indexOfKind(whole, hit.rule.kind)
	if i < 0 || hit.period != nil && whole[i].period.Start.Year() > hit.period.Start.Year() {
		return hit
	}
	return whole[i]
}

func indexOfKind(hits []tagHit, kind gen.ReportTagKind) int {
	return slices.IndexFunc(hits, func(hit tagHit) bool { return hit.rule.kind == kind })
}

// shownTagsOn은 madeOn에 만드는 리포트가 보여 줄 수 있는 이름표 전부입니다. 드는 수는 풀이의 끝까지 셉니다.
// 보여 주는 드문 정도(edition.shownShares)를 잴 때 씁니다.
func shownTagsOn(r reading, days []day, madeOn time.Time) []tagHit {
	whole := findTags(newTagPerson(r, daysLeft(days, madeOn), madeOn))
	hits := tagsOn(r, days, madeOn)
	shown := make([]tagHit, len(hits))
	for i, hit := range hits {
		shown[i] = throughEnd(hit, whole)
	}
	for _, hit := range whole {
		if indexOfKind(hits, hit.rule.kind) < 0 {
			shown = append(shown, hit)
		}
	}
	return shown
}

// tags는 리포트의 이름표입니다. 글로 적는 날짜는 특별한 날(special)과 앞의 이름표가 말한 날이 아닌 것부터 고릅니다.
// 한 날에 되도록 서로 다른 말을 하지 않기 위해서입니다.
func (c *composer) tags(days []day, special gen.ReportSpecialDays) *[]gen.ReportTag {
	spoken := datesSpoken(special)
	out := []gen.ReportTag{}
	for _, tag := range c.shownTags(days) {
		written := c.tag(tag, spoken)
		spoken = append(spoken, written.Dates...)
		out = append(out, written)
	}
	return &out
}

// shownTags는 고른 이름표를 화면이 보여 주는 기간(풀이의 끝까지)의 수와 비율로 바꿔, 드문 차례로 돌려줍니다.
// 어떤 이름표를 고를지는 그해의 비율로 정하고, 말하는 비율은 보여 주는 횟수와 같은 기간으로 셉니다(AQ13, N12).
func (c *composer) shownTags(days []day) []chosenTag {
	madeOn := c.edition.dayNumber(c.madeOn)
	whole := findTags(newTagPerson(c.reading, daysLeft(days, c.madeOn), c.madeOn))
	tags := chooseTags(tagsOn(c.reading, days, c.madeOn), c.edition.tagShares.shares(c.timeKnown()), madeOn)
	shares := c.edition.shownShares.shares(c.timeKnown())
	for i, tag := range tags {
		hit := throughEnd(tag.tagHit, whole)
		tags[i] = chosenTag{tagHit: hit, share: shares.of(hit.rule.kind, hit.value, madeOn)}
	}
	slices.SortStableFunc(tags, func(a, b chosenTag) int { return cmp.Compare(a.share, b.share) })
	return tags
}

// datesSpoken은 특별한 날에서 말한 날짜입니다. 여행은 기간의 모든 날입니다.
func datesSpoken(special gen.ReportSpecialDays) []openapi_types.Date {
	var out []openapi_types.Date
	if special.Best != nil {
		out = append(out, special.Best.Date)
	}
	if special.Trip != nil {
		out = append(out, tripDates(*special.Trip)...)
	}
	if special.Promise != nil {
		out = append(out, special.Promise.Dates...)
	}
	return out
}

func (c *composer) tag(tag chosenTag, spoken []openapi_types.Date) gen.ReportTag {
	const slot = "new_year.tag"
	key := slot + "." + string(tag.rule.kind)
	out := gen.ReportTag{
		Kind: tag.rule.kind, Family: tag.rule.family, Period: tag.period, Dates: []openapi_types.Date{},
		Title: c.text(c.say(slot, key+".title", nil)), Text: c.text(c.tagText(tag.tagHit)...),
	}
	if oneIn := tag.share.oneIn(); oneIn >= minOneIn {
		out.Rarity = &gen.ReportTagRarity{OneIn: oneIn}
	}
	switch {
	case len(tag.days) > 0:
		all := datesOf(tag.days)
		out.AllDates = &all
		out.Dates = datesOf(bestDays(tag.days, maxTagDates, spoken))
		out.Count = &gen.ReportTagCount{Value: tag.value, Unit: gen.Day}
	case tag.rule.kind == "good_months_run":
		out.AllPeriods = &tag.periods
		out.Count = &gen.ReportTagCount{Value: tag.value, Unit: gen.Month}
	case tag.period != nil:
		out.AllPeriods = &tag.periods
		out.Count = &gen.ReportTagCount{Value: tag.value, Unit: gen.Day}
	}
	return out
}

// tagText는 이름표의 글입니다. 올해 땅의 글자가 부담이 되는 사람에게는 그 글자를 귀인이라고도 부르는 까닭을 덧붙입니다.
func (c *composer) tagText(tag tagHit) []sentence {
	const slot = "new_year.tag"
	kind := tag.rule.kind
	key := slot + "." + string(kind)
	text, ok := sentence(nil), false
	if kind == "samhap" || kind == "samhap_with_year" {
		text, ok = c.tripleText(slot, key+".text.letters", tag.days)
	}
	if !ok {
		text = c.say(slot, key+".text", nil)
	}
	parts := []sentence{text}
	if kind == "gwiin_year" && c.reading.year.GetReading().GetBranch().GetRole() == enginev1.YongsinRole_YONGSIN_ROLE_GISIN {
		parts = append(parts, c.say(slot, key+".gisin", nil))
	}
	return parts
}

func datesOf(days []day) []openapi_types.Date {
	out := make([]openapi_types.Date, len(days))
	for i, d := range days {
		out[i] = openapi_types.Date{Time: d.date}
	}
	return out
}

// bestDays는 글로 적을 날 count개까지를 날짜 순서로 돌려줍니다. spoken에 없는 날을 먼저 쓰고, 모자라면 있는 날로 채웁니다.
// 드는 날의 수를 함께 말하므로, 겹친다고 빼면 "2일 있어요"에 날짜가 하나만 적힙니다.
func bestDays(days []day, count int, spoken []openapi_types.Date) []day {
	var fresh, repeated []day
	for _, d := range days {
		if slices.Contains(spoken, openapi_types.Date{Time: d.date}) {
			repeated = append(repeated, d)
		} else {
			fresh = append(fresh, d)
		}
	}
	slices.SortFunc(fresh, compareDays)
	slices.SortFunc(repeated, compareDays)
	best := slices.Concat(fresh, repeated)[:min(count, len(days))]
	slices.SortFunc(best, func(a, b day) int { return a.date.Compare(b.date) })
	return best
}

// onDays는 matches에 맞는 날을 세는 이름표입니다. 조심할 날과 간지가 겹친 날은 어느 이름표에도 넣지 않습니다.
func onDays(matches func(day, tagPerson) bool) func(tagPerson) (tagHit, bool) {
	return func(p tagPerson) (tagHit, bool) {
		var days []day
		for _, d := range p.days {
			if d.isPickable() && matches(d, p) {
				days = append(days, d)
			}
		}
		return tagHit{value: len(days), days: days}, len(days) > 0
	}
}

// fullOf는 천간과 지지가 모두 group이고 그 기운이 반가운 날입니다.
func fullOf(group enginev1.TenGodGroup) func(day, tagPerson) bool {
	return func(d day, _ tagPerson) bool {
		stem, branch := d.engine.GetStemTenGod(), d.engine.GetBranchTenGod()
		return groupOf(stem.GetTenGod()) == group && groupOf(branch.GetTenGod()) == group && isWelcome(stem.GetRole())
	}
}

// isMoneyDay는 천간과 지지가 모두 재성인 날입니다. 온 가족이 모이는 설과 추석 당일은 뺍니다.
func isMoneyDay(d day, p tagPerson) bool {
	return !d.feast && fullOf(enginev1.TenGodGroup_TEN_GOD_GROUP_JAESEONG)(d, p)
}

// stemMeets는 천간의 stem이 지지의 group과 만나고, 둘 다 기신이 아닌 날입니다.
func stemMeets(stem enginev1.TenGod, group enginev1.TenGodGroup) func(day, tagPerson) bool {
	return func(d day, _ tagPerson) bool {
		s, b := d.engine.GetStemTenGod(), d.engine.GetBranchTenGod()
		return s.GetTenGod() == stem && groupOf(b.GetTenGod()) == group && !isHeavy(s.GetRole()) && !isHeavy(b.GetRole())
	}
}

func completesTriple(d day, _ tagPerson) bool {
	hap := d.engine.GetTripleHap()
	return hap != nil && !hap.GetWithYear() && isWelcome(hap.GetRole()) && d.isGood()
}

func completesTripleWithYear(d day, _ tagPerson) bool {
	hap := d.engine.GetTripleHap()
	return hap != nil && hap.GetWithYear() && !isHeavy(hap.GetRole()) && d.isGood()
}

// isGwiinWithVirtues는 천을귀인, 천덕일, 월덕일이 모두 드는 날입니다.
func isGwiinWithVirtues(d day, _ tagPerson) bool { return d.noble && d.virtues == 2 }

// repeatsNatal은 원국에도 있는 신살이 드는 좋은 날입니다.
func repeatsNatal(shinsal enginev1.Shinsal) func(day, tagPerson) bool {
	return func(d day, p tagPerson) bool {
		return d.isGood() && slices.Contains(p.natal, shinsal) && slices.Contains(d.engine.GetShinsal(), shinsal)
	}
}

func isWelcome(role enginev1.YongsinRole) bool { return welcome(role) == "welcome" }

func isHeavy(role enginev1.YongsinRole) bool { return welcome(role) == "heavy" }

func findGwiinYear(p tagPerson) (tagHit, bool) { return tagHit{value: 1}, p.gwiinYear }

// longestDays는 matches에 맞는 날이 least일 넘게 잇따르는 가장 긴 기간입니다.
func longestDays(least int, matches func(day) bool) func(tagPerson) (tagHit, bool) {
	return func(p tagPerson) (tagHit, bool) {
		return runHit(longestRuns(p.days, matches), least, periodOfDays)
	}
}

// findCalmDays는 조심할 날이 없는 가장 긴 기간입니다. 조심할 달과 겹치면 마음 편한 때라는 말이 달의 글과 어긋나 내지 않습니다(AQ11-R3).
func findCalmDays(p tagPerson) (tagHit, bool) {
	runs := longestRuns(p.days, func(d day) bool { return !d.caution })
	runs = slices.DeleteFunc(runs, func(run []day) bool {
		return slices.ContainsFunc(run, func(d day) bool { return d.hardMonth })
	})
	return runHit(runs, minCalmDays, periodOfDays)
}

func periodOfDays(run []day) gen.ReportTagPeriod {
	return gen.ReportTagPeriod{Start: openapi_types.Date{Time: run[0].date}, End: openapi_types.Date{Time: run[len(run)-1].date}}
}

// findGoodMonths는 좋은 흐름이 잇따르는 가장 긴 달들입니다.
func findGoodMonths(p tagPerson) (tagHit, bool) {
	runs := longestRuns(p.months, func(m *enginev1.MonthLuck) bool {
		return m.GetReading().GetFlow() == enginev1.LuckFlow_LUCK_FLOW_GOOD
	})
	return runHit(runs, minGoodMonths, func(run []*enginev1.MonthLuck) gen.ReportTagPeriod {
		return gen.ReportTagPeriod{Start: date(run[0].GetStart()), End: date(run[len(run)-1].GetEnd())}
	})
}

// runHit은 가장 긴 구간들(runs)로 만드는 이름표입니다. 기간으로는 첫 구간을 말합니다. least보다 짧으면 이름표가 아닙니다.
func runHit[T any](runs [][]T, least int, periodOf func([]T) gen.ReportTagPeriod) (tagHit, bool) {
	if len(runs) == 0 || len(runs[0]) < least {
		return tagHit{}, false
	}
	hit := tagHit{value: len(runs[0])}
	for _, run := range runs {
		hit.periods = append(hit.periods, periodOf(run))
	}
	hit.period = &hit.periods[0]
	return hit, true
}

// longestRuns는 matches에 맞는 것이 가장 길게 잇따르는 구간입니다. 길이가 같은 구간이 여럿이면 앞에서부터 모두 돌려줍니다.
func longestRuns[T any](items []T, matches func(T) bool) [][]T {
	var longest [][]T
	start := 0
	for i := 0; i <= len(items); i++ {
		if i < len(items) && matches(items[i]) {
			continue
		}
		run := items[start:i]
		start = i + 1
		if len(run) == 0 || len(longest) > 0 && len(run) < len(longest[0]) {
			continue
		}
		if len(longest) > 0 && len(run) > len(longest[0]) {
			longest = nil
		}
		longest = append(longest, run)
	}
	return longest
}

// tripleText는 삼합을 이루는 글자의 이름을 말하는 글입니다. 글자가 날마다 다른 사람(삼합이 둘)에게는 없습니다.
func (c *composer) tripleText(slot, key string, days []day) (sentence, bool) {
	arriving := branchOf(days[0])
	if slices.ContainsFunc(days, func(d day) bool { return branchOf(d) != arriving }) {
		return nil, false
	}
	var natal []string
	for _, branch := range c.natalTriple(arriving) {
		natal = append(natal, c.branchName(branch))
	}
	letters := textValue(strings.Join(natal, ", "))
	return c.find(slot, key, values{"natal_letters": letters, "natal_letter": letters, "day_letter": textValue(c.branchName(arriving))})
}

func branchOf(d day) enginev1.Branch { return d.engine.GetPillar().GetBranch() }

// natalTriple은 원국의 지지 가운데 arriving과 삼합인 글자입니다. 해묘미처럼 삼합을 부르는 차례입니다.
func (c *composer) natalTriple(arriving enginev1.Branch) []enginev1.Branch {
	// 삼합의 세 지지는 네 칸씩 떨어져 있고, 첫 글자(인, 사, 신, 해)는 순번이 3의 배수입니다.
	const step, letters = 4, 3
	pillars := c.reading.chart.GetPillars()
	var out []enginev1.Branch
	for _, pillar := range []*enginev1.Pillar{pillars.GetYear(), pillars.GetMonth(), pillars.GetDay(), pillars.GetHour()} {
		branch := pillar.GetBranch()
		if pillar != nil && branch != arriving && branch%step == arriving%step && !slices.Contains(out, branch) {
			out = append(out, branch)
		}
	}
	slices.SortFunc(out, func(a, b enginev1.Branch) int { return cmp.Compare(a%letters, b%letters) })
	return out
}

// branchName은 지지의 이름입니다.
func (c *composer) branchName(branch enginev1.Branch) string {
	var name strings.Builder
	for _, segment := range c.say("glossary.value_name", "branch."+enumName(branch), nil) {
		name.WriteString(segment.Text)
	}
	return name.String()
}
