package ops

import (
	"context"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// 기준 시각 testNow는 2026-11-26(목) 03:00 UTC입니다. 어제까지 7일은 11-19~11-25, 이번 주 월요일은 11-23입니다.

const statsReason = "주간 점검"

func statsAt(day, clock string) time.Time {
	at, err := time.Parse("2006-01-02 15:04", day+" "+clock)
	if err != nil {
		panic(err)
	}
	return at
}

// insertStatsAccount는 가입 시각을 정해 활성 계정을 넣습니다. completed면 프로필도 넣습니다.
func insertStatsAccount(t *testing.T, pool *pgxpool.Pool, createdAt time.Time, completed bool) uuid.UUID {
	t.Helper()
	id := uuid.New()
	_, err := pool.Exec(context.Background(), `INSERT INTO accounts (id, status, last_active_at, created_at) VALUES ($1, 'active', $2, $2)`, id, createdAt)
	require.NoError(t, err)
	if completed {
		insertProfile(t, pool, id)
	}
	return id
}

func insertStatsDeletedAccount(t *testing.T, pool *pgxpool.Pool, createdAt, deletedAt time.Time) {
	t.Helper()
	_, err := pool.Exec(context.Background(), `INSERT INTO accounts (id, status, last_active_at, created_at, deleted_at)
		VALUES (gen_random_uuid(), 'deleted', $2, $1, $2)`, createdAt, deletedAt)
	require.NoError(t, err)
}

// writeDiary는 createdAt에 쓴 일기를 넣습니다. 일기의 날짜는 일부러 쓴 날과 다르게 둡니다.
func writeDiary(t *testing.T, pool *pgxpool.Pool, account uuid.UUID, state string, createdAt time.Time) {
	t.Helper()
	const diaryDate = "2026-01-01"
	_, err := pool.Exec(context.Background(), `INSERT INTO diary_days (account_id, date, all_tags, featured_tags, ruleset_version)
		VALUES ($1, $2, '{}', '[]'::jsonb, 'v1') ON CONFLICT DO NOTHING`, account, diaryDate)
	require.NoError(t, err)
	insertDiary(t, pool, account, diaryDate, "본문", state, createdAt)
}

func insertStatsDevice(t *testing.T, pool *pgxpool.Pool, account uuid.UUID, active bool, status string) uuid.UUID {
	t.Helper()
	id := uuid.New()
	var notifyTime *string
	if status == "enabled" {
		value := "07:30"
		notifyTime = &value
	}
	_, err := pool.Exec(context.Background(), `INSERT INTO devices (id, account_id, installation_id, platform, active, last_seen_at, notify_status, notify_time)
		VALUES ($1, $2, gen_random_uuid(), 'ios', $3, $4, $5, $6::time)`, id, account, active, testNow, status, notifyTime)
	require.NoError(t, err)
	return id
}

func countStats(t *testing.T, svc *Service, weeks int, timeZone string) Stats {
	t.Helper()
	stats, err := svc.Stats(context.Background(), testActor, StatsRequest{Weeks: weeks, TimeZone: timeZone, Reason: statsReason})
	require.NoError(t, err)
	return stats
}

func dayOf(t *testing.T, stats Stats, date string) StatsFlow {
	t.Helper()
	for _, day := range append(stats.Daily, stats.Today) {
		if day.Date == date {
			return day.StatsFlow
		}
	}
	t.Fatalf("%s가 날짜별 흐름에 없습니다", date)
	return StatsFlow{}
}

func TestStats_EmptyDatabaseIsAllZero(t *testing.T) {
	svc, _ := newTestService(t)
	stats := countStats(t, svc, 2, "")
	assert.Equal(t, testNow, stats.AsOf)
	assert.Equal(t, "UTC", stats.TimeZone)
	assert.Zero(t, stats.Totals)
	require.Len(t, stats.Daily, 14)
	assert.Equal(t, "2026-11-12", stats.Daily[0].Date)
	assert.Equal(t, "2026-11-25", stats.Daily[13].Date)
	assert.Equal(t, "2026-11-26", stats.Today.Date)
	require.Len(t, stats.Cohorts, 2)
	assert.Equal(t, "2026-11-16", stats.Cohorts[0].Week)
	assert.Equal(t, "2026-11-23", stats.Cohorts[1].Week)
}

func TestStats_TotalsAndActivity(t *testing.T) {
	svc, pool := newTestService(t)
	long := statsAt("2026-01-05", "10:00")
	writer := insertStatsAccount(t, pool, long, true)
	deletedOnly := insertStatsAccount(t, pool, testNow.Add(-2*24*time.Hour), true)
	insertStatsAccount(t, pool, testNow.Add(-10*24*time.Hour), true)
	insertStatsAccount(t, pool, testNow.Add(-time.Hour), true)
	insertStatsAccount(t, pool, testNow.Add(-time.Hour), false)
	insertStatsDeletedAccount(t, pool, long, testNow.Add(-time.Hour))
	writeDiary(t, pool, writer, "live", long)
	writeDiary(t, pool, writer, "live", long)
	writeDiary(t, pool, deletedOnly, "purged", testNow.Add(-24*time.Hour))

	stats := countStats(t, svc, 0, "")
	assert.Equal(t, StatsTotals{CompletedAccounts: 4, IncompleteAccounts: 1, DeletedAccounts: 1, LiveDiaries: 2, Writers: 2}, stats.Totals)
	assert.Equal(t, StatsActivity{Last1Day: 1, Last7Days: 2, Last30Days: 3}, stats.Activity,
		"가입을 마치지 않은 계정과 삭제된 계정은 활동에 넣지 않습니다")
	assert.Nil(t, stats.Cohorts)
}

func TestStats_FlowSplitsTodayRecentAndPrevious(t *testing.T) {
	svc, pool := newTestService(t)
	account := insertStatsAccount(t, pool, statsAt("2026-11-25", "10:00"), true)
	insertStatsAccount(t, pool, statsAt("2026-11-19", "00:00"), false)
	insertStatsDeletedAccount(t, pool, statsAt("2026-11-18", "23:59"), statsAt("2026-11-20", "10:00"))
	insertStatsAccount(t, pool, statsAt("2026-11-11", "23:59"), true) // 14일 밖
	writeDiary(t, pool, account, "live", statsAt("2026-11-26", "01:00"))
	writeDiary(t, pool, account, "deleted", statsAt("2026-11-25", "11:00"))

	stats := countStats(t, svc, 0, "")
	assert.Equal(t, StatsFlow{CompletedSignups: 1, IncompleteSignups: 1, Withdrawals: 1, Diaries: 1}, stats.Recent)
	assert.Equal(t, StatsFlow{DeletedSignups: 1}, stats.Previous)
	assert.Equal(t, StatsFlow{Diaries: 1}, stats.Today.StatsFlow)
	assert.Equal(t, int64(1), dayOf(t, stats, "2026-11-25").Diaries, "나중에 지운 일기도 새 일기로 셉니다")
	assert.Equal(t, int64(2), stats.Recent.Signups())
}

func TestStats_TimeZoneMovesDayBoundary(t *testing.T) {
	svc, pool := newTestService(t)
	account := insertStatsAccount(t, pool, statsAt("2026-01-05", "10:00"), true)
	writeDiary(t, pool, account, "live", statsAt("2026-11-22", "14:59")) // 한국 11-22 23:59
	writeDiary(t, pool, account, "live", statsAt("2026-11-22", "15:00")) // 한국 11-23 00:00

	utc := countStats(t, svc, 0, "")
	assert.Equal(t, int64(2), dayOf(t, utc, "2026-11-22").Diaries)
	assert.Equal(t, StatsWritingDays{OneDay: 1}, utc.WritingDays)

	seoul := countStats(t, svc, 0, "Asia/Seoul")
	assert.Equal(t, "Asia/Seoul", seoul.TimeZone)
	assert.Equal(t, int64(1), dayOf(t, seoul, "2026-11-22").Diaries)
	assert.Equal(t, int64(1), dayOf(t, seoul, "2026-11-23").Diaries)
	assert.Equal(t, StatsWritingDays{TwoToThreeDays: 1}, seoul.WritingDays)
}

func TestStats_WritingDaysCountsDistinctDays(t *testing.T) {
	svc, pool := newTestService(t)
	joined := statsAt("2026-01-05", "10:00")
	writeOn := func(days ...string) {
		account := insertStatsAccount(t, pool, joined, true)
		for _, day := range days {
			writeDiary(t, pool, account, "live", statsAt(day, "10:00"))
		}
	}
	writeOn("2026-11-20", "2026-11-20", "2026-11-20")
	writeOn("2026-11-19", "2026-11-25")
	writeOn("2026-11-19", "2026-11-20", "2026-11-21")
	writeOn("2026-11-19", "2026-11-20", "2026-11-21", "2026-11-22")
	writeOn("2026-11-18", "2026-11-26") // 7일 밖과 오늘

	assert.Equal(t, StatsWritingDays{OneDay: 1, TwoToThreeDays: 2, FourOrMoreDays: 1}, countStats(t, svc, 0, "").WritingDays)
}

func TestStats_Notifications(t *testing.T) {
	svc, pool := newTestService(t)
	joined := statsAt("2026-01-05", "10:00")
	twoDevices := insertStatsAccount(t, pool, joined, true)
	device := insertStatsDevice(t, pool, twoDevices, true, "enabled")
	insertStatsDevice(t, pool, twoDevices, true, "enabled")
	insertStatsDevice(t, pool, insertStatsAccount(t, pool, joined, true), false, "enabled")
	insertStatsDevice(t, pool, insertStatsAccount(t, pool, joined, true), true, "disabled")
	for date, result := range map[string]string{
		"2026-11-18": "sent", "2026-11-19": "sent", "2026-11-20": "sent", "2026-11-21": "failed", "2026-11-22": "pending", "2026-11-26": "sent",
	} {
		_, err := pool.Exec(context.Background(), `INSERT INTO notification_log (device_id, account_id, local_date, result, claimed_at)
			VALUES ($1, $2, $3, $4, $5)`, device, twoDevices, date, result, statsAt(date, "01:00"))
		require.NoError(t, err)
	}

	assert.Equal(t, StatsNotifications{EnabledAccounts: 1, Sent: 2, Failed: 1}, countStats(t, svc, 0, "").Notifications)
}

func TestStats_Cohorts(t *testing.T) {
	svc, pool := newTestService(t)
	// 2026-10-12(월) 주: 4주 뒤 기간까지 끝났습니다.
	sameDay := insertStatsAccount(t, pool, statsAt("2026-10-12", "10:00"), true)
	writeDiary(t, pool, sameDay, "purged", statsAt("2026-10-12", "23:00"))
	writeDiary(t, pool, sameDay, "live", statsAt("2026-10-19", "00:00")) // 7일째
	writeDiary(t, pool, sameDay, "live", statsAt("2026-11-15", "23:00")) // 34일째
	between := insertStatsAccount(t, pool, statsAt("2026-10-18", "10:00"), true)
	writeDiary(t, pool, between, "live", statsAt("2026-10-24", "10:00")) // 6일째
	writeDiary(t, pool, between, "live", statsAt("2026-11-01", "10:00")) // 14일째
	insertStatsAccount(t, pool, statsAt("2026-10-13", "10:00"), true)
	insertStatsAccount(t, pool, statsAt("2026-10-13", "10:00"), false)
	insertStatsDeletedAccount(t, pool, statsAt("2026-10-13", "10:00"), statsAt("2026-10-14", "10:00"))

	cohorts := countStats(t, svc, 7, "").Cohorts
	require.Len(t, cohorts, 7)
	one := int64(1)
	assert.Equal(t, StatsCohort{
		Week: "2026-10-12", CompletedAccounts: 3, IncompleteAccounts: 1, DeletedAccounts: 1,
		Wrote: 2, WroteOnSignupDay: 1, WroteAfter1Week: &one, WroteAfter4Weeks: &one,
	}, cohorts[0])
}

func TestStats_CohortReturnIsNullUntilPeriodEnds(t *testing.T) {
	_, pool := newTestService(t)
	week := "2026-10-12"
	at := func(day string) StatsCohort {
		for _, cohort := range countStats(t, newServiceAt(pool, statsAt(day, "12:00")), 10, "").Cohorts {
			if cohort.Week == week {
				return cohort
			}
		}
		t.Fatalf("%s 주가 없습니다", week)
		return StatsCohort{}
	}
	// 일요일(10-18) 가입자의 13일째는 10-31, 34일째는 11-21입니다.
	assert.Nil(t, at("2026-10-31").WroteAfter1Week)
	assert.NotNil(t, at("2026-11-01").WroteAfter1Week)
	assert.Nil(t, at("2026-11-21").WroteAfter4Weeks)
	assert.NotNil(t, at("2026-11-22").WroteAfter4Weeks)
}

func TestStats_RecordsConditionsNotNumbers(t *testing.T) {
	svc, pool := newTestService(t)
	countStats(t, svc, 4, "Asia/Seoul")
	rows := auditRows(t, pool)
	require.Len(t, rows, 1)
	assert.Equal(t, "stats", rows[0].Action)
	assert.Equal(t, statsReason, rows[0].Reason)
	assert.Nil(t, rows[0].AccountID)
	assert.JSONEq(t, `{"weeks":4,"timeZone":"Asia/Seoul"}`, rows[0].Target)
}

func TestStats_RejectsBadInputWithoutAudit(t *testing.T) {
	svc, pool := newTestService(t)
	for name, tt := range map[string]struct {
		req  StatsRequest
		want error
	}{
		"사유 없음":     {StatsRequest{}, ErrReason},
		"음수 주":      {StatsRequest{Weeks: -1, Reason: statsReason}, ErrStatsWeeks},
		"53주":       {StatsRequest{Weeks: 53, Reason: statsReason}, ErrStatsWeeks},
		"모르는 시간대":   {StatsRequest{TimeZone: "Asia/Nowhere", Reason: statsReason}, ErrStatsTimeZone},
		"서버의 Local": {StatsRequest{TimeZone: "Local", Reason: statsReason}, ErrStatsTimeZone},
	} {
		t.Run(name, func(t *testing.T) {
			_, err := svc.Stats(context.Background(), testActor, tt.req)
			assert.ErrorIs(t, err, tt.want)
		})
	}
	assert.Empty(t, auditRows(t, pool))
}

func TestStats_TimeoutStopsWithoutAudit(t *testing.T) {
	svc, pool := newTestService(t)
	svc.statsTimeout = 100 * time.Millisecond
	ctx := context.Background()
	blocker, err := pool.Begin(ctx)
	require.NoError(t, err)
	defer func() { _ = blocker.Rollback(ctx) }()
	_, err = blocker.Exec(ctx, `LOCK TABLE accounts IN ACCESS EXCLUSIVE MODE`)
	require.NoError(t, err)

	_, err = svc.Stats(ctx, testActor, StatsRequest{Reason: statsReason})
	require.ErrorIs(t, err, ErrStatsTimeout)
	assert.Empty(t, auditRows(t, pool))
}
