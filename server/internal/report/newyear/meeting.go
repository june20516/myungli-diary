package newyear

import (
	"slices"
	"strings"

	"github.com/june20516/myungli-diary/server/internal/gen/enginev1"
	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
)

// 한 자리에 관계가 여럿이면 앞의 것을 씁니다(AQ8-WR4).
var yearMeetOrder = []string{"chung", "hyeong", "branch_hap", "stem_hap"}

// 달에서 고를 관계의 차례입니다. 관계마다 한 번만 씁니다(AQ8-WR5).
var monthMeetOrder = []string{"chung", "stem_hap", "branch_hap", "hyeong"}

// 태어난 날에 가까운 자리를 먼저 씁니다(AQ8-WR5).
var palaceOrder = []string{"day", "month", "hour", "year"}

// yearMeetLimit은 해의 풀이에 적는 자리의 수입니다.
const yearMeetLimit = 2

// meeting은 해나 달의 글자가 원국의 한 자리와 만나는 관계입니다.
type meeting struct {
	// kind는 관계(chung 등), position은 원국의 글자 자리(day_branch 등)입니다.
	kind, position string
}

// palace는 자리의 기둥(year, month, day, hour)입니다.
func (m meeting) palace() string {
	palace, _, _ := strings.Cut(m.position, "_")
	return palace
}

// meetings는 무효가 되지 않은 관계입니다. 합 때문에 풀린 충은 만나지 않는 것으로 봅니다.
func meetings(relations []*enginev1.Relation) []meeting {
	var out []meeting
	for _, r := range relations {
		if r.GetSuppressedBy() == enginev1.RelationKind_RELATION_KIND_UNSPECIFIED {
			out = append(out, meeting{kind: enumName(r.GetKind()), position: enumName(r.GetNatalPosition())})
		}
	}
	return out
}

// yearMeetings는 해의 풀이에 적을 만남입니다. 기둥 하나에 하나, 많아야 둘입니다.
func yearMeetings(all []meeting) []meeting {
	sorted := slices.SortedStableFunc(slices.Values(all), func(a, b meeting) int {
		if d := slices.Index(yearMeetOrder, a.kind) - slices.Index(yearMeetOrder, b.kind); d != 0 {
			return d
		}
		return palaceRank(a) - palaceRank(b)
	})
	var out []meeting
	for _, m := range sorted {
		taken := slices.ContainsFunc(out, func(o meeting) bool { return o.palace() == m.palace() })
		if !taken && len(out) < yearMeetLimit {
			out = append(out, m)
		}
	}
	return out
}

func palaceRank(m meeting) int { return slices.Index(palaceOrder, m.palace()) }

// monthMeetings는 달마다 덧붙일 만남입니다(달의 순서 → 만남). 같은 글이 되풀이되지 않게 관계마다 한 번만 고릅니다.
// 아직 쓰지 않은 기둥, palaceOrder, 이른 달 차례로 고르고, 한 달에는 하나만 붙입니다.
// 같은 글자와 충이면서 형이면 충만 봅니다. 해의 풀이와 같은 말을 하기 위해서입니다(AQ8-R15).
// 마지막 달(축월)은 한 해를 맺는 글이라 붙이지 않습니다.
// people은 관계 주제에서 꼽은 달의 종류(달의 순서 → 종류)입니다. 그 글과 반대되는 만남은 고르지 않습니다.
func monthMeetings(months []*enginev1.MonthLuck, people map[int]gen.ReportNotableMonthKind) map[int]meeting {
	chosen := map[int]meeting{}
	usedPalaces := map[string]bool{}
	for _, kind := range monthMeetOrder {
		month, found := -1, meeting{}
		for i, m := range months[:len(months)-1] {
			if _, taken := chosen[i]; taken {
				continue
			}
			all := meetings(m.GetReading().GetRelations())
			for _, candidate := range all {
				clashes := kind == "hyeong" && slices.Contains(all, meeting{kind: "chung", position: candidate.position})
				if candidate.kind == kind && !clashes && !contradicts(people[i], kind) && (month < 0 || betterPalace(candidate, found, usedPalaces)) {
					month, found = i, candidate
				}
			}
		}
		if month >= 0 {
			chosen[month] = found
			usedPalaces[found.palace()] = true
		}
	}
	return chosen
}

// contradicts는 관계의 좋은 달에 부딪히는 만남이, 조심할 달에 어울리는 만남이 오는지입니다(AQ8-R17).
func contradicts(people gen.ReportNotableMonthKind, meeting string) bool {
	clash := meeting == "chung" || meeting == "hyeong"
	return (people == "good" && clash) || (people == "caution" && !clash)
}

func betterPalace(a, b meeting, used map[string]bool) bool {
	if used[a.palace()] != used[b.palace()] {
		return !used[a.palace()]
	}
	return palaceRank(a) < palaceRank(b)
}
