package device_test

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"sync"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/account"
	"github.com/june20516/myungli-diary/server/internal/device"
	"github.com/june20516/myungli-diary/server/internal/platform/clock/clocktest"
	"github.com/june20516/myungli-diary/server/internal/platform/dbtest"
	"github.com/june20516/myungli-diary/server/internal/profile"
)

var now = time.Date(2026, 10, 28, 12, 0, 0, 0, time.UTC)

func newAccount(t *testing.T, pool *pgxpool.Pool) uuid.UUID {
	t.Helper()
	var id uuid.UUID
	require.NoError(t, pool.QueryRow(context.Background(),
		"INSERT INTO accounts (id, status, last_active_at) VALUES (gen_random_uuid(), 'active', now()) RETURNING id").Scan(&id))
	return id
}

// legacy는 1.17.0 전 앱의 등록(설치 id 없이 토큰만, 세션 모름)입니다.
func legacy(accountID uuid.UUID, token string, platform device.Platform) device.Registration {
	return device.Registration{AccountID: accountID, Token: token, Platform: platform}
}

func newStore(t *testing.T) (*device.Store, *pgxpool.Pool, *clocktest.Fake) {
	t.Helper()
	pool := dbtest.New(t)
	clk := clocktest.New(now)
	return device.NewStore(pool, clk), pool, clk
}

// deviceRow는 검증에 쓰는 devices 행 한 줄입니다.
type deviceRow struct {
	accountID  uuid.UUID
	platform   string
	active     bool
	lastSeenAt time.Time
}

func readDevice(t *testing.T, pool *pgxpool.Pool, id uuid.UUID) deviceRow {
	t.Helper()
	var row deviceRow
	require.NoError(t, pool.QueryRow(context.Background(),
		"SELECT account_id, platform, active, last_seen_at FROM devices WHERE id = $1", id).
		Scan(&row.accountID, &row.platform, &row.active, &row.lastSeenAt))
	return row
}

func countActive(t *testing.T, pool *pgxpool.Pool, accountID uuid.UUID) int {
	t.Helper()
	var n int
	require.NoError(t, pool.QueryRow(context.Background(),
		"SELECT count(*) FROM devices WHERE account_id = $1 AND active", accountID).Scan(&n))
	return n
}

func TestStore_RegisterNewTokenIsCreated(t *testing.T) {
	store, pool, _ := newStore(t)
	account := newAccount(t, pool)

	d, created, err := store.Register(context.Background(), legacy(account, "token-1", device.PlatformAndroid))

	require.NoError(t, err)
	assert.True(t, created)
	assert.Equal(t, device.PlatformAndroid, d.Platform)
	row := readDevice(t, pool, d.ID)
	assert.Equal(t, account, row.accountID)
	assert.True(t, row.active)
	assert.True(t, row.lastSeenAt.Equal(now))
}

func TestStore_RegisterSameTokenKeepsID(t *testing.T) {
	store, pool, clk := newStore(t)
	account := newAccount(t, pool)
	first, _, err := store.Register(context.Background(), legacy(account, "token-1", device.PlatformAndroid))
	require.NoError(t, err)

	clk.Advance(time.Hour)
	second, created, err := store.Register(context.Background(), legacy(account, "token-1", device.PlatformAndroid))

	require.NoError(t, err)
	assert.False(t, created)
	assert.Equal(t, first.ID, second.ID)
	assert.True(t, readDevice(t, pool, second.ID).lastSeenAt.Equal(now.Add(time.Hour)))
}

func TestStore_RegisterMovesTokenToRequester(t *testing.T) {
	store, pool, _ := newStore(t)
	a, b := newAccount(t, pool), newAccount(t, pool)
	first, _, err := store.Register(context.Background(), legacy(a, "token-1", device.PlatformIOS))
	require.NoError(t, err)

	moved, created, err := store.Register(context.Background(), legacy(b, "token-1", device.PlatformIOS))

	require.NoError(t, err)
	assert.False(t, created)
	assert.Equal(t, first.ID, moved.ID)
	assert.Equal(t, b, readDevice(t, pool, moved.ID).accountID)
	assert.Equal(t, 0, countActive(t, pool, a))
	assert.ErrorIs(t, store.Deactivate(context.Background(), a, moved.ID), device.ErrNotFound)
}

func TestStore_RegisterReactivatesAndUpdatesPlatform(t *testing.T) {
	store, pool, _ := newStore(t)
	account := newAccount(t, pool)
	first, _, err := store.Register(context.Background(), legacy(account, "token-1", device.PlatformAndroid))
	require.NoError(t, err)
	require.NoError(t, store.Deactivate(context.Background(), account, first.ID))

	again, created, err := store.Register(context.Background(), legacy(account, "token-1", device.PlatformIOS))

	require.NoError(t, err)
	assert.False(t, created)
	assert.Equal(t, first.ID, again.ID)
	assert.Equal(t, device.PlatformIOS, again.Platform)
	row := readDevice(t, pool, again.ID)
	assert.True(t, row.active)
	assert.Equal(t, "ios", row.platform)
}

func TestStore_RegisterCapsActiveDevices(t *testing.T) {
	store, pool, clk := newStore(t)
	account := newAccount(t, pool)

	var oldest device.Device
	for i := range device.MaxActivePerAccount + 1 {
		d, _, err := store.Register(context.Background(), legacy(account, fmt.Sprintf("token-%d", i), device.PlatformAndroid))
		require.NoError(t, err)
		if i == 0 {
			oldest = d
		}
		clk.Advance(time.Second)
	}

	assert.Equal(t, device.MaxActivePerAccount, countActive(t, pool, account))
	assert.False(t, readDevice(t, pool, oldest.ID).active)
}

func TestStore_RegisterConcurrentStaysWithinCap(t *testing.T) {
	store, pool, _ := newStore(t)
	account := newAccount(t, pool)

	var wg sync.WaitGroup
	errs := make(chan error, device.MaxActivePerAccount+1)
	for i := range device.MaxActivePerAccount + 1 {
		wg.Add(1)
		go func() {
			defer wg.Done()
			_, _, err := store.Register(context.Background(), legacy(account, fmt.Sprintf("token-%d", i), device.PlatformAndroid))
			errs <- err
		}()
	}
	wg.Wait()
	close(errs)

	for err := range errs {
		require.NoError(t, err)
	}
	assert.Equal(t, device.MaxActivePerAccount, countActive(t, pool, account))
}

func TestStore_DeactivateIsIdempotentForOwnDevice(t *testing.T) {
	store, pool, _ := newStore(t)
	account := newAccount(t, pool)
	d, _, err := store.Register(context.Background(), legacy(account, "token-1", device.PlatformAndroid))
	require.NoError(t, err)

	require.NoError(t, store.Deactivate(context.Background(), account, d.ID))
	require.NoError(t, store.Deactivate(context.Background(), account, d.ID))

	assert.False(t, readDevice(t, pool, d.ID).active)
}

func TestStore_DeactivateUnknownIsNotFound(t *testing.T) {
	store, pool, _ := newStore(t)

	err := store.Deactivate(context.Background(), newAccount(t, pool), uuid.New())

	assert.ErrorIs(t, err, device.ErrNotFound)
}

// 계정 삭제와 겹친 등록이 지운 계정에 기기 행을 남기지 않도록 DB trigger가 막습니다(migration 00015와 같은 규칙).
func TestStore_RegisterOnDeletedAccountIsRejected(t *testing.T) {
	store, pool, _ := newStore(t)
	deleted := newAccount(t, pool)
	_, err := pool.Exec(context.Background(), "UPDATE accounts SET status = 'deleted', deleted_at = now() WHERE id = $1", deleted)
	require.NoError(t, err)

	_, _, err = store.Register(context.Background(), legacy(deleted, "token-1", device.PlatformAndroid))

	assert.True(t, account.IsAccountDeletedError(err), "err = %v", err)
}

// 다른 계정(B)이 A의 가장 오래된 토큰을 옮기는 중에 A의 상한 적용이 겹쳐도, 옮겨 간 기기는 B 쪽에서 활성으로 남습니다.
// A의 상한 적용은 B의 커밋을 기다렸다가 바뀐 행을 다시 보는데, 그때 주인이 B면 건드리지 않아야 합니다.
func TestStore_RegisterOverflowSkipsTokenMovedConcurrently(t *testing.T) {
	store, pool, clk := newStore(t)
	ctx := context.Background()
	a, b := newAccount(t, pool), newAccount(t, pool)
	var oldest device.Device
	for i := range device.MaxActivePerAccount {
		d, _, err := store.Register(ctx, legacy(a, fmt.Sprintf("token-%d", i), device.PlatformAndroid))
		require.NoError(t, err)
		if i == 0 {
			oldest = d
		}
		clk.Advance(time.Second)
	}

	// B가 가장 오래된 토큰을 옮긴 채 커밋하지 않고 행 잠금을 쥡니다.
	moving, err := pool.Begin(ctx)
	require.NoError(t, err)
	defer func() { _ = moving.Rollback(ctx) }()
	_, err = moving.Exec(ctx, "UPDATE devices SET account_id = $1, active = true, last_seen_at = $2 WHERE id = $3", b, clk.Now(), oldest.ID)
	require.NoError(t, err)

	done := make(chan error, 1)
	go func() {
		_, _, err := store.Register(ctx, legacy(a, "token-new", device.PlatformAndroid))
		done <- err
	}()
	require.Eventually(t, func() bool {
		var waiting int
		require.NoError(t, pool.QueryRow(ctx, "SELECT count(*) FROM pg_locks WHERE NOT granted").Scan(&waiting))
		return waiting > 0
	}, 5*time.Second, 10*time.Millisecond, "A의 상한 적용이 B의 행 잠금을 기다려야 합니다")
	require.NoError(t, moving.Commit(ctx))
	require.NoError(t, <-done)

	row := readDevice(t, pool, oldest.ID)
	assert.Equal(t, b, row.accountID)
	assert.True(t, row.active, "B로 옮긴 기기는 활성입니다")
	assert.Equal(t, device.MaxActivePerAccount, countActive(t, pool, a))
}

// 계약은 토큰을 4096자까지 받으므로 btree 항목 상한을 넘는 긴 토큰도 등록됩니다.
func TestStore_RegisterAcceptsMaxLengthToken(t *testing.T) {
	store, pool, _ := newStore(t)
	account := newAccount(t, pool)
	raw := make([]byte, 2048)
	_, err := rand.Read(raw)
	require.NoError(t, err)
	token := hex.EncodeToString(raw)

	first, created, err := store.Register(context.Background(), legacy(account, token, device.PlatformIOS))
	require.NoError(t, err)
	assert.True(t, created)
	again, created, err := store.Register(context.Background(), legacy(account, token, device.PlatformIOS))
	require.NoError(t, err)
	assert.False(t, created)
	assert.Equal(t, first.ID, again.ID)
}

var (
	installA = uuid.MustParse("0198a000-0000-4000-8000-0000000000a1")
	installB = uuid.MustParse("0198a000-0000-4000-8000-0000000000b1")
	sessionA = uuid.MustParse("0198a000-0000-7000-8000-0000000005a1")
	sessionB = uuid.MustParse("0198a000-0000-7000-8000-0000000005b1")
)

var (
	notAsked = profile.Notification{Status: profile.NotifyNotAsked}
	disabled = profile.Notification{Status: profile.NotifyDisabled}
)

func enabledAt(hour, minute int) profile.Notification {
	return profile.Notification{Status: profile.NotifyEnabled, Time: &profile.LocalTime{Hour: hour, Minute: minute}}
}

// installed는 1.17.0 앱의 등록입니다. token이 비면 알림 권한 없이 토큰 없이 등록합니다.
func installed(accountID, sessionID, installationID uuid.UUID, token string) device.Registration {
	return device.Registration{
		AccountID: accountID, SessionID: sessionID, InstallationID: installationID, Token: token, Platform: device.PlatformIOS,
	}
}

func readToken(t *testing.T, pool *pgxpool.Pool, id uuid.UUID) (token *string, session uuid.NullUUID) {
	t.Helper()
	require.NoError(t, pool.QueryRow(context.Background(),
		"SELECT fcm_token, session_family_id FROM devices WHERE id = $1", id).Scan(&token, &session))
	return token, session
}

// 알림 권한이 없어도 설치 id로 기기를 먼저 등록하고, 새 기기의 알림은 미정입니다(D157 ②③).
func TestStore_RegisterInstallationWithoutToken(t *testing.T) {
	store, pool, _ := newStore(t)
	account := newAccount(t, pool)

	d, created, err := store.Register(context.Background(), installed(account, sessionA, installA, ""))

	require.NoError(t, err)
	assert.True(t, created)
	assert.Equal(t, installA, d.InstallationID)
	assert.Equal(t, notAsked, d.Notification)
	token, session := readToken(t, pool, d.ID)
	assert.Nil(t, token)
	assert.Equal(t, uuid.NullUUID{UUID: sessionA, Valid: true}, session)
}

// 같은 설치본은 토큰이 생기거나 바뀌어도 같은 기기이고 알림 설정을 유지합니다. FCM 토큰은 기기의 속성입니다(D157 ③).
func TestStore_RegisterSameInstallationKeepsDeviceAndNotification(t *testing.T) {
	store, pool, _ := newStore(t)
	ctx := context.Background()
	account := newAccount(t, pool)
	first, _, err := store.Register(ctx, installed(account, sessionA, installA, ""))
	require.NoError(t, err)
	_, err = store.UpdateNotification(ctx, account, first.ID, enabledAt(7, 30))
	require.NoError(t, err)

	withToken, created, err := store.Register(ctx, installed(account, sessionA, installA, "token-1"))
	require.NoError(t, err)
	assert.False(t, created)
	rotated, _, err := store.Register(ctx, installed(account, sessionA, installA, "token-2"))
	require.NoError(t, err)

	assert.Equal(t, first.ID, withToken.ID)
	assert.Equal(t, first.ID, rotated.ID)
	assert.Equal(t, enabledAt(7, 30), rotated.Notification)
	token, _ := readToken(t, pool, first.ID)
	require.NotNil(t, token)
	assert.Equal(t, "token-2", *token)
	// 토큰을 생략한 등록은 토큰을 지우지 않습니다.
	_, _, err = store.Register(ctx, installed(account, sessionA, installA, ""))
	require.NoError(t, err)
	token, _ = readToken(t, pool, first.ID)
	require.NotNil(t, token)
	assert.Equal(t, "token-2", *token)
}

// 1.17.0으로 올린 앱이 처음 설치 id를 보내면 같은 토큰의 옛 기기를 이어받아 id와 알림 설정을 그대로 씁니다(migration으로 옮긴 값 포함).
func TestStore_RegisterInstallationAdoptsLegacyDevice(t *testing.T) {
	store, pool, _ := newStore(t)
	ctx := context.Background()
	account := newAccount(t, pool)
	old, _, err := store.Register(ctx, legacy(account, "token-1", device.PlatformIOS))
	require.NoError(t, err)
	_, err = store.UpdateNotification(ctx, account, old.ID, enabledAt(8, 0))
	require.NoError(t, err)

	adopted, created, err := store.Register(ctx, installed(account, sessionA, installA, "token-1"))

	require.NoError(t, err)
	assert.False(t, created)
	assert.Equal(t, old.ID, adopted.ID)
	assert.Equal(t, installA, adopted.InstallationID)
	assert.Equal(t, enabledAt(8, 0), adopted.Notification)
}

// 다른 계정의 기기를 옮기면 알림을 미정으로 되돌리고, 같은 계정의 다시 등록은 설정을 그대로 둡니다(D157 ④, AQ4-S2 ③).
func TestStore_RegisterMovingAccountResetsNotification(t *testing.T) {
	store, pool, _ := newStore(t)
	ctx := context.Background()
	a, b := newAccount(t, pool), newAccount(t, pool)
	d, _, err := store.Register(ctx, installed(a, sessionA, installA, "token-1"))
	require.NoError(t, err)
	_, err = store.UpdateNotification(ctx, a, d.ID, enabledAt(7, 0))
	require.NoError(t, err)
	require.NoError(t, store.Deactivate(ctx, a, d.ID))

	again, _, err := store.Register(ctx, installed(a, sessionB, installA, "token-1"))
	require.NoError(t, err)
	assert.Equal(t, enabledAt(7, 0), again.Notification, "같은 계정의 다시 로그인은 고른 설정대로")

	moved, created, err := store.Register(ctx, installed(b, sessionB, installA, "token-1"))
	require.NoError(t, err)
	assert.False(t, created)
	assert.Equal(t, d.ID, moved.ID)
	assert.Equal(t, notAsked, moved.Notification)
	assert.Equal(t, b, readDevice(t, pool, d.ID).accountID)
	assert.ErrorIs(t, store.Deactivate(ctx, a, d.ID), device.ErrNotFound)
}

// 옛 앱이 토큰으로 다른 계정의 기기를 옮길 때도 알림을 미정으로 되돌립니다.
func TestStore_RegisterLegacyMoveResetsNotification(t *testing.T) {
	store, pool, _ := newStore(t)
	ctx := context.Background()
	a, b := newAccount(t, pool), newAccount(t, pool)
	d, _, err := store.Register(ctx, legacy(a, "token-1", device.PlatformIOS))
	require.NoError(t, err)
	_, err = store.UpdateNotification(ctx, a, d.ID, disabled)
	require.NoError(t, err)

	moved, _, err := store.Register(ctx, legacy(b, "token-1", device.PlatformIOS))

	require.NoError(t, err)
	assert.Equal(t, notAsked, moved.Notification)
}

// 토큰은 기기 하나만 가리킵니다. 다른 설치본이 같은 토큰을 등록하면 이전 기기에서 떼고, 설치 id 없는 이전 기기는 지웁니다.
func TestStore_RegisterTokenDetachesFromOtherDevice(t *testing.T) {
	store, pool, _ := newStore(t)
	ctx := context.Background()
	account := newAccount(t, pool)
	first, _, err := store.Register(ctx, installed(account, sessionA, installA, "token-1"))
	require.NoError(t, err)

	second, _, err := store.Register(ctx, installed(account, sessionA, installB, "token-1"))
	require.NoError(t, err)
	assert.NotEqual(t, first.ID, second.ID)
	token, _ := readToken(t, pool, first.ID)
	assert.Nil(t, token)

	oldLegacy, _, err := store.Register(ctx, legacy(account, "token-2", device.PlatformIOS))
	require.NoError(t, err)
	_, _, err = store.Register(ctx, installed(account, sessionA, installA, "token-2"))
	require.NoError(t, err)
	var n int
	require.NoError(t, pool.QueryRow(ctx, "SELECT count(*) FROM devices WHERE id = $1", oldLegacy.ID).Scan(&n))
	assert.Zero(t, n, "토큰을 잃은 설치 id 없는 기기는 지웁니다")
}

// 설치 id와 토큰이 모두 없으면 기기를 찾을 수 없습니다.
func TestStore_RegisterUnidentifiedIsError(t *testing.T) {
	store, pool, _ := newStore(t)

	_, _, err := store.Register(context.Background(), device.Registration{AccountID: newAccount(t, pool), Platform: device.PlatformIOS})

	assert.ErrorIs(t, err, device.ErrUnidentified)
}

// 기기는 등록한 요청 세션에 묶이고, 다시 등록하면 새 세션으로 바뀝니다. 해제해도 알림 설정은 남습니다.
func TestStore_SessionDevice(t *testing.T) {
	store, pool, clk := newStore(t)
	ctx := context.Background()
	account := newAccount(t, pool)
	d, _, err := store.Register(ctx, installed(account, sessionA, installA, "token-1"))
	require.NoError(t, err)
	_, err = store.UpdateNotification(ctx, account, d.ID, enabledAt(6, 5))
	require.NoError(t, err)

	got, err := store.SessionDevice(ctx, account, sessionA)
	require.NoError(t, err)
	assert.Equal(t, d.ID, got.ID)
	assert.Equal(t, enabledAt(6, 5), got.Notification)
	_, err = store.SessionDevice(ctx, newAccount(t, pool), sessionA)
	assert.ErrorIs(t, err, device.ErrNotFound, "다른 계정은 같은 세션 id로도 보지 못합니다")

	clk.Advance(time.Minute)
	_, _, err = store.Register(ctx, installed(account, sessionB, installA, "token-1"))
	require.NoError(t, err)
	_, err = store.SessionDevice(ctx, account, sessionA)
	assert.ErrorIs(t, err, device.ErrNotFound)
	_, err = store.SessionDevice(ctx, account, sessionB)
	require.NoError(t, err)

	require.NoError(t, store.Deactivate(ctx, account, d.ID))
	_, err = store.SessionDevice(ctx, account, sessionB)
	assert.ErrorIs(t, err, device.ErrNotFound, "비활성 기기는 세션 기기가 아닙니다")
	var status string
	require.NoError(t, pool.QueryRow(ctx, "SELECT notify_status FROM devices WHERE id = $1", d.ID).Scan(&status))
	assert.Equal(t, "enabled", status)
}

// 기기 알림 고치기는 자기 기기(비활성 포함)만이고, 상태와 시각의 짝이 어긋나면 위반입니다.
func TestStore_UpdateNotification(t *testing.T) {
	store, pool, _ := newStore(t)
	ctx := context.Background()
	a, b := newAccount(t, pool), newAccount(t, pool)
	d, _, err := store.Register(ctx, installed(a, sessionA, installA, ""))
	require.NoError(t, err)
	require.NoError(t, store.Deactivate(ctx, a, d.ID))

	updated, err := store.UpdateNotification(ctx, a, d.ID, enabledAt(21, 55))
	require.NoError(t, err)
	assert.Equal(t, enabledAt(21, 55), updated.Notification)
	assert.Equal(t, installA, updated.InstallationID)

	_, err = store.UpdateNotification(ctx, b, d.ID, disabled)
	assert.ErrorIs(t, err, device.ErrNotFound)
	_, err = store.UpdateNotification(ctx, a, uuid.New(), disabled)
	assert.ErrorIs(t, err, device.ErrNotFound)

	var violation *profile.ValidationError
	_, err = store.UpdateNotification(ctx, a, d.ID, profile.Notification{Status: profile.NotifyEnabled})
	require.ErrorAs(t, err, &violation)
	assert.Equal(t, profile.Inconsistent, violation.Violation)
	assert.Equal(t, []profile.FieldViolation{{Field: "/time", Rule: profile.RequiredByStatus}}, violation.Fields)
}
