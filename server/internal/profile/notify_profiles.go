package profile

import (
	"context"
	"fmt"
	"time"

	"github.com/google/uuid"

	"github.com/june20516/myungli-diary/server/internal/profile/profiledb"
)

// NotifyDevice는 알림을 보낼 수 있는 기기 하나와 그 계정의 프로필입니다(D157 ④).
type NotifyDevice struct {
	DeviceID  uuid.UUID
	AccountID uuid.UUID
	Token     string
	// Time은 이 기기의 알림 시각(현지 벽시계)입니다.
	Time    LocalTime
	Profile Profile
}

// NotifyDeviceQuery는 ListNotifyDevices의 조건입니다.
type NotifyDeviceQuery struct {
	// RequiredConsents는 현재 버전 필수 문서의 '문서=버전' 목록입니다. 모두 동의한 계정만 고릅니다.
	RequiredConsents []string
	// Now보다 늦게 만료되는 refresh token이 있는 세션만 살아 있는 것으로 봅니다.
	Now time.Time
	// After보다 큰 기기 id부터 Limit개를 읽습니다. 첫 페이지는 uuid.Nil입니다.
	After uuid.UUID
	Limit int32
}

// ListNotifyDevices는 알림을 보낼 수 있는 기기를 기기 id 순으로 돌려줍니다(조건은 쿼리 주석, D157 ④).
func ListNotifyDevices(ctx context.Context, db profiledb.DBTX, q NotifyDeviceQuery) ([]NotifyDevice, error) {
	rows, err := profiledb.New(db).ListNotifyDevices(ctx, profiledb.ListNotifyDevicesParams{
		RequiredConsents: q.RequiredConsents, Now: q.Now, After: q.After, PageSize: q.Limit,
	})
	if err != nil {
		return nil, fmt.Errorf("알림 기기 조회: %w", err)
	}
	devices := make([]NotifyDevice, 0, len(rows))
	for _, row := range rows {
		notifyAt := LocalTimeFromPg(row.NotifyTime)
		if notifyAt == nil {
			// 알림을 켠 기기는 DB 제약(devices_notify_status_time)상 시각이 있습니다.
			return nil, fmt.Errorf("알림 기기 조회: 기기 %s에 알림 시각이 없습니다", row.DeviceID)
		}
		devices = append(devices, NotifyDevice{
			DeviceID: row.DeviceID, AccountID: row.Profile.AccountID, Token: row.FcmToken,
			Time: *notifyAt, Profile: profileFromRow(row.Profile),
		})
	}
	return devices, nil
}
