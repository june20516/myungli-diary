package newyear

import (
	_ "embed"
	"encoding/json"
	"fmt"
	"math"

	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
)

// tagShares2027은 이름표를 고를 때의 비율(그해 12월 31일까지), shownShares2027은 화면이 말하는 비율(풀이의 끝까지)입니다.
var (
	//go:embed tag_shares_2027.json
	tagShares2027 []byte
	//go:embed tag_shares_shown_2027.json
	shownShares2027 []byte
)

// everyone은 비율의 분모입니다.
const everyone = 10000

// tagShare는 만 명 가운데 그만큼, 또는 더 많이 드는 사람의 수입니다.
type tagShare int

// common은 절반이 넘는 사람에게 있는지입니다. 그런 것은 그 사람에게 유난하지 않습니다.
func (s tagShare) common() bool { return s > everyone/2 }

// oneIn은 몇 명 중 1명인지를 유효숫자 두 자리로 어림한 것입니다. 표본으로 잴 수 있는 끝은 rarest입니다.
func (s tagShare) oneIn() int {
	return min(rarest, roundTwoDigits(everyone/float64(max(s, 1))))
}

func roundTwoDigits(n float64) int {
	unit := math.Pow(10, max(0, math.Floor(math.Log10(max(n, 1)))-1))
	return int(math.Round(n/unit) * unit)
}

// tagStep은 이날(edition.dayNumber)부터 만드는 리포트의 비율입니다. JSON에서는 [날, 비율]입니다.
type tagStep [2]int

// tagShares는 이름표마다, 드는 수마다의 비율입니다. 늦게 만들면 남은 날에서 세므로 만드는 날에 따라 달라집니다.
type tagShares map[gen.ReportTagKind]map[int][]tagStep

// tagShareTable은 비율 표입니다. 원국의 글자를 보는 이름표가 있어 태어난 시간을 아는 사람과 모르는 사람을 나눕니다.
// 가상의 사람들에게 tagsOn(고르는 비율)과 shownTagsOn(보여 주는 비율)을 돌려 셉니다(TestTagShareTable).
type tagShareTable struct {
	TimeKnown   tagShares `json:"timeKnown"`
	TimeUnknown tagShares `json:"timeUnknown"`
}

// mustTagShares는 빌드에 넣은 표를 읽습니다. 읽지 못하면 빌드가 잘못된 것이라 시작하지 않습니다.
func mustTagShares(raw []byte) tagShareTable {
	var table tagShareTable
	if err := json.Unmarshal(raw, &table); err != nil {
		panic(fmt.Sprintf("이름표 비율 표 읽기: %v", err))
	}
	return table
}

func (t tagShareTable) shares(timeKnown bool) tagShares {
	if timeKnown {
		return t.TimeKnown
	}
	return t.TimeUnknown
}

// of는 madeOn(edition.dayNumber)에 만드는 리포트에서 kind가 value만큼, 또는 더 많이 드는 사람의 비율입니다. 표본에 없을 만큼 드물면 0입니다.
// 표의 첫날보다 먼저 만들면 첫날의 비율입니다. 고를 날이 한 해 전체로 같기 때문입니다.
func (t tagShares) of(kind gen.ReportTagKind, value, madeOn int) tagShare {
	nearest := math.MaxInt
	for counted := range t[kind] {
		if counted >= value {
			nearest = min(nearest, counted)
		}
	}
	share := tagShare(0)
	for i, step := range t[kind][nearest] {
		if i == 0 || step[0] <= madeOn {
			share = tagShare(step[1])
		}
	}
	return share
}
