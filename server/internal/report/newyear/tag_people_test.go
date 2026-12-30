package newyear

import (
	"cmp"
	"compress/gzip"
	"encoding/json"
	"os"
	"runtime"
	"slices"
	"sync"
	"testing"
	"time"

	openapi_types "github.com/oapi-codegen/runtime/types"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
	"github.com/june20516/myungli-diary/server/internal/report"
)

// checkTags는 리포트의 이름표가 계약과 고르는 규칙에 맞는지 봅니다. some이면 하나 이상 있어야 합니다.
func checkTags(r gen.NewYearReport, some bool) []string {
	var problems []string
	fail := func(ok bool, problem string) {
		if !ok {
			problems = append(problems, "이름표: "+problem)
		}
	}
	if r.Tags == nil {
		return []string{"이름표 목록이 없음"}
	}
	tags := *r.Tags
	fail(len(tags) <= maxTags, "넷이 넘음")
	fail(!some || len(tags) > 0, "하나도 없음")
	families := map[gen.ReportTagFamily]bool{}
	levels := map[string]gen.LuckLevel{}
	for _, day := range r.Calendar.Days {
		levels[day.Date.String()] = day.LuckLevel
	}
	sameName := editions[report.NewYear2027].sameName
	for _, date := range datesSpoken(r.SpecialDays) {
		fail(!date.Equal(sameName), "7월 27일을 특별한 날로 권함")
	}
	rarer := 0
	for _, tag := range tags {
		fail(tag.Kind.Valid() && tag.Family.Valid(), "계약에 없는 종류나 갈래")
		fail(!families[tag.Family], "같은 갈래가 둘")
		families[tag.Family] = true
		fail(tag.Rarity == nil || tag.Rarity.OneIn >= minOneIn, "흔한데 드문 정도를 말함")
		// 비율은 유효숫자 두 자리라 같은 값이 이어질 수 있지만, 뒤의 것이 더 드물 수는 없습니다. 드문 정도가 없는 것은 가장 흔한 쪽입니다.
		order := -1
		if tag.Rarity != nil {
			order = -tag.Rarity.OneIn
		}
		fail(rarer == 0 || rarer <= order, "드문 차례가 아님")
		rarer = order

		switch tag.Kind {
		case "gwiin_year":
			fail(tag.Count == nil && tag.Period == nil && tag.AllDates == nil && len(tag.Dates) == 0, "한 해에 날이 있음")
		case "good_days_run", "no_caution_run", "good_months_run":
			fail(tag.AllPeriods != nil && (*tag.AllPeriods)[0] == *tag.Period, "이어지는 때의 첫째가 다름")
			fail(tag.Count != nil && tag.Period != nil && tag.AllDates == nil && len(tag.Dates) == 0, "기간의 모양이 다름")
		default:
			if tag.Count == nil || tag.AllDates == nil || tag.Period != nil {
				fail(false, "날의 모양이 다름")
				continue
			}
			all := *tag.AllDates
			fail(len(all) == tag.Count.Value && len(tag.Dates) == min(maxTagDates, len(all)), "날의 수가 다름")
			for _, date := range tag.Dates {
				fail(slices.Contains(all, date), "글로 적은 날짜가 드는 날에 없음")
			}
			for _, date := range all {
				fail(levels[date.String()] != "" && levels[date.String()] != "caution", "조심할 날이 듦")
				fail(!date.Equal(sameName), "7월 27일이 듦")
			}
		}
	}
	return problems
}

// repeatedTagDates는 이름표가 글로 적은 날짜 가운데 특별한 날이나 앞의 이름표가 이미 말한 것의 수입니다.
func repeatedTagDates(r gen.NewYearReport) int {
	spoken, repeated := datesSpoken(r.SpecialDays), 0
	for _, tag := range *r.Tags {
		for _, date := range tag.Dates {
			if slices.Contains(spoken, date) {
				repeated++
			}
		}
		spoken = append(spoken, tag.Dates...)
	}
	return repeated
}

// tagsFile은 사람마다 드는 이름표 전부(고르기 전)와 고른 것, 글로 적은 날짜, 특별한 날, 한눈에 본 두 달을 적는 파일입니다. core가 센 값과 견줍니다.
// NEW_YEAR_TAGS_OUT이 없으면 적지 않습니다.
type tagsFile struct {
	t    *testing.T
	mu   sync.Mutex
	file *os.File
	zip  *gzip.Writer
}

type foundTag struct {
	Kind   gen.ReportTagKind    `json:"kind"`
	Value  int                  `json:"value"`
	Dates  []string             `json:"dates"`
	Period *gen.ReportTagPeriod `json:"period,omitempty"`
	Chosen bool                 `json:"chosen"`
	// Written은 리포트에 글로 적은 날짜입니다. 고른 이름표에만 있습니다.
	Written []openapi_types.Date `json:"written,omitempty"`
	OneIn   int                  `json:"oneIn"`
}

func newTagsFile(t *testing.T) *tagsFile {
	t.Helper()
	path := os.Getenv("NEW_YEAR_TAGS_OUT")
	if path == "" {
		return &tagsFile{t: t}
	}
	file, err := os.Create(path) //nolint:gosec // 시험을 돌리는 사람이 고른 파일입니다.
	require.NoError(t, err)
	return &tagsFile{t: t, file: file, zip: gzip.NewWriter(file)}
}

// write는 한 사람을 적습니다. reports는 madeOnDays의 순서로 만든 리포트입니다.
func (f *tagsFile) write(index int, r reading, reports []gen.NewYearReport) {
	if f.file == nil {
		return
	}
	shares := editions[report.NewYear2027].tagShares.shares(r.chart.GetPillars().GetHour() != nil)
	days := toDays(r, editions[report.NewYear2027].sameName)
	byDay, special, glance := map[string][]foundTag{}, map[string]gen.ReportSpecialDays{}, map[string]*gen.ReportGlance{}
	for i, at := range madeOnDays {
		hits := tagsOn(r, days, dayOf(at))
		written := map[gen.ReportTagKind][]openapi_types.Date{}
		for _, tag := range *reports[i].Tags {
			written[tag.Kind] = tag.Dates
		}
		found := []foundTag{}
		for _, hit := range hits {
			dates := []string{}
			for _, d := range hit.days {
				dates = append(dates, d.date.Format(time.DateOnly))
			}
			writtenDates, chosen := written[hit.rule.kind]
			found = append(found, foundTag{
				Kind: hit.rule.kind, Value: hit.value, Dates: dates, Period: hit.period,
				Chosen: chosen, Written: writtenDates,
				OneIn: shares.of(hit.rule.kind, hit.value, editions[report.NewYear2027].dayNumber(dayOf(at))).oneIn(),
			})
		}
		day := dayOf(at).Format(time.DateOnly)
		byDay[day], special[day], glance[day] = found, reports[i].SpecialDays, reports[i].Glance
	}
	f.mu.Lock()
	defer f.mu.Unlock()
	if err := json.NewEncoder(f.zip).Encode(map[string]any{"i": index, "tags": byDay, "specialDays": special, "glance": glance}); err != nil {
		f.t.Errorf("이름표 적기: %v", err)
	}
}

func (f *tagsFile) close() {
	if f.file == nil {
		return
	}
	require.NoError(f.t, f.zip.Close())
	require.NoError(f.t, f.file.Close())
}

// tagTally는 만드는 날마다, 이름표마다, 드는 수마다 사람이 몇 명인지 센 것입니다.
type tagTally struct {
	people int
	counts map[gen.ReportTagKind]map[int][]int
}

func (a *tagTally) add(kind gen.ReportTagKind, value, madeOnIndex, days, people int) {
	if a.counts == nil {
		a.counts = map[gen.ReportTagKind]map[int][]int{}
	}
	if a.counts[kind] == nil {
		a.counts[kind] = map[int][]int{}
	}
	if a.counts[kind][value] == nil {
		a.counts[kind][value] = make([]int, days)
	}
	a.counts[kind][value][madeOnIndex] += people
}

// shares는 센 값을 "그만큼, 또는 더 많이 드는 사람"의 비율로 바꿉니다. 비율이 달라지는 날만 적습니다.
func (a *tagTally) shares(firstDay, days int) tagShares {
	out := tagShares{}
	for kind, byValue := range a.counts {
		out[kind] = map[int][]tagStep{}
		atLeast := make([]int, days)
		for _, value := range slices.Backward(sortedKeys(byValue)) {
			var steps []tagStep
			for i, people := range byValue[value] {
				atLeast[i] += people
				share := roundTwoDigits(float64(atLeast[i]*everyone) / float64(a.people))
				if len(steps) == 0 || steps[len(steps)-1][1] != share {
					steps = append(steps, tagStep{firstDay + i, share})
				}
			}
			out[kind][value] = steps
		}
	}
	return out
}

func sortedKeys[K cmp.Ordered, V any](m map[K]V) []K {
	keys := make([]K, 0, len(m))
	for key := range m {
		keys = append(keys, key)
	}
	slices.Sort(keys)
	return keys
}

// TestTagShareTable은 이름표의 비율 표(tag_shares_2027.json)를 만듭니다. 리포트와 같은 규칙(tagsOn)으로 셉니다.
// NEW_YEAR_TAG_SAMPLE은 record_people.py의 sample이 적은 파일입니다. 엔진의 규칙이나 tagRules가 바뀌면 다시 만듭니다.
func TestTagShareTable(t *testing.T) {
	path := os.Getenv("NEW_YEAR_TAG_SAMPLE")
	if path == "" {
		t.Skip("NEW_YEAR_TAG_SAMPLE이 없습니다")
	}
	first := time.Date(2027, time.February, 4, 0, 0, 0, 0, time.UTC)
	days := 366 // 풀이의 마지막 날(2028년 2월 4일)까지입니다. 늦게 만들면 이듬해의 날에서도 고릅니다.

	var mu sync.Mutex
	known, unknown := &tagTally{}, &tagTally{}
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
				r, _ := person.reading(t)
				yearDays := toDays(r, editions[report.NewYear2027].sameName)
				found := make([][]tagHit, days)
				for i := range days {
					found[i] = tagsOn(r, yearDays, first.AddDate(0, 0, i))
				}
				tally := unknown
				if r.chart.GetPillars().GetHour() != nil {
					tally = known
				}
				mu.Lock()
				tally.people++
				for i, hits := range found {
					for _, hit := range hits {
						tally.add(hit.rule.kind, hit.value, i, days, 1)
					}
				}
				mu.Unlock()
			}
		})
	}
	readLines(t, path, lines)
	workers.Wait()

	table := tagShareTable{TimeKnown: known.shares(first.YearDay(), days), TimeUnknown: unknown.shares(first.YearDay(), days)}
	raw, err := json.Marshal(table)
	require.NoError(t, err)
	require.NoError(t, os.WriteFile("tag_shares_2027.json", append(raw, '\n'), 0o600))
	t.Logf("시간을 아는 사람 %d명, 모르는 사람 %d명, 표 %d바이트", known.people, unknown.people, len(raw))
}
