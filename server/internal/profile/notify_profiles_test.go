package profile

import (
	"context"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/auth/authdb"
)

// notifyConsents는 테스트의 현재 버전 필수 문서입니다.
var notifyConsents = []string{"terms=1", "privacy=1", "age_14=1"}

// notifyFixture는 알림 후보 조회 테스트의 계정, 세션, 기기를 만듭니다.
type notifyFixture struct {
	*serviceFixture
	t   *testing.T
	ctx context.Context
}

func newNotifyFixture(t *testing.T) notifyFixture {
	return notifyFixture{serviceFixture: newServiceFixture(t), t: t, ctx: context.Background()}
}

func (f notifyFixture) exec(sql string, args ...any) {
	f.t.Helper()
	_, err := f.pool.Exec(f.ctx, sql, args...)
	require.NoError(f.t, err)
}

// account는 프로필과 필수 동의를 갖춘 활동 계정을 만듭니다.
func (f notifyFixture) account() uuid.UUID {
	f.t.Helper()
	id := uuid.New()
	require.NoError(f.t, authdb.New(f.pool).CreateAccount(f.ctx, authdb.CreateAccountParams{ID: id, LastActiveAt: f.clock.Now()}))
	_, err := f.svc.Put(f.ctx, id, validProfile())
	require.NoError(f.t, err)
	for _, doc := range []string{"terms", "privacy", "age_14"} {
		f.exec(`INSERT INTO consents (id, account_id, document, version, agreed_at) VALUES ($1, $2, $3, '1', now())`, uuid.New(), id, doc)
	}
	return id
}

// session은 계정에 refresh token 하나짜리 로그인 세션을 만들고 family id를 돌려줍니다. expiresAt이 만료 시각입니다.
func (f notifyFixture) session(accountID uuid.UUID, expiresAt time.Time) uuid.UUID {
	f.t.Helper()
	family := uuid.New()
	f.exec(`INSERT INTO refresh_tokens (id, account_id, token_hash, family_id, expires_at) VALUES ($1, $2, $3, $4, $5)`,
		uuid.New(), accountID, []byte(family.String()), family, expiresAt)
	return family
}

// device는 알림을 07:00으로 켠 활성 기기를 만듭니다. family가 Nil이면 세션 없이(옛 등록) 넣습니다. 토큰이 ""이면 토큰 없이 넣습니다.
func (f notifyFixture) device(accountID, family uuid.UUID, token string) uuid.UUID {
	f.t.Helper()
	id := uuid.New()
	var fcm, session any
	if token != "" {
		fcm = token
	}
	if family != uuid.Nil {
		session = family
	}
	f.exec(`INSERT INTO devices (id, account_id, installation_id, fcm_token, token_hash, platform, active, last_seen_at,
			session_family_id, notify_status, notify_time)
		VALUES ($1, $2, $1, $3::text, sha256(convert_to($3::text, 'UTF8')), 'android', true, now(), $4, 'enabled', '07:00')`,
		id, accountID, fcm, session)
	return id
}

func (f notifyFixture) list(after uuid.UUID, limit int32) []NotifyDevice {
	f.t.Helper()
	got, err := ListNotifyDevices(f.ctx, f.pool, NotifyDeviceQuery{RequiredConsents: notifyConsents, Now: f.clock.Now(), After: after, Limit: limit})
	require.NoError(f.t, err)
	return got
}

func notifyDeviceIDs(items []NotifyDevice) []uuid.UUID {
	ids := make([]uuid.UUID, 0, len(items))
	for _, item := range items {
		ids = append(ids, item.DeviceID)
	}
	return ids
}

// 보낼 수 있는 기기만 고릅니다(D157 ④): 기기 활성과 알림 켬과 토큰, 계정 활동과 동의, 등록한 세션이 살아 있음.
func TestListNotifyDevices_Filters(t *testing.T) {
	f := newNotifyFixture(t)
	later := f.clock.Now().Add(24 * time.Hour)

	ok := f.account()
	okSession := f.session(ok, later)
	target := f.device(ok, okSession, "token-target")
	f.device(ok, okSession, "") // 토큰 없는 기기
	off := f.device(ok, okSession, "token-off")
	f.exec(`UPDATE devices SET notify_status = 'disabled', notify_time = NULL WHERE id = $1`, off)
	inactive := f.device(ok, okSession, "token-inactive")
	f.exec(`UPDATE devices SET active = false WHERE id = $1`, inactive)

	// 등록한 세션이 폐기됨, 다 씀, 만료됨이면 같은 계정의 다른 세션이 살아 있어도 뺍니다.
	revoked := f.session(ok, later)
	f.exec(`UPDATE refresh_tokens SET revoked_at = now() WHERE family_id = $1`, revoked)
	f.device(ok, revoked, "token-revoked")
	expired := f.session(ok, f.clock.Now().Add(-time.Minute))
	f.device(ok, expired, "token-expired")

	// 세션 없이 등록된 옛 기기는 계정에 살아 있는 세션이 있으면 됩니다.
	legacy := f.device(ok, uuid.Nil, "token-legacy")
	noSession := f.account()
	f.device(noSession, uuid.Nil, "token-no-session")

	missingConsent := f.account()
	f.exec(`DELETE FROM consents WHERE account_id = $1 AND document = 'age_14'`, missingConsent)
	f.device(missingConsent, f.session(missingConsent, later), "token-consent")

	deleted := f.account()
	f.device(deleted, f.session(deleted, later), "token-deleted")
	f.exec(`UPDATE accounts SET status = 'deleted', deleted_at = now() WHERE id = $1`, deleted)

	got := f.list(uuid.Nil, 100)

	assert.ElementsMatch(t, []uuid.UUID{target, legacy}, notifyDeviceIDs(got))
	for _, d := range got {
		assert.Equal(t, ok, d.AccountID)
		assert.Equal(t, LocalTime{Hour: 7}, d.Time)
		assert.Equal(t, "Asia/Seoul", d.Profile.CurrentTimezone)
	}
}

func TestListNotifyDevices_Pages(t *testing.T) {
	f := newNotifyFixture(t)
	account := f.account()
	session := f.session(account, f.clock.Now().Add(time.Hour))
	for i := range 3 {
		f.device(account, session, "token-"+string(rune('a'+i)))
	}

	first := f.list(uuid.Nil, 2)
	require.Len(t, first, 2)
	second := f.list(first[1].DeviceID, 2)
	assert.Len(t, second, 1)
}
