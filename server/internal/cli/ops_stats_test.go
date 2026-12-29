package cli

import (
	"bytes"
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/ops"
)

func sampleStats() ops.Stats {
	one := int64(1)
	return ops.Stats{
		AsOf: time.Date(2026, 11, 26, 3, 0, 0, 0, time.UTC), TimeZone: "UTC",
		Totals:        ops.StatsTotals{CompletedAccounts: 4, IncompleteAccounts: 1, DeletedAccounts: 2, LiveDiaries: 9, Writers: 3},
		Daily:         []ops.StatsDay{{Date: "2026-11-25", StatsFlow: ops.StatsFlow{CompletedSignups: 2, Diaries: 3}}},
		Today:         ops.StatsDay{Date: "2026-11-26"},
		Recent:        ops.StatsFlow{CompletedSignups: 2, Diaries: 3},
		Previous:      ops.StatsFlow{CompletedSignups: 4},
		Activity:      ops.StatsActivity{Last1Day: 1, Last7Days: 2, Last30Days: 4},
		Notifications: ops.StatsNotifications{EnabledAccounts: 1, Sent: 5, Failed: 1},
		Cohorts: []ops.StatsCohort{
			{Week: "2026-10-12", CompletedAccounts: 4, Wrote: 2, WroteOnSignupDay: 1, WroteAfter1Week: &one, WroteAfter4Weeks: &one},
			{Week: "2026-11-23"},
		},
	}
}

func statsText(t *testing.T, stats ops.Stats) string {
	t.Helper()
	var out bytes.Buffer
	require.NoError(t, printStats(&out, stats))
	return out.String()
}

// fields는 label로 시작하는 줄의 나머지를 공백 하나로 이어 돌려줍니다.
func fields(t *testing.T, text, label string) string {
	t.Helper()
	for line := range strings.Lines(text) {
		if rest, ok := strings.CutPrefix(line, label+" "); ok {
			return strings.Join(strings.Fields(rest), " ")
		}
	}
	t.Fatalf("%q 줄이 없습니다:\n%s", label, text)
	return ""
}

func TestPrintStats_ShowsRatiosWithCounts(t *testing.T) {
	text := statsText(t, sampleStats())
	assert.Contains(t, text, "기준 시각 2026-11-26T03:00:00Z (UTC)")
	assert.Equal(t, "5", fields(t, text, "활성 계정"))
	assert.Equal(t, "50.0% (2/4)", fields(t, text, "최근 7일"))
	assert.Equal(t, "25.0% (1/4)", fields(t, text, "알림을 켠 계정"))
	assert.Equal(t, "2 2 0 0 0 3", fields(t, text, "2026-11-25"))
	assert.Equal(t, "-2 (-50.0%) -2 (-50.0%) +0 +0 +0 +3", fields(t, text, "증감"))
	assert.Equal(t, "4 0 0 50.0% (2/4) 25.0% (1/4) 25.0% (1/4) 25.0% (1/4)", fields(t, text, "2026-10-12"))
}

func TestPrintStats_EmptyDenominatorAndOpenPeriodAreDashes(t *testing.T) {
	text := statsText(t, sampleStats())
	assert.Equal(t, "0 0 0 - - - -", fields(t, text, "2026-11-23"))

	stats := sampleStats()
	stats.Cohorts[1].CompletedAccounts = 2
	assert.Equal(t, "2 0 0 0.0% (0/2) 0.0% (0/2) - -", fields(t, statsText(t, stats), "2026-11-23"), "기간이 끝나지 않은 주는 0%가 아닙니다")

	stats.Totals = ops.StatsTotals{}
	assert.Equal(t, "-", fields(t, statsText(t, stats), "최근 1일"))
}

func TestPrintStats_CohortsOnlyWhenRequested(t *testing.T) {
	assert.Contains(t, statsText(t, sampleStats()), "[가입 주별")
	stats := sampleStats()
	stats.Cohorts = nil
	assert.NotContains(t, statsText(t, stats), "[가입 주별")
}

func TestPrintStats_ShowsAsOfInStatsTimeZone(t *testing.T) {
	stats := sampleStats()
	stats.TimeZone = "Asia/Seoul"
	assert.Contains(t, statsText(t, stats), "기준 시각 2026-11-26T12:00:00+09:00 (Asia/Seoul)")
}

func TestPrintStats_ColumnsLineUpWithHangul(t *testing.T) {
	rows := flowRows(sampleStats())
	var out bytes.Buffer
	printer := &statsPrinter{w: &out}
	printer.table(rows)
	require.NoError(t, printer.err)
	var widths []int
	for line := range strings.Lines(out.String()) {
		widths = append(widths, displayWidth(strings.TrimSuffix(line, "\n")))
	}
	for _, width := range widths {
		assert.Equal(t, widths[0], width)
	}
}

func TestLocalTimeZoneName(t *testing.T) {
	link := func(target string) func(string) (string, error) {
		return func(string) (string, error) { return target, nil }
	}
	noLink := func(string) (string, error) { return "", errors.New("링크 아님") }
	for name, tt := range map[string]struct {
		tz       string
		readlink func(string) (string, error)
		want     string
	}{
		"macOS 링크":   {"", link("/var/db/timezone/zoneinfo/Asia/Seoul"), "Asia/Seoul"},
		"Linux 링크":   {"", link("../usr/share/zoneinfo/America/New_York"), "America/New_York"},
		"TZ가 먼저":     {"Asia/Tokyo", link("/usr/share/zoneinfo/Asia/Seoul"), "Asia/Tokyo"},
		"링크 아님":      {"", noLink, ""},
		"zoneinfo 밖": {"", link("/etc/other"), ""},
		"모르는 이름의 TZ": {"KST-9", link("/usr/share/zoneinfo/Asia/Seoul"), ""},
	} {
		t.Run(name, func(t *testing.T) {
			got, err := localTimeZoneName(tt.tz, tt.readlink)
			assert.Equal(t, tt.want, got)
			assert.Equal(t, tt.want == "", err != nil)
		})
	}
}
