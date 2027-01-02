package newyear

import (
	"strings"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/gen/enginev1"
	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
	"github.com/june20516/myungli-diary/server/internal/report"
)

const (
	yongsin = enginev1.YongsinRole_YONGSIN_ROLE_YONGSIN
	plainly = enginev1.YongsinRole_YONGSIN_ROLE_NEUTRAL
	gisin   = enginev1.YongsinRole_YONGSIN_ROLE_GISIN

	siksin    = enginev1.TenGod_TEN_GOD_SIKSIN
	jeongjae  = enginev1.TenGod_TEN_GOD_JEONGJAE
	pyeonjae  = enginev1.TenGod_TEN_GOD_PYEONJAE
	jeonggwan = enginev1.TenGod_TEN_GOD_JEONGGWAN
	jeongin   = enginev1.TenGod_TEN_GOD_JEONGIN
)

// tagDay는 2027년 3월 1일부터 at번째 날입니다. 등급은 보통이고, change로 바꿉니다.
func tagDay(at int, level enginev1.LuckLevel, engine *enginev1.MonthDay) day {
	if engine == nil {
		engine = &enginev1.MonthDay{}
	}
	return day{
		engine: engine, date: on2027(time.March, 1).AddDate(0, 0, at), level: level,
		caution: level == enginev1.LuckLevel_LUCK_LEVEL_CAUTION,
	}
}

func tenGods(stem, branch enginev1.TenGod, stemRole, branchRole enginev1.YongsinRole) *enginev1.MonthDay {
	return &enginev1.MonthDay{
		StemTenGod:   &enginev1.DayTenGod{TenGod: stem, Role: stemRole},
		BranchTenGod: &enginev1.DayTenGod{TenGod: branch, Role: branchRole},
	}
}

func TestFindTags_OnDays(t *testing.T) {
	const good, neutral, caution = enginev1.LuckLevel_LUCK_LEVEL_GOOD, enginev1.LuckLevel_LUCK_LEVEL_NEUTRAL, enginev1.LuckLevel_LUCK_LEVEL_CAUTION
	const yeokma = enginev1.Shinsal_SHINSAL_YEOKMA
	hap := func(role enginev1.YongsinRole, withYear bool) *enginev1.MonthDay {
		return &enginev1.MonthDay{TripleHap: &enginev1.TripleHap{Role: role, WithYear: withYear}}
	}
	for _, tt := range []struct {
		name  string
		level enginev1.LuckLevel
		day   *enginev1.MonthDay
		want  []gen.ReportTagKind
	}{
		{"재성 가득", neutral, tenGods(jeongjae, pyeonjae, yongsin, yongsin), []gen.ReportTagKind{"jaeseong_day"}},
		{"반갑지 않은 재성", neutral, tenGods(jeongjae, pyeonjae, plainly, plainly), nil},
		{"조심할 날의 재성 가득", caution, tenGods(jeongjae, pyeonjae, yongsin, yongsin), nil},
		{"식신이 재를 만남", neutral, tenGods(siksin, jeongjae, plainly, plainly), []gen.ReportTagKind{"siksin_jaeseong"}},
		{"식신이 버거운 재를 만남", neutral, tenGods(siksin, jeongjae, plainly, gisin), nil},
		{"관이 인을 만남", neutral, tenGods(jeonggwan, jeongin, plainly, yongsin), []gen.ReportTagKind{"jeonggwan_inseong"}},
		{"삼합", good, hap(yongsin, false), []gen.ReportTagKind{"samhap"}},
		{"반갑지 않은 삼합", good, hap(plainly, false), nil},
		{"보통인 날의 삼합", neutral, hap(yongsin, false), nil},
		{"해와 함께 삼합", good, hap(plainly, true), []gen.ReportTagKind{"samhap_with_year"}},
		{"해와 함께 버거운 삼합", good, hap(gisin, true), nil},
		{"원국에도 있는 역마", good, &enginev1.MonthDay{Shinsal: []enginev1.Shinsal{yeokma}}, []gen.ReportTagKind{"yeokma"}},
		{"원국에 없는 도화", good, &enginev1.MonthDay{Shinsal: []enginev1.Shinsal{enginev1.Shinsal_SHINSAL_DOHWA}}, nil},
		{"천사일", good, &enginev1.MonthDay{IsCheonsaDay: true}, []gen.ReportTagKind{"cheonsa"}},
		{"보통인 천사일", neutral, &enginev1.MonthDay{IsCheonsaDay: true}, nil},
	} {
		hits := findTags(tagPerson{days: []day{tagDay(0, tt.level, tt.day)}, natal: []enginev1.Shinsal{yeokma}})
		var kinds []gen.ReportTagKind
		for _, hit := range hits {
			kinds = append(kinds, hit.rule.kind)
			assert.Equal(t, 1, hit.value, tt.name)
		}
		assert.Equal(t, tt.want, kinds, tt.name)
	}

	noble := tagDay(0, neutral, nil)
	noble.noble, noble.virtues = true, 2
	hits := findTags(tagPerson{days: []day{noble}})
	require.Len(t, hits, 1)
	assert.Equal(t, gen.ReportTagKind("gwiin_virtue"), hits[0].rule.kind)
}

// 해, 달, 날의 간지가 같은 날은 따로 말하므로, 어떤 일에 좋은 날로 권하지 않습니다.
func TestSameNameDay_IsNeverRecommended(t *testing.T) {
	var days []day
	for i := range 10 {
		d := tagDay(i, enginev1.LuckLevel_LUCK_LEVEL_GOOD, &enginev1.MonthDay{IsCheonsaDay: true})
		d.promise = true
		days = append(days, d)
	}
	days[5].sameName, days[5].score = true, 10 // 3월 6일 토요일

	best, _ := bestDay(days)
	assert.Equal(t, days[0].date, best.date)
	promises := promiseDays(days, nil)
	assert.NotContains(t, promises, days[5])
	_, hasTrip := bestTrip(days, tripLengths)
	assert.False(t, hasTrip, "주말에 이날이 든 여행")
	hits := findTags(tagPerson{days: days})
	require.Equal(t, gen.ReportTagKind("cheonsa"), hits[len(hits)-1].rule.kind)
	assert.Equal(t, 9, hits[len(hits)-1].value)
}

func TestEdition_DayNumberKeepsCountingAcrossYears(t *testing.T) {
	e := editions[report.NewYear2027]
	assert.Equal(t, 1, e.dayNumber(on2027(time.January, 1)))
	assert.Equal(t, 35, e.dayNumber(on2027(time.February, 4)))
	assert.Equal(t, -1, e.dayNumber(on2027(time.December, 30).AddDate(-1, 0, 0)))
	assert.Equal(t, 380, e.dayNumber(on2027(time.January, 15).AddDate(1, 0, 0)))
}

func TestFindTags_Runs(t *testing.T) {
	const good, neutral, caution = enginev1.LuckLevel_LUCK_LEVEL_GOOD, enginev1.LuckLevel_LUCK_LEVEL_NEUTRAL, enginev1.LuckLevel_LUCK_LEVEL_CAUTION
	var days []day
	add := func(level enginev1.LuckLevel, count int) {
		for range count {
			days = append(days, tagDay(len(days), level, nil))
		}
	}
	add(good, 3)
	add(neutral, 17)
	add(caution, 1)
	assert.Empty(t, findTags(tagPerson{days: days}), "좋은 날 사흘, 조심할 날 없는 스무 날은 짧습니다")

	add(neutral, 17)
	add(good, 4)
	hits := findTags(tagPerson{days: days})
	require.Len(t, hits, 2)
	assert.Equal(t, gen.ReportTagKind("good_days_run"), hits[0].rule.kind)
	assert.Equal(t, 4, hits[0].value)
	assert.Equal(t, days[38].date, hits[0].period.Start.Time)
	assert.Equal(t, days[41].date, hits[0].period.End.Time)
	assert.Equal(t, 21, hits[1].value)

	add(neutral, 1)
	add(good, 3)
	add(neutral, 1)
	add(good, 4)
	hits = findTags(tagPerson{days: days})
	require.Len(t, hits[0].periods, 2, "가장 긴 것과 길이가 같은 때를 모두 찾습니다")
	assert.Equal(t, *hits[0].period, hits[0].periods[0])
	assert.Equal(t, days[47].date, hits[0].periods[1].Start.Time)

	month := func(m int32, flow enginev1.LuckFlow) *enginev1.MonthLuck {
		return &enginev1.MonthLuck{
			Start: &enginev1.LocalDate{Year: 2027, Month: m, Day: 1}, End: &enginev1.LocalDate{Year: 2027, Month: m, Day: 28},
			Reading: &enginev1.LuckReading{Flow: flow},
		}
	}
	const goodFlow = enginev1.LuckFlow_LUCK_FLOW_GOOD
	months := []*enginev1.MonthLuck{month(3, goodFlow), month(4, goodFlow), month(5, goodFlow), month(6, enginev1.LuckFlow_LUCK_FLOW_NEUTRAL)}
	hits = findTags(tagPerson{months: months})
	require.Len(t, hits, 1)
	assert.Equal(t, 3, hits[0].value)
	assert.Equal(t, "2027-05-28", hits[0].period.End.String())
	assert.Empty(t, findTags(tagPerson{months: monthsLeft(months, on2027(time.April, 1))}), "끝난 달은 세지 않습니다")
}

func TestNewTagPerson_GwiinYearNeedsMonthsAhead(t *testing.T) {
	r := reading{chart: &enginev1.ChartResponse{}, year: &enginev1.YearLuckResponse{
		End: &enginev1.LocalDate{Year: 2028, Month: 2, Day: 4}, IsCheoneulGwiinYear: true,
	}}
	assert.True(t, newTagPerson(r, nil, on2027(time.November, 4)).gwiinYear)
	assert.False(t, newTagPerson(r, nil, on2027(time.November, 5)).gwiinYear)
}

func TestChooseTags(t *testing.T) {
	shares := tagShares{}
	var hits []tagHit
	for _, rule := range tagRules {
		hits = append(hits, tagHit{rule: rule, value: 1})
		shares[rule.kind] = map[int][]tagStep{1: {{35, 3000}}}
	}
	set := func(kind gen.ReportTagKind, share int) { shares[kind] = map[int][]tagStep{1: {{35, share}}} }
	kinds := func() []gen.ReportTagKind {
		var out []gen.ReportTagKind
		for _, tag := range chooseTags(hits, shares, 35) {
			out = append(out, tag.rule.kind)
		}
		return out
	}
	assert.Equal(t, []gen.ReportTagKind{"samhap", "siksin_jaeseong", "jeonggwan_inseong", "inseong_day"}, kinds(), "똑같이 드물면 표의 순서")

	set("cheonsa", 100)
	set("jaeseong_day", 200)
	set("siksin_jaeseong", 300)
	set("samhap", 5001)
	assert.Equal(t, []gen.ReportTagKind{"cheonsa", "jaeseong_day", "samhap_with_year", "jeonggwan_inseong"}, kinds(), "같은 갈래에서는 더 드문 하나")

	for _, rule := range tagRules {
		set(rule.kind, 5001)
	}
	assert.Empty(t, kinds(), "절반이 넘는 사람에게 있는 것으로 채우지 않습니다")
}

func TestTagShares_FollowTheMakingDay(t *testing.T) {
	shares := tagShares{"yeokma": {3: {{35, 2000}, {100, 1500}}, 8: {{35, 400}}}}
	assert.Equal(t, tagShare(2000), shares.of("yeokma", 1, 10))
	assert.Equal(t, tagShare(2000), shares.of("yeokma", 3, 99))
	assert.Equal(t, tagShare(1500), shares.of("yeokma", 3, 100))
	assert.Equal(t, tagShare(400), shares.of("yeokma", 4, 100))
	assert.Equal(t, tagShare(2000), shares.of("yeokma", 3, -1), "그해가 되기 전에는 첫날의 비율")
	assert.Equal(t, tagShare(1500), shares.of("yeokma", 3, 380), "그해가 지나면 마지막 비율")
	assert.Equal(t, tagShare(0), shares.of("yeokma", 9, 100))
}

func TestTagText_GwiinYear(t *testing.T) {
	text := func(kind gen.ReportTagKind, role enginev1.YongsinRole) string {
		c := &composer{texts: keyTexts, variants: baseText, reading: reading{year: &enginev1.YearLuckResponse{
			Reading: &enginev1.LuckReading{Branch: &enginev1.LuckTenGod{Role: role}},
		}}}
		return plain(c.text(c.tagText(tagHit{rule: tagRule{kind: kind}})...))
	}
	assert.Equal(t, "new_year.tag.gwiin_year.text new_year.tag.gwiin_year.gisin", text("gwiin_year", gisin))
	assert.Equal(t, "new_year.tag.gwiin_year.text", text("gwiin_year", enginev1.YongsinRole_YONGSIN_ROLE_YONGSIN))
	assert.Equal(t, "new_year.tag.yeokma.text", text("yeokma", gisin))
}

func TestTagShare_OneIn(t *testing.T) {
	for share, want := range map[tagShare]int{5000: 2, 3000: 3, 1200: 8, 750: 13, 72: 140, 3: 3300, 0: rarest} {
		assert.Equal(t, want, share.oneIn(), share)
	}
}

func TestBestDays(t *testing.T) {
	var days []day
	for i, score := range []int{1, 5, 2, 4, 3} {
		d := tagDay(i, enginev1.LuckLevel_LUCK_LEVEL_GOOD, nil)
		d.score = score
		days = append(days, d)
	}
	assert.Equal(t, []day{days[1], days[3], days[4]}, bestDays(days, 3, nil))
	assert.Equal(t, days[:2], bestDays(days[:2], 3, nil))

	spoken := datesOf([]day{days[1], days[4]})
	assert.Equal(t, []day{days[0], days[2], days[3]}, bestDays(days, 3, spoken), "넉넉하면 앞에서 말한 날을 피합니다")
	assert.Equal(t, days[1:3], bestDays(days[1:3], 3, spoken), "드는 날이 둘이고 하나가 겹치면 둘 다 씁니다")
	assert.Equal(t, days[1:4], bestDays(days[1:4], 3, spoken), "드는 날이 셋이고 하나가 겹치면 셋 다 씁니다")
	assert.Equal(t, days[1:4], bestDays(days[1:], 3, spoken), "드는 날이 넷이고 둘이 겹치면 겹친 날 가운데 더 좋은 하나로 채웁니다")
	assert.Equal(t, []day{days[1], days[3], days[4]}, bestDays(days, 3, datesOf(days)), "모두 겹치면 좋은 날부터 씁니다")
}

// 그해 안에 드는 이름표가 하나라도 있으면 이듬해는 보지 않고, 하나도 없을 때만 봅니다.
func TestTagsOn_NextYearOnlyWhenNoneIsLeft(t *testing.T) {
	noble := func(date time.Time) day {
		return day{date: date, noble: true, virtues: 2, engine: &enginev1.MonthDay{}}
	}
	plain := func(date time.Time) day { return day{date: date, caution: true, engine: &enginev1.MonthDay{}} }
	madeOn := on2027(time.December, 30)
	newYear := on2027(time.December, 31).AddDate(0, 0, 1)
	r := reading{chart: &enginev1.ChartResponse{}, year: &enginev1.YearLuckResponse{
		Start: &enginev1.LocalDate{Year: 2027, Month: 2, Day: 4}, End: &enginev1.LocalDate{Year: 2028, Month: 2, Day: 4},
	}}

	hits := tagsOn(r, []day{noble(madeOn), plain(madeOn.AddDate(0, 0, 1)), noble(newYear)}, madeOn)
	require.Len(t, hits, 1)
	assert.Equal(t, 1, hits[0].value, "이듬해의 날은 세지 않습니다")

	hits = tagsOn(r, []day{plain(madeOn), plain(madeOn.AddDate(0, 0, 1)), noble(newYear)}, madeOn)
	require.Len(t, hits, 1)
	assert.Equal(t, newYear, hits[0].days[0].date)
}

// 고른 이름표는 드는 날과 때를 풀이의 끝까지 담습니다.
func TestThroughEnd(t *testing.T) {
	yeokma, goodDays := tagRule{kind: "yeokma"}, tagRule{kind: "good_days_run"}
	december, january := day{date: on2027(time.December, 20)}, day{date: on2027(time.January, 10).AddDate(1, 0, 0)}
	run := func(length int, starts ...day) tagHit {
		hit := tagHit{rule: goodDays, value: length}
		for _, start := range starts {
			hit.periods = append(hit.periods, periodOfDays([]day{start, {date: start.date.AddDate(0, 0, length-1)}}))
		}
		hit.period = &hit.periods[0]
		return hit
	}

	inYear := tagHit{rule: yeokma, value: 1, days: []day{december}}
	both := tagHit{rule: yeokma, value: 2, days: []day{december, january}}
	assert.Equal(t, both, throughEnd(inYear, []tagHit{run(4, december), both}))

	calm := run(4, december)
	assert.Len(t, throughEnd(calm, []tagHit{run(4, december, january)}).periods, 2, "이듬해에 같은 길이의 때가 더 있습니다")
	assert.Equal(t, 14, throughEnd(calm, []tagHit{run(14, december)}).value, "12월 31일을 넘어 이어집니다")
	assert.Equal(t, calm, throughEnd(calm, []tagHit{run(5, january)}), "더 긴 때가 이듬해에 시작하면 그해의 것을 지킵니다")
	assert.Equal(t, calm, throughEnd(calm, nil))
}

// 설과 추석 당일은 돈 이야기를 꺼내기 좋은 날로 권하지 않습니다.
func TestIsMoneyDay_SkipsFeasts(t *testing.T) {
	jaeseong := &enginev1.DayTenGod{TenGod: enginev1.TenGod_TEN_GOD_PYEONJAE, Role: enginev1.YongsinRole_YONGSIN_ROLE_YONGSIN}
	money := day{engine: &enginev1.MonthDay{StemTenGod: jaeseong, BranchTenGod: jaeseong}}
	assert.True(t, isMoneyDay(money, tagPerson{}))
	money.feast = true
	assert.False(t, isMoneyDay(money, tagPerson{}))
}

// 조심할 달과 하루라도 겹치는 기간은 조심할 날이 없다고 말하지 않습니다. 길이가 같은 다른 기간이 있으면 그것을 냅니다.
func TestFindCalmDays_SkipsCautionMonths(t *testing.T) {
	var days []day
	for i := range 2*minCalmDays + 1 {
		d := tagDay(i, enginev1.LuckLevel_LUCK_LEVEL_NEUTRAL, nil)
		d.caution, d.hardMonth = i == minCalmDays, i == 0
		days = append(days, d)
	}
	hit, ok := findCalmDays(tagPerson{days: days})
	require.True(t, ok)
	assert.Len(t, hit.periods, 1)
	assert.Equal(t, days[minCalmDays+1].date, hit.period.Start.Time)

	days[2*minCalmDays].hardMonth = true
	_, ok = findCalmDays(tagPerson{days: days})
	assert.False(t, ok)
}

func TestIsSchoolBreak(t *testing.T) {
	for date, want := range map[time.Time]bool{
		on2027(time.July, 19): false, on2027(time.July, 20): true, on2027(time.August, 20): true, on2027(time.August, 21): false,
		on2027(time.December, 24): false, on2027(time.December, 25): true, on2027(time.February, 28): true, on2027(time.March, 1): false,
	} {
		assert.Equal(t, want, isSchoolBreak(date), date)
	}
}

// 삼합의 이름표는 타고난 글자와 그날의 글자를 부르고, 삼합이 둘이면 글자 없는 글을 씁니다(AQ14).
func TestTagText_NamesTripleLetters(t *testing.T) {
	const ja, in, myo, o, mi, sul, hae = enginev1.Branch_BRANCH_JA, enginev1.Branch_BRANCH_IN, enginev1.Branch_BRANCH_MYO, enginev1.Branch_BRANCH_O,
		enginev1.Branch_BRANCH_MI, enginev1.Branch_BRANCH_SUL, enginev1.Branch_BRANCH_HAE
	pillar := func(b enginev1.Branch) *enginev1.Pillar { return &enginev1.Pillar{Branch: b} }
	chart := func(year, month, dayOf, hour enginev1.Branch) *enginev1.ChartResponse {
		return &enginev1.ChartResponse{Pillars: &enginev1.FourPillars{Year: pillar(year), Month: pillar(month), Day: pillar(dayOf), Hour: pillar(hour)}}
	}
	text := func(kind gen.ReportTagKind, natal *enginev1.ChartResponse, branches ...enginev1.Branch) string {
		c := &composer{reading: reading{chart: natal}, variants: baseText, texts: func(_, key string, params values) (sentence, bool) {
			name := strings.TrimPrefix(strings.TrimPrefix(key, "branch."), "new_year.tag.")
			if params != nil {
				name += " " + params["natal_letters"].Text + " + " + params["day_letter"].Text
			}
			return sentence{{Text: name}}, true
		}}
		hit := tagHit{rule: tagRule{kind: kind}}
		for _, b := range branches {
			hit.days = append(hit.days, day{engine: &enginev1.MonthDay{Pillar: pillar(b)}})
		}
		return plain(c.text(c.tagText(hit)...))
	}
	assert.Equal(t, "samhap.text.letters hae, myo + mi", text("samhap", chart(myo, ja, hae, myo), mi, mi), "부르는 차례대로, 같은 글자는 한 번")
	assert.Equal(t, "samhap_with_year.text.letters hae + myo", text("samhap_with_year", chart(hae, ja, in, ja), myo))
	assert.Equal(t, "samhap.text", text("samhap", chart(hae, myo, in, o), mi, sul), "삼합이 둘")
	assert.Equal(t, "dohwa.text", text("dohwa", chart(hae, myo, in, o), mi))
}
