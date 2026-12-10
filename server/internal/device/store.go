package device

import (
	"context"
	"crypto/sha256"
	"errors"
	"fmt"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/june20516/myungli-diary/server/internal/device/devicedb"
	"github.com/june20516/myungli-diary/server/internal/platform/clock"
	"github.com/june20516/myungli-diary/server/internal/platform/postgres"
	"github.com/june20516/myungli-diary/server/internal/profile"
)

// deviceLockSQL은 한 계정의 기기 등록을 트랜잭션 하나씩 차례로 하게 합니다.
// 동시에 온 등록이 각자 활성 기기를 세면 상한을 함께 넘길 수 있어서 계정 단위로 묶습니다. 트랜잭션이 끝나면 자동으로 풀립니다.
// 키 도출은 content.selectionLockSQL과 같은 두 int4 키 형식이고, 첫 키 deviceLockClass로 다른 lock과 겹치지 않습니다.
const deviceLockSQL = "SELECT pg_advisory_xact_lock($1::int4, hashtext($2::text))"

// deviceLockClass는 deviceLockSQL의 첫 키입니다("dev"의 ASCII).
const deviceLockClass int32 = 0x646576

// Store는 PostgreSQL 알림 기기 저장소입니다.
type Store struct {
	pool *pgxpool.Pool
	clk  clock.Clock
}

// NewStore는 연결 풀 위에 저장소를 만듭니다. 마지막으로 본 시각은 clk에서 받습니다.
func NewStore(pool *pgxpool.Pool, clk clock.Clock) *Store {
	return &Store{pool: pool, clk: clk}
}

// foundDevice는 등록 때 찾은 기존 기기 행입니다.
type foundDevice struct {
	id             uuid.UUID
	accountID      uuid.UUID
	installationID uuid.NullUUID
	tokenHash      []byte
}

// Register는 기기를 요청한 계정의 활성 기기로 등록하고 요청 세션에 묶습니다. created는 새 기기일 때만 true입니다.
//
//   - 설치 id가 있으면 설치 id로 찾고, 없으면 같은 토큰의 설치 id 없는 기기(1.17.0 전 앱이 등록)를 이어받습니다.
//   - 설치 id가 없으면(1.17.0 전 앱) 토큰으로 찾습니다.
//   - 보낸 토큰을 다른 기기가 갖고 있으면 그 기기에서 떼고, 설치 id가 없는 기기라 찾을 길이 없어지면 지웁니다.
//   - 다른 계정의 기기였으면 알림 설정을 미정으로 되돌립니다(D157 ④). 같은 계정이면 그대로 둡니다.
//   - 그 뒤 계정의 활성 기기가 MaxActivePerAccount를 넘으면 가장 오래 보지 못한 기기부터 비활성으로 바꿉니다.
func (s *Store) Register(ctx context.Context, r Registration) (Device, bool, error) {
	if r.InstallationID == uuid.Nil && r.Token == "" {
		return Device{}, false, ErrUnidentified
	}
	var (
		registered Device
		created    bool
	)
	err := postgres.InTx(ctx, s.pool, func(tx pgx.Tx) error {
		registered, created = Device{}, false
		if _, err := tx.Exec(ctx, deviceLockSQL, deviceLockClass, r.AccountID.String()); err != nil {
			return fmt.Errorf("알림 기기 lock: %w", err)
		}
		q := devicedb.New(tx)
		var tokenHash []byte
		if r.Token != "" {
			hash := sha256.Sum256([]byte(r.Token))
			tokenHash = hash[:]
		}
		found, err := findDevice(ctx, q, r.InstallationID, tokenHash)
		if err != nil {
			return err
		}
		if tokenHash != nil {
			if err := detachTokenFromOthers(ctx, q, tokenHash, found); err != nil {
				return err
			}
		}
		id, err := s.saveDevice(ctx, q, r, tokenHash, found)
		if err != nil {
			return err
		}
		if _, err := q.DeactivateOverflowDevices(ctx, devicedb.DeactivateOverflowDevicesParams{
			AccountID: r.AccountID, MaxActive: MaxActivePerAccount,
		}); err != nil {
			return fmt.Errorf("알림 기기 상한 적용: %w", err)
		}
		row, err := q.GetDevice(ctx, id)
		if err != nil {
			return fmt.Errorf("알림 기기 조회: %w", err)
		}
		registered = Device{
			ID: row.ID, InstallationID: nullToNil(row.InstallationID), Platform: Platform(row.Platform),
			Notification: toNotification(row.NotifyStatus, row.NotifyTime),
		}
		created = found == nil
		return nil
	})
	if err != nil {
		return Device{}, false, err
	}
	return registered, created, nil
}

// findDevice는 등록할 기존 기기를 찾아 잠급니다. 없으면 nil입니다.
func findDevice(ctx context.Context, q *devicedb.Queries, installationID uuid.UUID, tokenHash []byte) (*foundDevice, error) {
	if installationID != uuid.Nil {
		row, err := q.GetDeviceByInstallationForUpdate(ctx, uuid.NullUUID{UUID: installationID, Valid: true})
		if err == nil {
			return &foundDevice{id: row.ID, accountID: row.AccountID, installationID: row.InstallationID, tokenHash: row.TokenHash}, nil
		}
		if !errors.Is(err, pgx.ErrNoRows) {
			return nil, fmt.Errorf("설치 id로 기기 조회: %w", err)
		}
	}
	if tokenHash == nil {
		return nil, nil
	}
	// 설치 id를 처음 보내는 설치본은 같은 토큰으로 등록됐던 설치 id 없는 기기를 이어받습니다.
	row, err := q.GetDeviceByTokenForUpdate(ctx, devicedb.GetDeviceByTokenForUpdateParams{
		TokenHash: tokenHash, LegacyOnly: installationID != uuid.Nil,
	})
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("토큰으로 기기 조회: %w", err)
	}
	return &foundDevice{id: row.ID, accountID: row.AccountID, installationID: row.InstallationID, tokenHash: row.TokenHash}, nil
}

// detachTokenFromOthers는 등록할 기기가 아닌 다른 기기가 같은 토큰을 갖고 있으면 그 기기에서 뗍니다.
// 그 기기가 설치 id 없는 기기면 토큰 없이는 찾을 수 없어 지웁니다.
func detachTokenFromOthers(ctx context.Context, q *devicedb.Queries, tokenHash []byte, target *foundDevice) error {
	other, err := q.GetDeviceByTokenForUpdate(ctx, devicedb.GetDeviceByTokenForUpdateParams{TokenHash: tokenHash})
	if errors.Is(err, pgx.ErrNoRows) {
		return nil
	}
	if err != nil {
		return fmt.Errorf("같은 토큰의 기기 조회: %w", err)
	}
	if target != nil && other.ID == target.id {
		return nil
	}
	if other.InstallationID.Valid {
		if err := q.DetachDeviceToken(ctx, other.ID); err != nil {
			return fmt.Errorf("다른 기기의 토큰 떼기: %w", err)
		}
		return nil
	}
	if err := q.DeleteDeviceByID(ctx, other.ID); err != nil {
		return fmt.Errorf("토큰을 잃은 기기 지우기: %w", err)
	}
	return nil
}

// saveDevice는 찾은 기기를 갱신하거나 새 기기를 넣고 그 id를 돌려줍니다.
func (s *Store) saveDevice(ctx context.Context, q *devicedb.Queries, r Registration, tokenHash []byte, found *foundDevice) (uuid.UUID, error) {
	installationID := nilToNull(r.InstallationID)
	sessionID := nilToNull(r.SessionID)
	token := pgtype.Text{String: r.Token, Valid: r.Token != ""}
	if found == nil {
		id, err := uuid.NewV7()
		if err != nil {
			return uuid.Nil, fmt.Errorf("알림 기기 id 생성: %w", err)
		}
		if err := q.InsertDevice(ctx, devicedb.InsertDeviceParams{
			ID: id, AccountID: r.AccountID, InstallationID: installationID, FcmToken: token, TokenHash: tokenHash,
			Platform: string(r.Platform), SeenAt: s.clk.Now(), SessionFamilyID: sessionID,
		}); err != nil {
			return uuid.Nil, fmt.Errorf("알림 기기 등록: %w", err)
		}
		return id, nil
	}
	if err := q.UpdateRegisteredDevice(ctx, devicedb.UpdateRegisteredDeviceParams{
		ID: found.id, AccountID: r.AccountID, InstallationID: installationID, FcmToken: token, TokenHash: tokenHash,
		Platform: string(r.Platform), SeenAt: s.clk.Now(), SessionFamilyID: sessionID,
		ResetNotification: found.accountID != r.AccountID,
	}); err != nil {
		return uuid.Nil, fmt.Errorf("알림 기기 갱신: %w", err)
	}
	return found.id, nil
}

// Deactivate는 계정의 기기를 비활성으로 바꿉니다. 알림 설정은 남깁니다.
// 이미 비활성이어도 성공이고, 없거나 남의 기기면 ErrNotFound입니다.
func (s *Store) Deactivate(ctx context.Context, accountID, id uuid.UUID) error {
	n, err := devicedb.New(s.pool).DeactivateDevice(ctx, devicedb.DeactivateDeviceParams{ID: id, AccountID: accountID})
	if err != nil {
		return fmt.Errorf("알림 기기 해제: %w", err)
	}
	if n == 0 {
		return ErrNotFound
	}
	return nil
}

// UpdateNotification은 계정의 기기(비활성 포함) 알림 설정을 통째로 바꿉니다.
// 상태와 시각의 짝이 어긋나면 profile.ValidateNotification의 위반(field /time)이고, 없거나 남의 기기면 ErrNotFound입니다.
func (s *Store) UpdateNotification(ctx context.Context, accountID, id uuid.UUID, n profile.Notification) (Device, error) {
	if err := profile.ValidateNotification(n, ""); err != nil {
		return Device{}, err
	}
	row, err := devicedb.New(s.pool).UpdateDeviceNotification(ctx, devicedb.UpdateDeviceNotificationParams{
		ID: id, AccountID: accountID, NotifyStatus: string(n.Status), NotifyTime: profile.PgTime(n.Time),
	})
	if errors.Is(err, pgx.ErrNoRows) {
		return Device{}, ErrNotFound
	}
	if err != nil {
		return Device{}, fmt.Errorf("기기 알림 저장: %w", err)
	}
	return Device{
		ID: row.ID, InstallationID: nullToNil(row.InstallationID), Platform: Platform(row.Platform),
		Notification: toNotification(row.NotifyStatus, row.NotifyTime),
	}, nil
}

// SessionDevice는 요청 세션의 활성 기기 중 가장 최근 것입니다. 없으면 ErrNotFound입니다(D157 ⑤의 옛 앱 프로필 notification).
func (s *Store) SessionDevice(ctx context.Context, accountID, sessionID uuid.UUID) (Device, error) {
	row, err := devicedb.New(s.pool).GetSessionDevice(ctx, devicedb.GetSessionDeviceParams{
		AccountID: accountID, SessionFamilyID: uuid.NullUUID{UUID: sessionID, Valid: true},
	})
	if errors.Is(err, pgx.ErrNoRows) {
		return Device{}, ErrNotFound
	}
	if err != nil {
		return Device{}, fmt.Errorf("세션 기기 조회: %w", err)
	}
	return Device{
		ID: row.ID, InstallationID: nullToNil(row.InstallationID), Platform: Platform(row.Platform),
		Notification: toNotification(row.NotifyStatus, row.NotifyTime),
	}, nil
}

// toNotification은 기기 행의 알림 칸을 도메인 값으로 바꿉니다.
func toNotification(status string, at pgtype.Time) profile.Notification {
	return profile.Notification{Status: profile.NotifyStatus(status), Time: profile.LocalTimeFromPg(at)}
}

func nilToNull(id uuid.UUID) uuid.NullUUID {
	return uuid.NullUUID{UUID: id, Valid: id != uuid.Nil}
}

func nullToNil(id uuid.NullUUID) uuid.UUID {
	if !id.Valid {
		return uuid.Nil
	}
	return id.UUID
}
