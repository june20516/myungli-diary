package postgres_test

import (
	"context"
	"errors"
	"strings"
	"testing"

	"github.com/june20516/myungli-diary/server/internal/platform/dbtest"
	"github.com/june20516/myungli-diary/server/internal/platform/postgres"
)

// wantMigrationSources는 적용돼야 할 migration 파일 목록입니다. migration을 더하면 여기에 한 줄만 더합니다.
// 개수에 의존하는 테스트는 이 목록의 길이를 씁니다. 목록을 안 고치면 TestMigrate_UpDownUp이 실패합니다.
var wantMigrationSources = []string{"00001_init.sql", "00002_accounts_auth.sql", "00003_apple_web_logins.sql", "00004_profiles_caches.sql", "00005_content.sql", "00006_diaries.sql", "00007_schedules.sql", "00008_idempotency_keys.sql", "00009_rate_limits.sql", "00010_preview_usage.sql", "00011_test_provider.sql", "00012_billing.sql", "00013_diary_days.sql", "00014_identities_multi.sql", "00015_account_delete.sql", "00016_purchases.sql", "00017_keep_updated_at_on_merge.sql", "00018_diary_day_kind.sql", "00019_merge_receipts.sql", "00020_devices.sql", "00021_refresh_tokens_replaced_by_idx.sql", "00022_test_grant_source.sql", "00023_notification_log.sql", "00024_app_role.sql", "00025_diary_guide_question.sql", "00026_diary_guide_removed.sql", "00027_consent_age_14.sql", "00028_billing_reward_minimize.sql", "00029_ops.sql", "00030_quiz_counts.sql", "00031_device_notification.sql", "00032_device_notification_log.sql", "00033_ops_stats.sql", "00034_content_reports.sql", "00035_report_solar_birth_date.sql"}

// dbtest.New는 이미 migration을 적용한 DB를 주므로, 먼저 down으로 되돌린 뒤 down → up → down → up을 확인합니다.
func TestMigrate_UpDownUp(t *testing.T) {
	ctx := context.Background()
	pool := dbtest.New(t)

	for _, direction := range []string{"down", "up", "down", "up"} {
		if err := postgres.Migrate(ctx, pool, direction); err != nil {
			t.Fatalf("Migrate(%s): %v", direction, err)
		}
	}

	statuses, err := postgres.Status(ctx, pool)
	if err != nil {
		t.Fatalf("Status: %v", err)
	}
	wantSources := wantMigrationSources
	if len(statuses) != len(wantSources) {
		t.Fatalf("status = %+v, want %v applied", statuses, wantSources)
	}
	for i, want := range wantSources {
		if statuses[i].Source != want || !statuses[i].Applied {
			t.Errorf("status = %+v, want %v applied", statuses, wantSources)
			break
		}
	}
}

func TestMigrate_UnknownDirection(t *testing.T) {
	pool := dbtest.New(t)
	for _, direction := range []string{"sideways", "status"} {
		if err := postgres.Migrate(context.Background(), pool, direction); err == nil {
			t.Errorf("%q는 Migrate가 받지 않는 방향인데 오류가 없습니다", direction)
		}
	}
}

func TestMigrate_DownWithNothingApplied_ReturnsErrNothingToRollBack(t *testing.T) {
	ctx := context.Background()
	pool := dbtest.New(t)

	// migration 파일을 하나씩 다 되돌려야 적용된 것이 없어집니다.
	for i := 1; i <= len(wantMigrationSources); i++ {
		if err := postgres.Migrate(ctx, pool, "down"); err != nil {
			t.Fatalf("%d번째 down: %v", i, err)
		}
	}
	if err := postgres.Migrate(ctx, pool, "down"); !errors.Is(err, postgres.ErrNothingToRollBack) {
		t.Errorf("마지막 다음 down 오류 = %v, want ErrNothingToRollBack", err)
	}
}

func TestInit_SetUpdatedAtExists(t *testing.T) {
	pool := dbtest.New(t)

	var found int
	err := pool.QueryRow(context.Background(), "SELECT 1 FROM pg_proc WHERE proname = 'set_updated_at'").Scan(&found)
	if err != nil {
		t.Fatalf("set_updated_at 조회: %v", err)
	}
}

func TestInit_SetUpdatedAtTouchesRow(t *testing.T) {
	ctx := context.Background()
	pool := dbtest.New(t)

	// 풀의 연결이 여러 개일 수 있으므로 한 연결에서 TEMP 테이블을 만들고 씁니다.
	conn, err := pool.Acquire(ctx)
	if err != nil {
		t.Fatalf("Acquire: %v", err)
	}
	defer conn.Release()

	_, err = conn.Exec(ctx, `
		CREATE TEMP TABLE sample (id int PRIMARY KEY, updated_at timestamptz NOT NULL DEFAULT '2000-01-01');
		CREATE TRIGGER sample_set_updated_at BEFORE UPDATE ON sample
			FOR EACH ROW EXECUTE FUNCTION set_updated_at();
		INSERT INTO sample (id) VALUES (1);
		UPDATE sample SET id = 1 WHERE id = 1;`)
	if err != nil {
		t.Fatalf("준비: %v", err)
	}
	var touched bool
	if err := conn.QueryRow(ctx, "SELECT updated_at > '2000-01-02' FROM sample").Scan(&touched); err != nil {
		t.Fatalf("조회: %v", err)
	}
	if !touched {
		t.Error("UPDATE 뒤 updated_at이 갱신되지 않았습니다")
	}
}

func TestMigrateDownTo_StopsAtVersion(t *testing.T) {
	ctx := context.Background()
	pool := dbtest.New(t)

	if err := postgres.MigrateDownTo(ctx, pool, 12); err != nil {
		t.Fatal(err)
	}

	statuses, err := postgres.Status(ctx, pool)
	if err != nil {
		t.Fatal(err)
	}
	var latestApplied string
	for _, s := range statuses {
		if s.Applied {
			latestApplied = s.Source
		}
	}
	if !strings.HasPrefix(latestApplied, "00012_") {
		t.Errorf("최신 적용 migration = %s, want 00012_*", latestApplied)
	}
}
