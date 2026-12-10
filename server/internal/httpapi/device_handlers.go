package httpapi

import (
	"context"
	"errors"

	"github.com/google/uuid"

	"github.com/june20516/myungli-diary/server/internal/device"
	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
	"github.com/june20516/myungli-diary/server/internal/httpapi/problem"
	"github.com/june20516/myungli-diary/server/internal/profile"
)

// RegisterDevice는 이 설치본을 계정의 기기로 등록하고 요청 세션에 묶습니다(S92, D157 ③④).
// 새 기기면 201, 이미 있는 기기면 같은 id로 200입니다. 설치 id가 없으면 토큰이 필수입니다(400 /fcmToken required).
// Idempotency-Key는 핸들러가 아니라 멱등 미들웨어가 다룹니다.
func (a *API) RegisterDevice(ctx context.Context, req gen.RegisterDeviceRequestObject) (gen.RegisterDeviceResponseObject, error) {
	id, err := a.deviceAccountID(ctx)
	if err != nil {
		return nil, err
	}
	registration := device.Registration{AccountID: id, Platform: device.Platform(req.Body.Platform)}
	if req.Body.InstallationId != nil {
		registration.InstallationID = *req.Body.InstallationId
	}
	if req.Body.FcmToken != nil {
		registration.Token = *req.Body.FcmToken
	}
	if registration.InstallationID == uuid.Nil && registration.Token == "" {
		e := newError(problem.RequestInvalid, "fcmToken is required without installationId")
		e.Errors = []problem.FieldError{{Field: "/fcmToken", Code: "required"}}
		return nil, e
	}
	if sessionID, ok := SessionFrom(ctx); ok {
		registration.SessionID = sessionID
	}
	registered, created, err := a.Devices.Register(ctx, registration)
	if err != nil {
		return nil, err
	}
	body := toGenDevice(registered)
	if created {
		return gen.RegisterDevice201JSONResponse(body), nil
	}
	return gen.RegisterDevice200JSONResponse(body), nil
}

// UpdateDeviceNotification은 자기 기기(비활성 포함)의 알림 설정을 통째로 바꿉니다(D157 ③).
// 없거나 남의 기기면 404 device.not_found, 상태와 시각의 짝이 어긋나면 422 request.inconsistent입니다.
func (a *API) UpdateDeviceNotification(ctx context.Context, req gen.UpdateDeviceNotificationRequestObject) (gen.UpdateDeviceNotificationResponseObject, error) {
	id, err := a.deviceAccountID(ctx)
	if err != nil {
		return nil, err
	}
	n, err := toNotification(*req.Body)
	if err != nil {
		return nil, err
	}
	updated, err := a.Devices.UpdateNotification(ctx, id, req.Id, n)
	if err != nil {
		return nil, err
	}
	return gen.UpdateDeviceNotification200JSONResponse(toGenDevice(updated)), nil
}

// DeleteDevice는 알림 기기를 해제합니다. 이미 해제한 자기 기기도 204이고, 없거나 남의 기기면 404 device.not_found입니다.
func (a *API) DeleteDevice(ctx context.Context, req gen.DeleteDeviceRequestObject) (gen.DeleteDeviceResponseObject, error) {
	id, err := a.deviceAccountID(ctx)
	if err != nil {
		return nil, err
	}
	if err := a.Devices.Deactivate(ctx, id, req.Id); err != nil {
		return nil, err
	}
	return gen.DeleteDevice204Response{}, nil
}

// deviceAccountID는 알림 기기 operation 공통 앞부분으로, 인증된 계정 id를 돌려줍니다. 알림 기기는 프로필을 요구하지 않습니다.
// Devices가 조립되지 않은 것은 조립 실수이므로 일정과 같게 503으로 드러냅니다.
func (a *API) deviceAccountID(ctx context.Context) (uuid.UUID, error) {
	id, _, ok := AccountFrom(ctx)
	if !ok {
		return uuid.Nil, errNoAccount
	}
	if a.Devices == nil {
		return uuid.Nil, newError(problem.ServiceUnavailable, "Service unavailable")
	}
	return id, nil
}

// sessionNotification은 옛 앱의 프로필 notification으로 읽는 요청 세션 기기의 알림 설정입니다(D157 ⑤).
// 세션을 모르거나(sid 없는 토큰) 그 세션의 활성 기기가 없거나 기기 저장소를 조립하지 않았으면 not_asked입니다.
func (a *API) sessionNotification(ctx context.Context, accountID uuid.UUID) (profile.Notification, error) {
	sessionDevice, found, err := a.sessionDevice(ctx, accountID)
	if err != nil || !found {
		return profile.Notification{Status: profile.NotifyNotAsked}, err
	}
	return sessionDevice.Notification, nil
}

// applySessionNotification은 옛 앱이 프로필 notification으로 보낸 설정을 요청 세션의 활성 기기에 씁니다(D157 ⑤).
// 그 기기가 없으면 저장할 곳이 없어 바꾸지 않습니다(AQ4-S2 ⑤).
func (a *API) applySessionNotification(ctx context.Context, accountID uuid.UUID, n profile.Notification) error {
	sessionDevice, found, err := a.sessionDevice(ctx, accountID)
	if err != nil || !found {
		return err
	}
	_, err = a.Devices.UpdateNotification(ctx, accountID, sessionDevice.ID, n)
	return err
}

// sessionDevice는 요청 세션의 활성 기기를 찾습니다. 세션을 모르거나 기기가 없으면 found가 false입니다.
func (a *API) sessionDevice(ctx context.Context, accountID uuid.UUID) (device.Device, bool, error) {
	sessionID, ok := SessionFrom(ctx)
	if !ok || a.Devices == nil {
		return device.Device{}, false, nil
	}
	found, err := a.Devices.SessionDevice(ctx, accountID, sessionID)
	if errors.Is(err, device.ErrNotFound) {
		return device.Device{}, false, nil
	}
	if err != nil {
		return device.Device{}, false, err
	}
	return found, true, nil
}

// toGenDevice는 기기를 응답 본문으로 바꿉니다. 설치 id가 없는 기기는 installationId를 뺍니다.
func toGenDevice(d device.Device) gen.Device {
	body := gen.Device{Id: d.ID, Platform: gen.DevicePlatform(d.Platform), Notification: toGenNotification(d.Notification)}
	if d.InstallationID != uuid.Nil {
		installationID := d.InstallationID
		body.InstallationId = &installationID
	}
	return body
}

// toGenNotification은 알림 설정을 응답 본문으로 바꿉니다.
func toGenNotification(n profile.Notification) gen.NotificationSetting {
	return gen.NotificationSetting{Status: gen.NotificationSettingStatus(n.Status), Time: formatClock(n.Time)}
}
