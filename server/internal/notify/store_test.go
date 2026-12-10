package notify_test

import (
	"context"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/auth/authdb"
	"github.com/june20516/myungli-diary/server/internal/notify"
	"github.com/june20516/myungli-diary/server/internal/platform/dbtest"
	"github.com/june20516/myungli-diary/server/internal/profile"
)

var storeNow = time.Date(2026, 11, 4, 7, 5, 0, 0, time.UTC)

func newAccount(t *testing.T, pool *pgxpool.Pool) uuid.UUID {
	t.Helper()
	id := uuid.New()
	require.NoError(t, authdb.New(pool).CreateAccount(context.Background(), authdb.CreateAccountParams{ID: id, LastActiveAt: storeNow}))
	return id
}

// addDevice는 알림을 07:00으로 켠 활성 기기를 넣고 후보 모양으로 돌려줍니다. session이 그 기기를 등록한 로그인 세션입니다.
func addDevice(t *testing.T, pool *pgxpool.Pool, accountID, session uuid.UUID) notify.Candidate {
	t.Helper()
	id := uuid.New()
	token := "fcm-" + id.String()
	_, err := pool.Exec(context.Background(), `INSERT INTO devices (id, account_id, installation_id, fcm_token, token_hash, platform, active,
			last_seen_at, session_family_id, notify_status, notify_time)
		VALUES ($1, $2, $1, $3, sha256(convert_to($3, 'UTF8')), 'android', true, now(), $4, 'enabled', '07:00')`, id, accountID, token, session)
	require.NoError(t, err)
	return notify.Candidate{DeviceID: id, AccountID: accountID, Token: token, Time: profile.LocalTime{Hour: 7}}
}

// candidate는 기기 행 없이 claim에 쓰는 후보입니다(발송 기록은 기기 FK가 없음).
func candidate(accountID uuid.UUID) notify.Candidate {
	return notify.Candidate{DeviceID: uuid.New(), AccountID: accountID}
}

var storeDay = profile.LocalDate{Year: 2026, Month: 11, Day: 4}

// 발송 기록은 (기기, 현지 날짜)마다 하나입니다(D157 ④). 같은 계정의 다른 기기는 따로 claim합니다.
func TestStore_ClaimOncePerDevicePerDay(t *testing.T) {
	pool := dbtest.New(t)
	store := notify.NewStore(pool)
	ctx := context.Background()
	account := newAccount(t, pool)
	phone, tablet := candidate(account), candidate(account)

	first, err := store.Claim(ctx, phone, storeDay, storeNow)
	require.NoError(t, err)
	again, err := store.Claim(ctx, phone, storeDay, storeNow)
	require.NoError(t, err)
	nextDay, err := store.Claim(ctx, phone, profile.LocalDate{Year: 2026, Month: 11, Day: 5}, storeNow)
	require.NoError(t, err)
	otherDevice, err := store.Claim(ctx, tablet, storeDay, storeNow)
	require.NoError(t, err)

	assert.True(t, first)
	assert.False(t, again)
	assert.True(t, nextDay)
	assert.True(t, otherDevice)
}

func TestStore_FinishSetsResult(t *testing.T) {
	pool := dbtest.New(t)
	store := notify.NewStore(pool)
	ctx := context.Background()
	c := candidate(newAccount(t, pool))
	_, err := store.Claim(ctx, c, storeDay, storeNow)
	require.NoError(t, err)

	require.NoError(t, store.Finish(ctx, c.DeviceID, storeDay, notify.ResultSent, storeNow.Add(time.Second)))

	var result string
	var sentAt *time.Time
	var accountID uuid.UUID
	require.NoError(t, pool.QueryRow(ctx, `SELECT result, sent_at, account_id FROM notification_log WHERE device_id = $1 AND local_date = '2026-11-04'`, c.DeviceID).
		Scan(&result, &sentAt, &accountID))
	assert.Equal(t, "sent", result)
	require.NotNil(t, sentAt)
	assert.True(t, sentAt.Equal(storeNow.Add(time.Second)))
	assert.Equal(t, c.AccountID, accountID)
}

// 후보는 기기마다 한 행이고, 토큰이 무효라 비활성으로 바꾼 기기는 다음 조회에서 빠집니다.
func TestStore_ListCandidatesAndDeactivate(t *testing.T) {
	pool := dbtest.New(t)
	store := notify.NewStore(pool)
	ctx := context.Background()
	account := newAccount(t, pool)
	for _, doc := range []string{"terms", "privacy", "age_14"} {
		_, err := pool.Exec(ctx, `INSERT INTO consents (id, account_id, document, version, agreed_at) VALUES ($1, $2, $3, '1', now())`, uuid.New(), account, doc)
		require.NoError(t, err)
	}
	_, err := pool.Exec(ctx, `INSERT INTO profiles (account_id, honorific, language, current_timezone, calendar, is_leap_month,
			birth_year, birth_month, birth_day, birth_time_status, gender, birth_timezone, birth_place_status, notify_status, birth_hash)
		VALUES ($1, '민지', 'ko', 'Asia/Seoul', 'solar', false, 1990, 5, 17, 'unknown', 'female', 'Asia/Seoul', 'not_asked',
			'not_asked', sha256($2::bytea))`, account, []byte(account.String()))
	require.NoError(t, err)
	session := uuid.New()
	_, err = pool.Exec(ctx, `INSERT INTO refresh_tokens (id, account_id, token_hash, family_id, expires_at) VALUES ($1, $2, $3, $4, $5)`,
		uuid.New(), account, []byte("refresh"), session, storeNow.Add(time.Hour))
	require.NoError(t, err)
	phone := addDevice(t, pool, account, session)
	tablet := addDevice(t, pool, account, session)

	got, err := store.ListCandidates(ctx, storeNow, uuid.Nil, 10)
	require.NoError(t, err)
	require.Len(t, got, 2)
	for _, c := range got {
		assert.Equal(t, account, c.AccountID)
		assert.Equal(t, profile.LocalTime{Hour: 7}, c.Time)
		assert.Equal(t, "Asia/Seoul", c.Profile.CurrentTimezone)
	}
	assert.ElementsMatch(t, []string{phone.Token, tablet.Token}, []string{got[0].Token, got[1].Token})

	require.NoError(t, store.Deactivate(ctx, phone.DeviceID))
	got, err = store.ListCandidates(ctx, storeNow, uuid.Nil, 10)
	require.NoError(t, err)
	require.Len(t, got, 1)
	assert.Equal(t, tablet.DeviceID, got[0].DeviceID)
}

func TestStore_ReleaseLetsNextClaim(t *testing.T) {
	pool := dbtest.New(t)
	store := notify.NewStore(pool)
	ctx := context.Background()
	c := candidate(newAccount(t, pool))
	_, err := store.Claim(ctx, c, storeDay, storeNow)
	require.NoError(t, err)

	require.NoError(t, store.Release(ctx, c.DeviceID, storeDay))

	again, err := store.Claim(ctx, c, storeDay, storeNow.Add(5*time.Minute))
	require.NoError(t, err)
	assert.True(t, again)
}

// Job이 죽어 pending으로 남은 행은 10분 뒤 다시 claim할 수 있습니다. sent·failed 행은 다시 claim하지 않습니다.
func TestStore_ReclaimsStalePending(t *testing.T) {
	pool := dbtest.New(t)
	store := notify.NewStore(pool)
	ctx := context.Background()

	stuck := candidate(newAccount(t, pool))
	_, err := store.Claim(ctx, stuck, storeDay, storeNow)
	require.NoError(t, err)
	early, err := store.Claim(ctx, stuck, storeDay, storeNow.Add(9*time.Minute))
	require.NoError(t, err)
	late, err := store.Claim(ctx, stuck, storeDay, storeNow.Add(11*time.Minute))
	require.NoError(t, err)
	assert.False(t, early)
	assert.True(t, late)

	done := candidate(newAccount(t, pool))
	_, err = store.Claim(ctx, done, storeDay, storeNow)
	require.NoError(t, err)
	require.NoError(t, store.Finish(ctx, done.DeviceID, storeDay, notify.ResultSent, storeNow))
	reclaimed, err := store.Claim(ctx, done, storeDay, storeNow.Add(time.Hour))
	require.NoError(t, err)
	assert.False(t, reclaimed)
}

func TestStore_ClaimDeletedAccount(t *testing.T) {
	pool := dbtest.New(t)
	store := notify.NewStore(pool)
	ctx := context.Background()
	account := newAccount(t, pool)
	_, err := pool.Exec(ctx, `UPDATE accounts SET status = 'deleted', deleted_at = now() WHERE id = $1`, account)
	require.NoError(t, err)

	_, err = store.Claim(ctx, candidate(account), storeDay, storeNow)

	require.ErrorIs(t, err, notify.ErrAccountDeleted)
}
