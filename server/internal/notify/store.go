// Package notify는 job notify(spec §8.2, P8-4)입니다. 알림을 켠 기기에 그 기기의 현지 알림 시각 뒤 60분 안에
// 하루 한 번 그날 총운 머리 문장(호칭 없음)을 FCM HTTP v1로 보냅니다(D157 ④).
package notify

import (
	"context"
	"errors"
	"fmt"
	"sort"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/june20516/myungli-diary/server/internal/account"
	"github.com/june20516/myungli-diary/server/internal/notify/notifydb"
	"github.com/june20516/myungli-diary/server/internal/profile"
)

// 발송 기록의 결과 값입니다(notification_log.result).
const (
	ResultSent   = "sent"
	ResultFailed = "failed"
)

// staleClaim보다 오래 pending으로 남은 기록은 Job이 죽은 것으로 보고 다시 claim합니다(실행 상한 270초보다 넉넉히 김).
const staleClaim = 10 * time.Minute

// ErrAccountDeleted는 대상을 고른 뒤 계정이 지워져 기록을 넣지 못했다는 뜻입니다(DB trigger MD001).
var ErrAccountDeleted = errors.New("지운 계정입니다")

// Candidate는 알림을 보낼 수 있는 기기 하나와 그 계정의 프로필입니다.
type Candidate struct {
	DeviceID  uuid.UUID
	AccountID uuid.UUID
	Token     string
	// Time은 이 기기의 알림 시각(현지 벽시계)입니다.
	Time    profile.LocalTime
	Profile profile.Profile
}

// Store는 알림 후보, 발송 기록, 기기 상태를 다룹니다.
type Store struct {
	pool *pgxpool.Pool
	q    *notifydb.Queries
}

// NewStore는 Store를 만듭니다.
func NewStore(pool *pgxpool.Pool) *Store {
	return &Store{pool: pool, q: notifydb.New(pool)}
}

// ListCandidates는 now에 알림을 보낼 수 있는 기기를 기기 id 순으로 after 다음부터 limit개 줍니다.
// 조건은 기기 활성과 알림 켬과 토큰, 계정 활동과 프로필과 현재 버전 필수 동의, 등록한 세션이 살아 있음입니다(D157 ④).
func (s *Store) ListCandidates(ctx context.Context, now time.Time, after uuid.UUID, limit int32) ([]Candidate, error) {
	devices, err := profile.ListNotifyDevices(ctx, s.pool, profile.NotifyDeviceQuery{
		RequiredConsents: requiredConsents(), Now: now, After: after, Limit: limit,
	})
	if err != nil {
		return nil, err
	}
	candidates := make([]Candidate, 0, len(devices))
	for _, d := range devices {
		candidates = append(candidates, Candidate{
			DeviceID: d.DeviceID, AccountID: d.AccountID, Token: d.Token, Time: d.Time, Profile: d.Profile,
		})
	}
	return candidates, nil
}

// requiredConsents는 현재 버전 필수 문서를 '문서=버전' 목록으로 줍니다(account.CurrentDocuments).
func requiredConsents() []string {
	consents := make([]string, 0, len(account.CurrentDocuments))
	for doc, version := range account.CurrentDocuments {
		consents = append(consents, string(doc)+"="+version)
	}
	sort.Strings(consents)
	return consents
}

// Claim은 (기기, 현지 날짜)의 발송 기록을 pending으로 넣습니다. 새로 넣었거나 10분 넘게 pending으로 남은 기록을
// 다시 가져왔으면 true이고, 그 밖에 기록이 있으면 false입니다. 지운 계정이면 ErrAccountDeleted입니다.
func (s *Store) Claim(ctx context.Context, c Candidate, localDate profile.LocalDate, now time.Time) (bool, error) {
	rows, err := s.q.ClaimNotification(ctx, notifydb.ClaimNotificationParams{
		DeviceID: c.DeviceID, AccountID: c.AccountID, LocalDate: profile.PgDate(localDate), ClaimedAt: now, StaleBefore: now.Add(-staleClaim),
	})
	if account.IsAccountDeletedError(err) {
		return false, fmt.Errorf("알림 기록 claim: %w", ErrAccountDeleted)
	}
	if err != nil {
		return false, fmt.Errorf("알림 기록 claim: %w", err)
	}
	return rows == 1, nil
}

// Release는 보내지 못한 pending 기록을 지워 창 안의 다음 실행이 다시 보내게 합니다.
func (s *Store) Release(ctx context.Context, deviceID uuid.UUID, localDate profile.LocalDate) error {
	if err := s.q.ReleaseNotification(ctx, notifydb.ReleaseNotificationParams{
		DeviceID: deviceID, LocalDate: profile.PgDate(localDate),
	}); err != nil {
		return fmt.Errorf("알림 기록 release: %w", err)
	}
	return nil
}

// Finish는 발송 기록의 결과를 result(ResultSent·ResultFailed)로 바꿉니다. sent면 sent_at에 now를 넣습니다.
func (s *Store) Finish(ctx context.Context, deviceID uuid.UUID, localDate profile.LocalDate, result string, now time.Time) error {
	if err := s.q.FinishNotification(ctx, notifydb.FinishNotificationParams{
		Result: result, FinishedAt: now, DeviceID: deviceID, LocalDate: profile.PgDate(localDate),
	}); err != nil {
		return fmt.Errorf("알림 기록 결과: %w", err)
	}
	return nil
}

// Deactivate는 기기를 비활성으로 바꿉니다(FCM이 토큰을 무효라고 답했을 때, S92).
func (s *Store) Deactivate(ctx context.Context, deviceID uuid.UUID) error {
	if err := s.q.DeactivateDeviceByID(ctx, deviceID); err != nil {
		return fmt.Errorf("기기 비활성: %w", err)
	}
	return nil
}
