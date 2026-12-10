package postgres_test

import (
	"context"
	"testing"

	"github.com/june20516/myungli-diary/server/internal/platform/dbtest"
	"github.com/june20516/myungli-diary/server/internal/platform/postgres"
)

// migration 00032는 프로필 알림 설정을 활성 기기에 다시 옮기고(AQ4-S3), 발송 기록을 계정의 활성 기기마다 한 행으로 바꿉니다.
// Down은 기기별 기록을 (계정, 날짜)마다 한 행으로 되돌립니다.
func TestSchema00032_RecopiesNotificationAndSplitsLogPerDevice(t *testing.T) {
	ctx := context.Background()
	pool := dbtest.New(t)
	if err := postgres.MigrateDownTo(ctx, pool, 31); err != nil {
		t.Fatal(err)
	}

	withDevices := "0198a000-0000-7000-8000-00000000f001"
	withoutDevice := "0198a000-0000-7000-8000-00000000f002"
	seedNotifyAccount(t, ctx, pool, withDevices, "enabled", "07:30")
	seedNotifyAccount(t, ctx, pool, withoutDevice, "enabled", "08:00")
	phone := "0198a000-0000-7000-8000-00000000c001"
	tablet := "0198a000-0000-7000-8000-00000000c002"
	retired := "0198a000-0000-7000-8000-00000000c003"
	for _, d := range []struct {
		id     string
		active bool
	}{{phone, true}, {tablet, true}, {retired, false}} {
		token := "token-" + d.id
		// 00031 뒤 옛 server가 프로필을 바꿔, 기기 칸은 옛 값(끔)으로 남아 있는 상황입니다.
		if _, err := pool.Exec(ctx, `INSERT INTO devices (id, account_id, fcm_token, token_hash, platform, active, last_seen_at, notify_status)
			VALUES ($1, $2, $3, sha256($4::bytea), 'ios', $5, now(), 'disabled')`, d.id, withDevices, token, []byte(token), d.active); err != nil {
			t.Fatalf("기기 %s: %v", d.id, err)
		}
	}
	for _, account := range []string{withDevices, withoutDevice} {
		if _, err := pool.Exec(ctx, `INSERT INTO notification_log (account_id, local_date, result, claimed_at, sent_at)
			VALUES ($1, '2026-12-10', 'sent', now(), now())`, account); err != nil {
			t.Fatalf("발송 기록 %s: %v", account, err)
		}
	}

	if err := postgres.Migrate(ctx, pool, "up"); err != nil {
		t.Fatal(err)
	}

	wantNotify := map[string]string{phone: "enabled 07:30:00", tablet: "enabled 07:30:00", retired: "disabled "}
	for id, want := range wantNotify {
		var got string
		if err := pool.QueryRow(ctx, `SELECT notify_status || ' ' || coalesce(notify_time::text, '') FROM devices WHERE id = $1`, id).Scan(&got); err != nil {
			t.Fatal(err)
		}
		if got != want {
			t.Errorf("기기 %s 알림 = %q, want %q", id, got, want)
		}
	}
	var logDevices []string
	rows, err := pool.Query(ctx, `SELECT device_id::text FROM notification_log WHERE result = 'sent' ORDER BY device_id`)
	if err != nil {
		t.Fatal(err)
	}
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err != nil {
			t.Fatal(err)
		}
		logDevices = append(logDevices, id)
	}
	if err := rows.Err(); err != nil {
		t.Fatal(err)
	}
	if len(logDevices) != 2 || logDevices[0] != phone || logDevices[1] != tablet {
		t.Errorf("기기별 기록 = %v, want 활성 기기 [%s %s]만", logDevices, phone, tablet)
	}
	_, err = pool.Exec(ctx, `INSERT INTO notification_log (device_id, account_id, local_date, result, claimed_at)
		VALUES ($1, $2, '2026-12-10', 'pending', now())`, phone, withDevices)
	wantSQLState(t, err, "23505")

	if err := postgres.MigrateDownTo(ctx, pool, 31); err != nil {
		t.Fatal(err)
	}
	var count int
	if err := pool.QueryRow(ctx, `SELECT count(*) FROM notification_log WHERE account_id = $1 AND local_date = '2026-12-10' AND result = 'sent'`, withDevices).Scan(&count); err != nil {
		t.Fatal(err)
	}
	if count != 1 {
		t.Errorf("Down 뒤 (계정, 날짜) 기록 = %d행, want 1", count)
	}
}
