package ops

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"

	"github.com/june20516/myungli-diary/server/internal/ops/opsdb"
)

const (
	// MaxStatsWeeks는 가입 주별 표의 최대 주 수입니다.
	MaxStatsWeeks = 52

	statsDefaultTimeZone = "UTC"
	// statsDailyDays는 날짜별 흐름의 날 수, statsRecentDays는 "최근 7일"의 날 수입니다. 둘 다 어제까지입니다.
	statsDailyDays  = 14
	statsRecentDays = 7

	// 가입한 주의 마지막 날(일요일) 가입자까지 13일째와 34일째가 지나야 그 주의 다시 오기 비율을 냅니다.
	statsWeekLastDay      = 6
	statsAfter1WeekLast  = 13
	statsAfter4WeeksLast = 34

	// defaultStatsTimeout은 집계 쿼리 하나의 시간 상한입니다.
	defaultStatsTimeout = 10 * time.Second
	// pgQueryCanceled는 PostgreSQL의 query_canceled SQLSTATE입니다(statement_timeout 포함).
	pgQueryCanceled = "57014"
)

// 운영 지표의 오류입니다.
var (
	// ErrStatsWeeks는 주 수가 0~52가 아닐 때입니다.
	ErrStatsWeeks = fmt.Errorf("weeks는 0~%d여야 합니다", MaxStatsWeeks)
	// ErrStatsTimeZone은 시간대가 IANA 이름이 아닐 때입니다.
	ErrStatsTimeZone = errors.New("timeZone은 Asia/Seoul 같은 IANA 시간대 이름이어야 합니다")
	// ErrStatsTimeout은 세는 쿼리가 시간 상한을 넘겨 멈췄을 때입니다.
	ErrStatsTimeout = errors.New("집계가 시간 상한을 넘겨 멈췄습니다")
)

// StatsRequest는 운영 지표 조회 조건입니다.
type StatsRequest struct {
	// Weeks는 가입 주별 표에 담을 주 수입니다(이번 주 포함). 0이면 표를 내지 않습니다.
	Weeks int
	// TimeZone은 날짜와 주를 나누는 IANA 시간대입니다. 비면 UTC입니다.
	TimeZone string
	Reason   string
}

// Stats는 이용 지표의 합계입니다. 계정 id, 개인 정보, 본문은 담지 않습니다. 날짜는 TimeZone의 YYYY-MM-DD입니다.
type Stats struct {
	AsOf     time.Time   `json:"asOf"`
	TimeZone string      `json:"timeZone"`
	Totals   StatsTotals `json:"totals"`
	// Daily는 어제까지 14일이고 이른 날부터입니다. Today는 아직 끝나지 않은 오늘입니다.
	Daily []StatsDay `json:"daily"`
	Today StatsDay   `json:"today"`
	// Recent는 어제까지 7일의 합, Previous는 그 앞 7일의 합입니다.
	Recent        StatsFlow          `json:"recent7Days"`
	Previous      StatsFlow          `json:"previous7Days"`
	Activity      StatsActivity      `json:"activity"`
	WritingDays   StatsWritingDays   `json:"writingDays"`
	Notifications StatsNotifications `json:"notifications"`
	// Cohorts는 가입 주별 표이고 이른 주부터입니다. Weeks가 0이면 없습니다.
	Cohorts []StatsCohort `json:"cohorts,omitempty"`
}

// StatsTotals는 지금까지의 총합입니다.
type StatsTotals struct {
	// CompletedAccounts는 가입(동의와 사주 정보 입력)을 마친 활성 계정, IncompleteAccounts는 로그인만 한 활성 계정입니다.
	CompletedAccounts  int64 `json:"completedAccounts"`
	IncompleteAccounts int64 `json:"incompleteAccounts"`
	// DeletedAccounts는 탈퇴하거나 다른 계정에 합쳐져 껍데기만 남은 계정입니다.
	DeletedAccounts int64 `json:"deletedAccounts"`
	// LiveDiaries는 지우지 않은 일기, Writers는 지운 일기까지 쳐서 한 편이라도 쓴 계정입니다.
	LiveDiaries int64 `json:"liveDiaries"`
	Writers     int64 `json:"writers"`
}

// StatsFlow는 한 기간의 가입, 탈퇴, 새 일기 수입니다. 가입은 계정의 지금 상태로 나눕니다.
type StatsFlow struct {
	CompletedSignups  int64 `json:"completedSignups"`
	IncompleteSignups int64 `json:"incompleteSignups"`
	DeletedSignups    int64 `json:"deletedSignups"`
	Withdrawals       int64 `json:"withdrawals"`
	// Diaries는 나중에 지운 일기도 셉니다.
	Diaries int64 `json:"diaries"`
}

// Signups는 지금 상태와 상관없이 가입한 수입니다.
func (f StatsFlow) Signups() int64 {
	return f.CompletedSignups + f.IncompleteSignups + f.DeletedSignups
}

func (f StatsFlow) plus(other StatsFlow) StatsFlow {
	return StatsFlow{
		CompletedSignups:  f.CompletedSignups + other.CompletedSignups,
		IncompleteSignups: f.IncompleteSignups + other.IncompleteSignups,
		DeletedSignups:    f.DeletedSignups + other.DeletedSignups,
		Withdrawals:       f.Withdrawals + other.Withdrawals,
		Diaries:           f.Diaries + other.Diaries,
	}
}

// StatsDay는 하루의 흐름입니다.
type StatsDay struct {
	Date string `json:"date"`
	StatsFlow
}

// StatsActivity는 기준 시각부터 거꾸로 센 활동 계정 수입니다. 가입을 마친 계정만 셉니다.
type StatsActivity struct {
	Last1Day   int64 `json:"last1Day"`
	Last7Days  int64 `json:"last7Days"`
	Last30Days int64 `json:"last30Days"`
}

// StatsWritingDays는 어제까지 7일 동안 일기를 쓴 날 수별 계정 수입니다.
type StatsWritingDays struct {
	OneDay         int64 `json:"oneDay"`
	TwoToThreeDays int64 `json:"twoToThreeDays"`
	FourOrMoreDays int64 `json:"fourOrMoreDays"`
}

// StatsNotifications는 아침 알림입니다. Sent와 Failed는 어제까지 7일의 기기별 발송 결과입니다.
type StatsNotifications struct {
	EnabledAccounts int64 `json:"enabledAccounts"`
	Sent            int64 `json:"sent"`
	Failed          int64 `json:"failed"`
}

// StatsCohort는 한 주에 가입한 계정의 첫 일기와 다시 오기입니다. 비율의 분모는 CompletedAccounts입니다.
type StatsCohort struct {
	// Week는 그 주 월요일입니다.
	Week               string `json:"week"`
	CompletedAccounts  int64  `json:"completedAccounts"`
	IncompleteAccounts int64  `json:"incompleteAccounts"`
	DeletedAccounts    int64  `json:"deletedAccounts"`
	Wrote              int64  `json:"wrote"`
	WroteOnSignupDay   int64  `json:"wroteOnSignupDay"`
	// WroteAfter1Week와 WroteAfter4Weeks는 그 기간이 아직 끝나지 않았으면 null입니다.
	WroteAfter1Week  *int64 `json:"wroteAfter1Week"`
	WroteAfter4Weeks *int64 `json:"wroteAfter4Weeks"`
}

// Stats는 이용 지표를 셉니다. 조회와 감사 행 쓰기가 한 트랜잭션이고, 감사 행에는 조회 조건만 남깁니다.
func (s *Service) Stats(ctx context.Context, actor Actor, req StatsRequest) (Stats, error) {
	if err := validateActor(actor); err != nil {
		return Stats{}, err
	}
	reason, err := ValidateReason(req.Reason)
	if err != nil {
		return Stats{}, err
	}
	if req.Weeks < 0 || req.Weeks > MaxStatsWeeks {
		return Stats{}, ErrStatsWeeks
	}
	location, err := statsLocation(req.TimeZone)
	if err != nil {
		return Stats{}, err
	}

	auditID := uuid.New()
	var stats Stats
	err = s.inTx(ctx, func(tx pgx.Tx) error {
		// 여러 쿼리가 같은 시점의 데이터를 보게 하고, 오래 걸리는 집계가 서비스 DB를 붙잡지 않게 합니다.
		for _, setting := range []string{
			`SET TRANSACTION ISOLATION LEVEL REPEATABLE READ`,
			fmt.Sprintf(`SET LOCAL statement_timeout = %d`, s.statsTimeout.Milliseconds()),
		} {
			if _, err := tx.Exec(ctx, setting); err != nil {
				return fmt.Errorf("집계 트랜잭션 설정: %w", err)
			}
		}
		now, err := s.now(ctx, tx)
		if err != nil {
			return err
		}
		counter := statsCounter{queries: opsdb.New(tx), now: now, today: startOfDay(now.In(location))}
		if stats, err = counter.count(ctx, req.Weeks); err != nil {
			return err
		}
		return recordTx(ctx, tx, auditID, Entry{
			Actor: actor, Action: ActionStats, Reason: reason,
			Target: statsTarget{Weeks: req.Weeks, TimeZone: location.String()},
		})
	})
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == pgQueryCanceled {
		return Stats{}, ErrStatsTimeout
	}
	if err != nil {
		return Stats{}, err
	}
	return stats, nil
}

// statsTarget은 지표 조회 감사 행의 target입니다.
type statsTarget struct {
	Weeks    int    `json:"weeks"`
	TimeZone string `json:"timeZone"`
}

// statsLocation은 시간대 이름을 읽습니다. "Local"은 서버의 시간대라 뜻이 없어 거절합니다.
func statsLocation(name string) (*time.Location, error) {
	if name == "" {
		name = statsDefaultTimeZone
	}
	location, err := time.LoadLocation(name)
	if err != nil || location == time.Local {
		return nil, ErrStatsTimeZone
	}
	return location, nil
}

// startOfDay는 t의 시간대에서 그날 0시입니다.
func startOfDay(t time.Time) time.Time {
	return time.Date(t.Year(), t.Month(), t.Day(), 0, 0, 0, 0, t.Location())
}

// startOfWeek는 그 주 월요일 0시입니다.
func startOfWeek(day time.Time) time.Time {
	daysSinceMonday := (int(day.Weekday()) + 6) % 7
	return day.AddDate(0, 0, -daysSinceMonday)
}

// statsCounter는 한 트랜잭션 안에서 지표를 셉니다. today는 고른 시간대의 오늘 0시입니다.
type statsCounter struct {
	queries *opsdb.Queries
	now     time.Time
	today   time.Time
}

func (c statsCounter) count(ctx context.Context, weeks int) (Stats, error) {
	stats := Stats{AsOf: c.now, TimeZone: c.timeZone()}
	accounts, err := c.queries.CountOpsStatsAccounts(ctx, opsdb.CountOpsStatsAccountsParams{
		Active1dSince:  c.now.AddDate(0, 0, -1),
		Active7dSince:  c.now.AddDate(0, 0, -7),
		Active30dSince: c.now.AddDate(0, 0, -30),
	})
	if err != nil {
		return Stats{}, fmt.Errorf("계정 집계: %w", err)
	}
	diaries, err := c.queries.CountOpsStatsDiaries(ctx)
	if err != nil {
		return Stats{}, fmt.Errorf("일기 집계: %w", err)
	}
	stats.Totals = StatsTotals{
		CompletedAccounts: accounts.Completed, IncompleteAccounts: accounts.Incomplete, DeletedAccounts: accounts.Deleted,
		LiveDiaries: diaries.Live, Writers: diaries.Writers,
	}
	stats.Activity = StatsActivity{Last1Day: accounts.Active1d, Last7Days: accounts.Active7d, Last30Days: accounts.Active30d}

	if err := c.countFlow(ctx, &stats); err != nil {
		return Stats{}, err
	}

	recentFrom := c.today.AddDate(0, 0, -statsRecentDays)
	writing, err := c.queries.CountOpsStatsWritingDays(ctx, opsdb.CountOpsStatsWritingDaysParams{
		TimeZone: c.timeZone(), FromAt: recentFrom, UntilAt: c.today,
	})
	if err != nil {
		return Stats{}, fmt.Errorf("습관 집계: %w", err)
	}
	stats.WritingDays = StatsWritingDays{
		OneDay: writing.OneDay, TwoToThreeDays: writing.TwoToThreeDays, FourOrMoreDays: writing.FourOrMoreDays,
	}

	sends, err := c.queries.CountOpsStatsNotifications(ctx, opsdb.CountOpsStatsNotificationsParams{FromAt: recentFrom, UntilAt: c.today})
	if err != nil {
		return Stats{}, fmt.Errorf("알림 집계: %w", err)
	}
	stats.Notifications = StatsNotifications{EnabledAccounts: accounts.NotifyEnabled, Sent: sends.Sent, Failed: sends.Failed}

	if weeks > 0 {
		if stats.Cohorts, err = c.countCohorts(ctx, weeks); err != nil {
			return Stats{}, err
		}
	}
	return stats, nil
}

func (c statsCounter) timeZone() string { return c.today.Location().String() }

// tomorrow는 오늘까지 담는 기간의 끝(포함하지 않음)입니다.
func (c statsCounter) tomorrow() time.Time { return c.today.AddDate(0, 0, 1) }

// countFlow는 날짜별 흐름과 최근 7일, 그 앞 7일의 합을 채웁니다. 아무 일도 없던 날은 0으로 둡니다.
func (c statsCounter) countFlow(ctx context.Context, stats *Stats) error {
	from := c.today.AddDate(0, 0, -statsDailyDays)
	rows, err := c.queries.CountOpsStatsDaily(ctx, opsdb.CountOpsStatsDailyParams{TimeZone: c.timeZone(), FromAt: from, UntilAt: c.tomorrow()})
	if err != nil {
		return fmt.Errorf("날짜별 집계: %w", err)
	}
	flows := make(map[string]StatsFlow, len(rows))
	for _, row := range rows {
		flows[row.Day.Time.Format(time.DateOnly)] = StatsFlow{
			CompletedSignups: row.SignupCompleted, IncompleteSignups: row.SignupIncomplete, DeletedSignups: row.SignupDeleted,
			Withdrawals: row.Withdrawals, Diaries: row.Diaries,
		}
	}
	dayAt := func(offset int) StatsDay {
		date := from.AddDate(0, 0, offset).Format(time.DateOnly)
		return StatsDay{Date: date, StatsFlow: flows[date]}
	}
	for offset := range statsDailyDays {
		day := dayAt(offset)
		stats.Daily = append(stats.Daily, day)
		if offset < statsDailyDays-statsRecentDays {
			stats.Previous = stats.Previous.plus(day.StatsFlow)
		} else {
			stats.Recent = stats.Recent.plus(day.StatsFlow)
		}
	}
	stats.Today = dayAt(statsDailyDays)
	return nil
}

// countCohorts는 이번 주를 포함한 최근 weeks주의 가입 주별 표를 만듭니다. 가입이 없던 주도 0으로 둡니다.
func (c statsCounter) countCohorts(ctx context.Context, weeks int) ([]StatsCohort, error) {
	firstWeek := startOfWeek(c.today).AddDate(0, 0, -7*(weeks-1))
	rows, err := c.queries.CountOpsStatsCohorts(ctx, opsdb.CountOpsStatsCohortsParams{TimeZone: c.timeZone(), FromAt: firstWeek, UntilAt: c.tomorrow()})
	if err != nil {
		return nil, fmt.Errorf("가입 주별 집계: %w", err)
	}
	byWeek := make(map[string]opsdb.CountOpsStatsCohortsRow, len(rows))
	for _, row := range rows {
		byWeek[row.Week.Time.Format(time.DateOnly)] = row
	}
	cohorts := make([]StatsCohort, 0, weeks)
	for i := range weeks {
		week := firstWeek.AddDate(0, 0, 7*i)
		row := byWeek[week.Format(time.DateOnly)]
		cohort := StatsCohort{
			Week:              week.Format(time.DateOnly),
			CompletedAccounts: row.Completed, IncompleteAccounts: row.Incomplete, DeletedAccounts: row.Deleted,
			Wrote: row.Wrote, WroteOnSignupDay: row.WroteOnSignupDay,
		}
		if c.hasPassed(week, statsAfter1WeekLast) {
			cohort.WroteAfter1Week = &row.WroteAfter1Week
		}
		if c.hasPassed(week, statsAfter4WeeksLast) {
			cohort.WroteAfter4Weeks = &row.WroteAfter4Weeks
		}
		cohorts = append(cohorts, cohort)
	}
	return cohorts, nil
}

// hasPassed는 그 주의 모든 가입자에게 가입 뒤 lastDay일째까지 지나갔는지 알려 줍니다.
func (c statsCounter) hasPassed(week time.Time, lastDay int) bool {
	return c.today.After(week.AddDate(0, 0, statsWeekLastDay+lastDay))
}
