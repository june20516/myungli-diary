package newyear

import (
	_ "embed"
	"encoding/json"
	"fmt"
	"slices"
	"strings"
)

// rarest는 희소성을 숫자로 말하는 끝입니다. 이보다 드물면 "5,000명 중 1명도 안 됨"입니다.
const rarest = 5000

//go:embed rarity_2027.json
var rarity2027 []byte

// rarityTable은 한 해의 풀이가 같은 사람이 몇 명 중 1명인지입니다. rarity_table.py가 만들고, rarest보다 드문 것은 없습니다.
type rarityTable struct {
	// TimeKnown은 태어난 시간을 아는 사람, TimeUnknown은 모르는 사람의 표입니다.
	TimeKnown   map[string]int `json:"timeKnown"`
	TimeUnknown map[string]int `json:"timeUnknown"`
}

// mustRarity는 빌드에 넣은 표를 읽습니다. 읽지 못하면 빌드가 잘못된 것이라 시작하지 않습니다.
func mustRarity(raw []byte) rarityTable {
	var table rarityTable
	if err := json.Unmarshal(raw, &table); err != nil {
		panic(fmt.Sprintf("희소성 표 읽기: %v", err))
	}
	return table
}

// oneIn은 몇 명 중 1명인지 돌려줍니다. rarest보다 드물면 under가 참입니다.
func (t rarityTable) oneIn(key string, timeKnown bool) (count int, under bool) {
	counts := t.TimeUnknown
	if timeKnown {
		counts = t.TimeKnown
	}
	if count, ok := counts[key]; ok {
		return count, false
	}
	return rarest, true
}

// rarityKey는 같은 해를 만나는 사람을 가르는 값(일간, 용신, 해와 원국이 만나는 관계와 자리)입니다. rarity_table.py의 key와 같은 모양입니다.
func rarityKey(dayStem, yongsin string, meets []meeting) string {
	parts := make([]string, len(meets))
	for i, m := range meets {
		parts[i] = m.kind + "." + m.position
	}
	slices.Sort(parts)
	return strings.Join([]string{dayStem, yongsin, strings.Join(parts, ",")}, "|")
}
