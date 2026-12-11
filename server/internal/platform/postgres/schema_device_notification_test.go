package postgres_test

import (
	"context"
	"testing"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/june20516/myungli-diary/server/internal/platform/dbtest"
	"github.com/june20516/myungli-diary/server/internal/platform/postgres"
)

// migration 00031은 기존 계정의 프로필 알림 설정을 그 계정의 활성 기기마다 옮기고, 비활성 기기는 미정으로 둡니다(D157 ③, E5).
func TestSchema00031_CopiesProfileNotificationToActiveDevices(t *testing.T) {
	ctx := context.Background()
	pool := dbtest.New(t)
	if err := postgres.MigrateDownTo(ctx, pool, 30); err != nil {
		t.Fatal(err)
	}

	enabled := "0198a000-0000-7000-8000-00000000e001"
	disabled := "0198a000-0000-7000-8000-00000000e002"
	notAsked := "0198a000-0000-7000-8000-00000000e003"
	noProfile := "0198a000-0000-7000-8000-00000000e004"
	seedNotifyAccount(t, ctx, pool, enabled, "enabled", "07:30")
	seedNotifyAccount(t, ctx, pool, disabled, "disabled", "")
	seedNotifyAccount(t, ctx, pool, notAsked, "not_asked", "")
	seedAccount(t, ctx, pool, noProfile)

	devices := []struct {
		id, account string
		active      bool
	}{
		{"0198a000-0000-7000-8000-00000000d001", enabled, true},
		{"0198a000-0000-7000-8000-00000000d002", enabled, true},
		{"0198a000-0000-7000-8000-00000000d003", enabled, false},
		{"0198a000-0000-7000-8000-00000000d004", disabled, true},
		{"0198a000-0000-7000-8000-00000000d005", notAsked, true},
		{"0198a000-0000-7000-8000-00000000d006", noProfile, true},
	}
	for _, d := range devices {
		token := "token-" + d.id
		if _, err := pool.Exec(ctx, `INSERT INTO devices (id, account_id, fcm_token, token_hash, platform, active, last_seen_at)
			VALUES ($1, $2, $3, sha256($4::bytea), 'ios', $5, now())`,
			d.id, d.account, token, []byte(token), d.active); err != nil {
			t.Fatalf("기기 %s: %v", d.id, err)
		}
	}

	if err := postgres.Migrate(ctx, pool, "up"); err != nil {
		t.Fatal(err)
	}

	want := map[string]string{
		"0198a000-0000-7000-8000-00000000d001": "enabled 07:30:00",
		"0198a000-0000-7000-8000-00000000d002": "enabled 07:30:00",
		"0198a000-0000-7000-8000-00000000d003": "not_asked ",
		"0198a000-0000-7000-8000-00000000d004": "disabled ",
		"0198a000-0000-7000-8000-00000000d005": "not_asked ",
		"0198a000-0000-7000-8000-00000000d006": "not_asked ",
	}
	for id, wantSetting := range want {
		var got string
		if err := pool.QueryRow(ctx, `SELECT notify_status || ' ' || coalesce(notify_time::text, '') FROM devices WHERE id = $1`, id).
			Scan(&got); err != nil {
			t.Fatalf("기기 %s 조회: %v", id, err)
		}
		if got != wantSetting {
			t.Errorf("기기 %s 알림 = %q, want %q", id, got, wantSetting)
		}
	}
}

// migration 00031 뒤 기기는 설치 id만으로도 둘 수 있고(알림 권한 없이 등록), 토큰과 hash는 함께 있거나 함께 없으며,
// 설치 id와 토큰이 모두 없거나 알림 상태와 시각의 짝이 어긋나면 거절합니다.
func TestSchema00031_DeviceConstraints(t *testing.T) {
	ctx := context.Background()
	pool := dbtest.New(t)
	account := "0198a000-0000-7000-8000-00000000e011"
	seedAccount(t, ctx, pool, account)

	insert := `INSERT INTO devices (id, account_id, installation_id, fcm_token, token_hash, platform, active, last_seen_at, notify_status, notify_time)
		VALUES (gen_random_uuid(), $1, $2, $3, CASE WHEN $4 THEN sha256('t'::bytea) END, 'android', true, now(), $5, $6::time)`
	installation := "0198a000-0000-4000-8000-0000000000a1"
	if _, err := pool.Exec(ctx, insert, account, installation, nil, false, "not_asked", nil); err != nil {
		t.Fatalf("설치 id만 있는 기기: %v", err)
	}
	_, err := pool.Exec(ctx, insert, account, installation, nil, false, "not_asked", nil)
	wantSQLState(t, err, uniqueViolation)

	for _, tt := range []struct {
		name         string
		installation any
		token        any
		hash         bool
		status       string
		time         any
	}{
		{"설치 id와 토큰 모두 없음", nil, nil, false, "not_asked", nil},
		{"토큰만 있고 hash 없음", "0198a000-0000-4000-8000-0000000000a2", "t", false, "not_asked", nil},
		{"hash만 있고 토큰 없음", "0198a000-0000-4000-8000-0000000000a3", nil, true, "not_asked", nil},
		{"켬인데 시각 없음", "0198a000-0000-4000-8000-0000000000a4", nil, false, "enabled", nil},
		{"끔인데 시각 있음", "0198a000-0000-4000-8000-0000000000a5", nil, false, "disabled", "07:00"},
		{"분이 5의 배수가 아님", "0198a000-0000-4000-8000-0000000000a6", nil, false, "enabled", "07:03"},
		{"모르는 상태", "0198a000-0000-4000-8000-0000000000a7", nil, false, "maybe", nil},
	} {
		t.Run(tt.name, func(t *testing.T) {
			_, err := pool.Exec(ctx, insert, account, tt.installation, tt.token, tt.hash, tt.status, tt.time)
			wantSQLState(t, err, checkViolation)
		})
	}
}

// seedNotifyAccount는 활동 계정과 알림 설정이 있는 프로필을 넣습니다. 시각이 빈 문자열이면 NULL입니다.
func seedNotifyAccount(t *testing.T, ctx context.Context, pool *pgxpool.Pool, id, status, notifyTime string) {
	t.Helper()
	seedAccount(t, ctx, pool, id)
	var timeArg any
	if notifyTime != "" {
		timeArg = notifyTime
	}
	if _, err := pool.Exec(ctx, `INSERT INTO profiles (account_id, honorific, language, current_timezone, calendar, is_leap_month,
			birth_year, birth_month, birth_day, birth_time_status, gender, birth_timezone, birth_place_status,
			notify_status, notify_time, birth_hash)
		VALUES ($1, '벗', 'ko', 'Asia/Seoul', 'solar', false, 1990, 3, 14, 'unknown', 'female', 'Asia/Seoul',
			'not_asked', $2, $3::time, sha256($4::bytea))`, id, status, timeArg, []byte(id)); err != nil {
		t.Fatalf("프로필 %s: %v", id, err)
	}
}

// seedAccount는 활동 계정 하나를 넣습니다.
func seedAccount(t *testing.T, ctx context.Context, pool *pgxpool.Pool, id string) {
	t.Helper()
	if _, err := pool.Exec(ctx, `INSERT INTO accounts (id, status, last_active_at) VALUES ($1, 'active', now())`, id); err != nil {
		t.Fatalf("계정 %s: %v", id, err)
	}
}
