package newyear

import (
	"time"

	"github.com/june20516/myungli-diary/server/internal/report"
)

// edition은 해마다 달라지는 것입니다. 새해 리포트는 여기에 한 줄을 더하고, 그해의 원고와 희소성 표(rarity_table.py)를 넣어 만듭니다.
type edition struct {
	year int
	// slots는 그해에만 맞는 문장의 슬롯과 키 앞부분입니다.
	slots string
	// sameName은 해, 달, 날의 간지가 같은 날입니다. sameNameKey는 그날 문장의 키 가운데 부분입니다.
	sameName    time.Time
	sameNameKey string
	rarity      rarityTable
}

var editions = map[string]edition{
	report.NewYear2027: {
		year: 2027, slots: "new_year_2027",
		sameName: time.Date(2027, time.July, 27, 0, 0, 0, 0, time.UTC), sameNameKey: "jeongmi",
		rarity: mustRarity(rarity2027),
	},
}
