package httpapi_test

import (
	"context"
	"net/http"
	"testing"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/device"
	"github.com/june20516/myungli-diary/server/internal/httpapi"
	"github.com/june20516/myungli-diary/server/internal/profile"
)

// fakeDevices는 DeviceService 대역입니다. 받은 인자를 기록하고, 준비한 결과나 오류를 돌려줍니다.
type fakeDevices struct {
	item    device.Device
	created bool
	err     error
	// session은 SessionDevice가 돌려줄 기기입니다. nil이면 ErrNotFound입니다.
	session *device.Device

	gotRegistration device.Registration
	gotAccount      uuid.UUID
	gotID           uuid.UUID
	gotSession      uuid.UUID
	gotNotification *profile.Notification
}

func (f *fakeDevices) Register(_ context.Context, r device.Registration) (device.Device, bool, error) {
	f.gotRegistration = r
	return f.item, f.created, f.err
}

func (f *fakeDevices) Deactivate(_ context.Context, accountID, id uuid.UUID) error {
	f.gotAccount, f.gotID = accountID, id
	return f.err
}

func (f *fakeDevices) UpdateNotification(_ context.Context, accountID, id uuid.UUID, n profile.Notification) (device.Device, error) {
	f.gotAccount, f.gotID, f.gotNotification = accountID, id, &n
	if f.err != nil {
		return device.Device{}, f.err
	}
	updated := f.item
	updated.Notification = n
	return updated, nil
}

func (f *fakeDevices) SessionDevice(_ context.Context, accountID, sessionID uuid.UUID) (device.Device, error) {
	f.gotAccount, f.gotSession = accountID, sessionID
	if f.session == nil {
		return device.Device{}, device.ErrNotFound
	}
	return *f.session, nil
}

var (
	sampleDeviceID     = uuid.MustParse("0198a000-0000-7000-8000-000000000002")
	sampleInstallation = uuid.MustParse("0198a000-0000-4000-8000-000000000009")
)

const deviceTarget = "/v1/devices/0198a000-0000-7000-8000-000000000002"

// 알림 기기 API는 프로필이 필요 없으므로 Profiles를 두지 않습니다.
func deviceAPI(devices *fakeDevices) *httpapi.API {
	return &httpapi.API{Devices: devices}
}

func enabledAt(hour, minute int) profile.Notification {
	return profile.Notification{Status: profile.NotifyEnabled, Time: &profile.LocalTime{Hour: hour, Minute: minute}}
}

// 1.17.0 앱은 설치 id로 토큰 없이도 등록하고, 기기는 요청 세션에 묶이며, 응답에 이 기기 알림 설정이 옵니다(D157 ③).
func TestRegisterDevice_InstallationWithoutTokenIs201(t *testing.T) {
	devices := &fakeDevices{created: true, item: device.Device{
		ID: sampleDeviceID, InstallationID: sampleInstallation, Platform: device.PlatformIOS,
		Notification: profile.Notification{Status: profile.NotifyNotAsked},
	}}
	req, rec := sendRequest(t, deviceAPI(devices), http.MethodPost, "/v1/devices",
		`{"installationId":"`+sampleInstallation.String()+`","platform":"ios"}`)

	require.Equal(t, http.StatusCreated, rec.Code, rec.Body.String())
	expectFortuneContract(t, req, rec)
	assert.Equal(t, device.Registration{
		AccountID: fixedAccountID, SessionID: fixedSessionID, InstallationID: sampleInstallation, Platform: device.PlatformIOS,
	}, devices.gotRegistration)
	body := decodeMap(t, rec)
	assert.Equal(t, sampleDeviceID.String(), body["id"])
	assert.Equal(t, sampleInstallation.String(), body["installationId"])
	assert.Equal(t, map[string]any{"status": "not_asked"}, body["notification"])
}

// 1.17.0 전 앱은 토큰만 보냅니다. 설치 id 없는 기기는 응답에서 installationId를 뺍니다.
func TestRegisterDevice_LegacyTokenIs200(t *testing.T) {
	devices := &fakeDevices{item: device.Device{ID: sampleDeviceID, Platform: device.PlatformAndroid, Notification: enabledAt(7, 30)}}
	req, rec := sendRequest(t, deviceAPI(devices), http.MethodPost, "/v1/devices", `{"fcmToken":"token-1","platform":"android"}`)

	require.Equal(t, http.StatusOK, rec.Code, rec.Body.String())
	expectFortuneContract(t, req, rec)
	assert.Equal(t, "token-1", devices.gotRegistration.Token)
	assert.Equal(t, uuid.Nil, devices.gotRegistration.InstallationID)
	body := decodeMap(t, rec)
	assert.NotContains(t, body, "installationId")
	assert.Equal(t, map[string]any{"status": "enabled", "time": "07:30"}, body["notification"])
}

// installationId가 없으면 fcmToken은 필수입니다(400 request.invalid, /fcmToken required).
func TestRegisterDevice_TokenRequiredWithoutInstallationID(t *testing.T) {
	req, rec := sendRequest(t, deviceAPI(&fakeDevices{}), http.MethodPost, "/v1/devices", `{"platform":"ios"}`)

	require.Equal(t, http.StatusBadRequest, rec.Code, rec.Body.String())
	expectFortuneContract(t, req, rec)
	p := decodeProblem(t, rec)
	assert.Equal(t, "request.invalid", p.Code)
	require.Len(t, p.Errors, 1)
	assert.Equal(t, "/fcmToken", p.Errors[0].Field)
	assert.Equal(t, "required", p.Errors[0].Code)
}

// 기기 알림 고치기는 자기 기기의 설정을 통째로 바꾸고 기기를 돌려줍니다.
func TestUpdateDeviceNotification_Is200(t *testing.T) {
	devices := &fakeDevices{item: device.Device{ID: sampleDeviceID, InstallationID: sampleInstallation, Platform: device.PlatformIOS}}
	req, rec := sendRequest(t, deviceAPI(devices), http.MethodPut, deviceTarget+"/notification", `{"status":"enabled","time":"06:05"}`)

	require.Equal(t, http.StatusOK, rec.Code, rec.Body.String())
	expectFortuneContract(t, req, rec)
	assert.Equal(t, fixedAccountID, devices.gotAccount)
	assert.Equal(t, sampleDeviceID, devices.gotID)
	assert.Equal(t, enabledAt(6, 5), *devices.gotNotification)
	assert.Equal(t, map[string]any{"status": "enabled", "time": "06:05"}, decodeMap(t, rec)["notification"])
}

func TestUpdateDeviceNotification_NotFoundIs404(t *testing.T) {
	req, rec := sendRequest(t, deviceAPI(&fakeDevices{err: device.ErrNotFound}), http.MethodPut, deviceTarget+"/notification", `{"status":"disabled"}`)

	require.Equal(t, http.StatusNotFound, rec.Code, rec.Body.String())
	expectFortuneContract(t, req, rec)
	assert.Equal(t, "device.not_found", decodeProblem(t, rec).Code)
}

// 상태와 시각의 짝 위반은 저장소의 검증 오류가 422 request.inconsistent로 나갑니다.
func TestUpdateDeviceNotification_InconsistentIs422(t *testing.T) {
	err := profile.ValidateNotification(profile.Notification{Status: profile.NotifyDisabled, Time: &profile.LocalTime{Hour: 7}}, "")
	require.Error(t, err)
	req, rec := sendRequest(t, deviceAPI(&fakeDevices{err: err}), http.MethodPut, deviceTarget+"/notification", `{"status":"disabled","time":"07:00"}`)

	require.Equal(t, http.StatusUnprocessableEntity, rec.Code, rec.Body.String())
	expectFortuneContract(t, req, rec)
	p := decodeProblem(t, rec)
	assert.Equal(t, "request.inconsistent", p.Code)
	require.Len(t, p.Errors, 1)
	assert.Equal(t, "/time", p.Errors[0].Field)
	assert.Equal(t, "forbidden_by_status", p.Errors[0].Code)
}

func TestDeleteDevice_Is204(t *testing.T) {
	devices := &fakeDevices{}
	req, rec := sendRequest(t, deviceAPI(devices), http.MethodDelete, deviceTarget, "")

	require.Equal(t, http.StatusNoContent, rec.Code, rec.Body.String())
	expectFortuneContract(t, req, rec)
	assert.Equal(t, fixedAccountID, devices.gotAccount)
	assert.Equal(t, sampleDeviceID, devices.gotID)
}

func TestDeleteDevice_NotFoundIs404(t *testing.T) {
	req, rec := sendRequest(t, deviceAPI(&fakeDevices{err: device.ErrNotFound}), http.MethodDelete, deviceTarget, "")

	require.Equal(t, http.StatusNotFound, rec.Code, rec.Body.String())
	expectFortuneContract(t, req, rec)
	assert.Equal(t, "device.not_found", decodeProblem(t, rec).Code)
}

func TestDevices_NilServiceIs503(t *testing.T) {
	for _, tt := range []struct{ method, target, body string }{
		{http.MethodPost, "/v1/devices", `{"fcmToken":"token-1","platform":"ios"}`},
		{http.MethodPut, deviceTarget + "/notification", `{"status":"disabled"}`},
		{http.MethodDelete, deviceTarget, ""},
	} {
		req, rec := sendRequest(t, &httpapi.API{}, tt.method, tt.target, tt.body)

		require.Equal(t, http.StatusServiceUnavailable, rec.Code, rec.Body.String())
		expectFortuneContract(t, req, rec)
		assert.Equal(t, "service.unavailable", decodeProblem(t, rec).Code)
	}
}
