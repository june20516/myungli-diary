package newyear

import (
	"testing"

	"github.com/stretchr/testify/assert"

	"github.com/june20516/myungli-diary/server/internal/gen/enginev1"
	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
)

const (
	chung     = enginev1.RelationKind_RELATION_KIND_CHUNG
	hyeong    = enginev1.RelationKind_RELATION_KIND_HYEONG
	branchHap = enginev1.RelationKind_RELATION_KIND_BRANCH_HAP
	stemHap   = enginev1.RelationKind_RELATION_KIND_STEM_HAP

	yearBranch  = enginev1.Position_POSITION_YEAR_BRANCH
	monthBranch = enginev1.Position_POSITION_MONTH_BRANCH
	dayBranch   = enginev1.Position_POSITION_DAY_BRANCH
	dayStem     = enginev1.Position_POSITION_DAY_STEM
)

func relation(kind enginev1.RelationKind, position enginev1.Position) *enginev1.Relation {
	return &enginev1.Relation{Kind: kind, NatalPosition: position}
}

func TestYearMeetings(t *testing.T) {
	suppressed := relation(chung, monthBranch)
	suppressed.SuppressedBy = branchHap
	got := yearMeetings(meetings([]*enginev1.Relation{
		relation(stemHap, dayStem), relation(hyeong, dayBranch), relation(chung, dayBranch),
		suppressed, relation(branchHap, yearBranch), relation(branchHap, monthBranch),
	}))
	assert.Equal(t, []meeting{{"chung", "day_branch"}, {"branch_hap", "month_branch"}}, got,
		"기둥 하나에 하나, 많아야 둘이고 풀린 충은 뺍니다")
}

func TestMonthMeetings(t *testing.T) {
	month := func(relations ...*enginev1.Relation) *enginev1.MonthLuck {
		return &enginev1.MonthLuck{Reading: &enginev1.LuckReading{Relations: relations}}
	}
	got := monthMeetings([]*enginev1.MonthLuck{
		0: month(relation(chung, yearBranch)),
		1: month(relation(chung, dayBranch), relation(stemHap, dayStem)),
		2: month(relation(chung, dayBranch)),
		3: month(relation(stemHap, dayStem)),
		4: month(relation(branchHap, dayBranch)),
		5: month(relation(branchHap, monthBranch)),
		6: month(relation(hyeong, yearBranch)),
	}, nil)
	assert.Equal(t, map[int]meeting{
		1: {"chung", "day_branch"},
		3: {"stem_hap", "day_stem"},
		5: {"branch_hap", "month_branch"},
	}, got, "관계마다 하나, 한 달에 하나, 쓰지 않은 기둥 먼저이고 마지막 달에는 없습니다")
}

func TestMonthMeetings_ClashIsNotHyeong(t *testing.T) {
	month := func(relations ...*enginev1.Relation) *enginev1.MonthLuck {
		return &enginev1.MonthLuck{Reading: &enginev1.LuckReading{Relations: relations}}
	}
	got := monthMeetings([]*enginev1.MonthLuck{
		0: month(relation(chung, dayBranch)),
		1: month(relation(chung, yearBranch), relation(hyeong, yearBranch)),
		2: month(),
	}, nil)
	assert.Equal(t, map[int]meeting{0: {"chung", "day_branch"}}, got, "충이면서 형인 자리를 형으로 말하지 않습니다")
}

func TestMonthMeetings_FollowPeopleMonth(t *testing.T) {
	month := func(relations ...*enginev1.Relation) *enginev1.MonthLuck {
		return &enginev1.MonthLuck{Reading: &enginev1.LuckReading{Relations: relations}}
	}
	months := []*enginev1.MonthLuck{
		0: month(relation(chung, dayBranch)),
		1: month(relation(stemHap, dayStem)),
		2: month(relation(chung, yearBranch)),
		3: month(),
	}
	assert.Equal(t, map[int]meeting{2: {"chung", "year_branch"}},
		monthMeetings(months, map[int]gen.ReportNotableMonthKind{0: "good", 1: "caution"}), "좋은 달의 충은 다음 차례로, 조심할 달의 합은 뺍니다")
	assert.Equal(t, map[int]meeting{0: {"chung", "day_branch"}, 1: {"stem_hap", "day_stem"}},
		monthMeetings(months, map[int]gen.ReportNotableMonthKind{0: "caution", 1: "good"}))
}
