// Package device는 계정에 속한 기기와 그 아침 알림 설정을 다룹니다(S92, S119, D157 ③④).
// 기기는 app이 설치본마다 만든 설치 id로 찾고, 1.17.0 전 앱이 등록한 기기는 FCM 토큰으로 찾습니다.
package device

import (
	"errors"

	"github.com/google/uuid"

	"github.com/june20516/myungli-diary/server/internal/profile"
)

// Platform은 기기 종류입니다. 계약 DevicePlatform과 같은 값입니다.
type Platform string

const (
	PlatformIOS     Platform = "ios"
	PlatformAndroid Platform = "android"
)

// MaxActivePerAccount는 계정당 활성 기기 상한입니다(S92). 넘으면 가장 오래 보지 못한 기기부터 비활성으로 바꿉니다.
const MaxActivePerAccount = 10

var (
	// ErrNotFound는 기기가 없거나 요청한 계정의 기기가 아닐 때입니다.
	ErrNotFound = errors.New("알림 기기를 찾을 수 없습니다")
	// ErrUnidentified는 설치 id와 토큰이 모두 없어 기기를 찾을 수 없을 때입니다(프로그램 오류, 핸들러가 먼저 막음).
	ErrUnidentified = errors.New("설치 id와 FCM 토큰이 모두 없습니다")
)

// Registration은 기기 등록 요청입니다. InstallationID가 uuid.Nil이면 1.17.0 전 앱(토큰으로 찾음)이고,
// Token이 비어 있으면 알림 권한이 없어 토큰을 받지 못한 기기입니다. SessionID가 uuid.Nil이면 요청 세션을 모릅니다.
type Registration struct {
	AccountID      uuid.UUID
	SessionID      uuid.UUID
	InstallationID uuid.UUID
	Token          string
	Platform       Platform
}

// Device는 등록된 기기와 그 알림 설정입니다. InstallationID는 설치 id가 없는 기기면 uuid.Nil입니다.
type Device struct {
	ID             uuid.UUID
	InstallationID uuid.UUID
	Platform       Platform
	Notification   profile.Notification
}
