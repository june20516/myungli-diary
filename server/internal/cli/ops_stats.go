package cli

import (
	"errors"
	"fmt"
	"io"
	"os"
	"strconv"
	"strings"
	"time"
	"unicode"

	"github.com/june20516/myungli-diary/server/internal/ops"
)

// 운영 지표(server ops stats, #1831)의 인자 해석과 출력입니다.
// 날짜와 주는 UTC로 나누고, --local이면 이 컴퓨터의 시간대로 나눕니다(S179).

type opsStatsRequest struct {
	Weeks    int    `json:"weeks,omitempty"`
	TimeZone string `json:"timeZone,omitempty"`
	Reason   string `json:"reason"`
}

func parseOpsStats(args []string) (opsCommand, error) {
	f := newOpsFlags("stats")
	weeks := f.fs.Int("weeks", 0, "가입 주별 표에 담을 주 수(1~52)")
	local := f.fs.Bool("local", false, "날짜와 주를 이 컴퓨터의 시간대로 나눔(기본 UTC)")
	reason, err := f.parse(args)
	if err != nil {
		return opsCommand{}, err
	}

	request := opsStatsRequest{Reason: reason}
	if f.isSet("weeks") {
		if *weeks < 1 || *weeks > ops.MaxStatsWeeks {
			return opsCommand{}, usageErrorf("ops stats: --weeks는 1~%d여야 합니다", ops.MaxStatsWeeks)
		}
		request.Weeks = *weeks
	}
	if *local {
		if request.TimeZone, err = localTimeZoneName(os.Getenv("TZ"), os.Readlink); err != nil {
			return opsCommand{}, usageErrorf("ops stats: --local: %v", err)
		}
	}
	return opsCommand{env: *f.env, action: opsRequest("/ops/v1/stats", request, *f.json, printStats)}, nil
}

// errLocalTimeZone은 이 컴퓨터의 IANA 시간대 이름을 알 수 없을 때입니다.
var errLocalTimeZone = errors.New("이 컴퓨터의 시간대 이름을 알 수 없습니다. TZ=Asia/Seoul처럼 환경 변수로 정해 주세요")

// localTimeZoneName은 이 컴퓨터의 IANA 시간대 이름을 찾습니다. Go는 이름 없이 "Local"만 알려 주므로
// TZ 환경 변수를 먼저 보고, 없으면 /etc/localtime이 가리키는 zoneinfo 경로에서 읽습니다.
func localTimeZoneName(tz string, readlink func(string) (string, error)) (string, error) {
	name := strings.TrimPrefix(tz, ":")
	if name == "" {
		target, err := readlink("/etc/localtime")
		if err != nil {
			return "", errLocalTimeZone
		}
		_, name, _ = strings.Cut(target, "zoneinfo/")
	}
	if name == "" || name == "Local" {
		return "", errLocalTimeZone
	}
	if _, err := time.LoadLocation(name); err != nil {
		return "", errLocalTimeZone
	}
	return name, nil
}

func printStats(w io.Writer, stats ops.Stats) error {
	location, err := time.LoadLocation(stats.TimeZone)
	if err != nil {
		return fmt.Errorf("응답의 시간대: %w", err)
	}
	out := &statsPrinter{w: w}
	out.printf("기준 시각 %s (%s)\n", stats.AsOf.In(location).Format(time.RFC3339), cell(stats.TimeZone))

	totals := stats.Totals
	out.section("총합")
	out.table([][]string{
		{"활성 계정", count(totals.CompletedAccounts + totals.IncompleteAccounts)},
		{"  가입을 마침", count(totals.CompletedAccounts)},
		{"  마치지 않음", count(totals.IncompleteAccounts)},
		{"삭제된 계정", count(totals.DeletedAccounts)},
		{"일기(지운 일기 제외)", count(totals.LiveDiaries)},
		{"일기를 쓴 계정(지운 일기 포함)", count(totals.Writers)},
	})

	out.section("흐름")
	out.table(flowRows(stats))
	out.printf("마침, 안 마침, 뒤에 탈퇴는 그날 가입한 계정의 지금 상태입니다. 새 일기는 나중에 지운 일기도 셉니다.\n")

	completed := totals.CompletedAccounts
	out.section("활동(가입을 마친 계정)")
	out.table([][]string{
		{"최근 1일", ratio(stats.Activity.Last1Day, completed)},
		{"최근 7일", ratio(stats.Activity.Last7Days, completed)},
		{"최근 30일", ratio(stats.Activity.Last30Days, completed)},
	})
	out.printf("활동 시각은 24시간에 한 번까지만 갱신되어 실제보다 적습니다. 1일 값이 가장 많이 어긋납니다.\n")

	out.section("습관(어제까지 7일 동안 일기를 쓴 날)")
	out.table([][]string{
		{"1일", count(stats.WritingDays.OneDay)},
		{"2~3일", count(stats.WritingDays.TwoToThreeDays)},
		{"4일 이상", count(stats.WritingDays.FourOrMoreDays)},
	})

	out.section("아침 알림")
	out.table([][]string{
		{"알림을 켠 계정", ratio(stats.Notifications.EnabledAccounts, completed)},
		{"발송 성공(어제까지 7일, 기기 기준)", count(stats.Notifications.Sent)},
		{"발송 실패(어제까지 7일, 기기 기준)", count(stats.Notifications.Failed)},
	})

	if len(stats.Cohorts) > 0 {
		out.section("가입 주별(가입을 마친 계정)")
		out.table(cohortRows(stats.Cohorts))
		out.printf("1주 뒤는 가입 뒤 7~13일째, 4주 뒤는 28~34일째에 일기를 쓴 비율입니다. 기간이 끝나지 않은 주는 -입니다.\n")
	}
	out.printf("\n심사용, 시험용, 개발자 계정이 들어 있습니다. 합치기로 없어진 계정은 가입과 탈퇴에 들어갑니다.\n")
	return out.err
}

func flowRows(stats ops.Stats) [][]string {
	rows := [][]string{{"날짜", "가입", "마침", "안 마침", "뒤에 탈퇴", "탈퇴", "새 일기"}}
	add := func(label string, flow ops.StatsFlow) {
		row := []string{label}
		for _, n := range flowCounts(flow) {
			row = append(row, count(n))
		}
		rows = append(rows, row)
	}
	for _, day := range stats.Daily {
		add(cell(day.Date), day.StatsFlow)
	}
	add(cell(stats.Today.Date)+" (진행 중)", stats.Today.StatsFlow)
	add("어제까지 7일", stats.Recent)
	add("그 앞 7일", stats.Previous)

	changes := []string{"증감"}
	previous := flowCounts(stats.Previous)
	for i, n := range flowCounts(stats.Recent) {
		changes = append(changes, change(n, previous[i]))
	}
	return append(rows, changes)
}

// flowCounts는 흐름 표의 칸 순서대로 센 값입니다.
func flowCounts(flow ops.StatsFlow) []int64 {
	return []int64{flow.Signups(), flow.CompletedSignups, flow.IncompleteSignups, flow.DeletedSignups, flow.Withdrawals, flow.Diaries}
}

func cohortRows(cohorts []ops.StatsCohort) [][]string {
	rows := [][]string{{"가입한 주", "마침", "안 마침", "뒤에 탈퇴", "첫 일기", "가입 당일", "1주 뒤", "4주 뒤"}}
	for _, cohort := range cohorts {
		total := cohort.CompletedAccounts
		rows = append(rows, []string{
			cell(cohort.Week), count(total), count(cohort.IncompleteAccounts), count(cohort.DeletedAccounts),
			ratio(cohort.Wrote, total), ratio(cohort.WroteOnSignupDay, total),
			ratioOrEmpty(cohort.WroteAfter1Week, total), ratioOrEmpty(cohort.WroteAfter4Weeks, total),
		})
	}
	return rows
}

func count(n int64) string { return strconv.FormatInt(n, 10) }

// ratio는 비율과 사람 수를 함께 씁니다(25.0% (1/4)). 분모가 0이면 "-"입니다.
func ratio(n, total int64) string {
	if total == 0 {
		return opsEmpty
	}
	return fmt.Sprintf("%.1f%% (%d/%d)", percent(n, total), n, total)
}

func ratioOrEmpty(n *int64, total int64) string {
	if n == nil {
		return opsEmpty
	}
	return ratio(*n, total)
}

// change는 앞 기간보다 늘거나 준 수와 비율입니다. 앞 기간이 0이면 수만 씁니다.
func change(recent, previous int64) string {
	diff := recent - previous
	if previous == 0 {
		return fmt.Sprintf("%+d", diff)
	}
	return fmt.Sprintf("%+d (%+.1f%%)", diff, percent(diff, previous))
}

func percent(n, total int64) float64 { return float64(n) / float64(total) * 100 }

// statsPrinter는 첫 쓰기 오류를 기억하고 그 뒤의 쓰기를 건너뜁니다.
type statsPrinter struct {
	w   io.Writer
	err error
}

func (p *statsPrinter) printf(format string, args ...any) {
	if p.err == nil {
		_, p.err = fmt.Fprintf(p.w, format, args...)
	}
}

func (p *statsPrinter) section(title string) { p.printf("\n[%s]\n", title) }

// table은 첫 칸은 왼쪽, 나머지 칸은 오른쪽에 맞춰 씁니다. 숫자 열이 어긋나지 않게 한글을 두 칸으로 셉니다
// (tabwriter는 한글도 한 칸으로 셈).
func (p *statsPrinter) table(rows [][]string) {
	widths := make([]int, len(rows[0]))
	for _, row := range rows {
		for i, value := range row {
			widths[i] = max(widths[i], displayWidth(value))
		}
	}
	for _, row := range rows {
		var line strings.Builder
		for i, value := range row {
			padding := strings.Repeat(" ", widths[i]-displayWidth(value))
			if i == 0 {
				line.WriteString(value + padding)
			} else {
				line.WriteString("  " + padding + value)
			}
		}
		p.printf("%s\n", line.String())
	}
}

// displayWidth는 터미널에서 차지하는 칸 수입니다. 이 출력의 넓은 글자는 한글뿐입니다.
func displayWidth(s string) int {
	width := 0
	for _, r := range s {
		width++
		if unicode.Is(unicode.Hangul, r) {
			width++
		}
	}
	return width
}
