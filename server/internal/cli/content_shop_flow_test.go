package cli

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"strings"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/gen/enginev1"
	"github.com/june20516/myungli-diary/server/internal/profile"
	"github.com/june20516/myungli-diary/server/internal/report"
	"github.com/june20516/myungli-diary/server/internal/toss"
)

const miniappOrigin = "https://app.apps.tossmini.example"

// fakeToss는 코드를 그대로 식별키로 쓰고, "paid-<식별키>" 주문만 그 사람의 결제로 답합니다.
type fakeToss struct{}

func (fakeToss) ExchangeCode(_ context.Context, code string) (string, error) {
	if code == "bad" {
		return "", toss.ErrCodeInvalid
	}
	return code, nil
}

func (fakeToss) OrderStatus(_ context.Context, anonKey, orderID string) (toss.OrderStatus, error) {
	owner, paid := strings.CutPrefix(orderID, "paid-")
	if !paid {
		return toss.OrderStatus{State: toss.StateNotFound}, nil
	}
	return toss.OrderStatus{State: toss.StatePaymentCompleted, SKU: "sku-1", PurchaserMatched: owner == anonKey}, nil
}

// fakeContentEngine은 모든 사주를 받아들이고, 음력 날짜를 한 달 뒤의 양력으로 바꿉니다.
type fakeContentEngine struct{}

func (fakeContentEngine) ChartUncached(context.Context, profile.Birth, profile.LocalDate) (*enginev1.ChartResponse, error) {
	return &enginev1.ChartResponse{}, nil
}

func (fakeContentEngine) ConvertLunarDate(_ context.Context, req *enginev1.LunarDateRequest) (*enginev1.LunarDateResponse, error) {
	d := req.GetDate()
	return &enginev1.LunarDateResponse{Solar: &enginev1.LocalDate{Year: d.GetYear(), Month: d.GetMonth() + 1, Day: d.GetDay()}}, nil
}

// fakeWriter는 이름이 "실패"면 만들지 못합니다.
type fakeWriter struct{ failing bool }

func (w *fakeWriter) Write(context.Context, report.WriteOrder) (json.RawMessage, error) {
	if w.failing {
		return nil, errors.New("원고 없음")
	}
	return json.RawMessage(`{"year": 2027, "theme": {"title": {"segments": [{"text": "새로 여는 "}, {"text": "해"}]}}, "calendar": {"days": [
		{"date": "2027-02-04", "luckLevel": "very_good"}, {"date": "2027-02-05", "luckLevel": "caution"}]}}`), nil
}

func newContentShopEnv(t *testing.T) (*flowEnv, *fakeWriter) {
	t.Helper()
	writer := &fakeWriter{}
	return newFlowEnvWith(t, func(deps *serverDeps) {
		deps.ContentShop = contentShopParts{
			Toss: fakeToss{}, Engine: fakeContentEngine{}, Writer: writer,
			Products: map[string]string{"sku-1": report.NewYear2027}, Origins: []string{miniappOrigin},
		}
	}), writer
}

func (e *flowEnv) buyer(code string) string {
	e.t.Helper()
	res := e.do(http.MethodPost, "/v1/content/toss/session", "", map[string]any{"code": code})
	require.Equal(e.t, http.StatusOK, res.status, "본문: %v", res.body)
	raw, ok := res.body["accessToken"].(string)
	require.True(e.t, ok)
	return raw
}

func contentBirth(calendar string, year, month, day int) map[string]any {
	return map[string]any{
		"calendar": calendar, "date": map[string]any{"year": year, "month": month, "day": day}, "isLeapMonth": false,
		"time": map[string]any{"status": "unknown"}, "gender": "female", "timezone": "Asia/Seoul",
		"place": map[string]any{"status": "not_asked"},
	}
}

func (e *flowEnv) ticket(token, orderID string) any {
	e.t.Helper()
	res := e.do(http.MethodPost, "/v1/content/orders", token, map[string]any{"orderId": orderID})
	require.Equal(e.t, http.StatusOK, res.status, "본문: %v", res.body)
	return res.body["id"]
}

func TestContentShopFlow_FromSessionToDelete(t *testing.T) {
	env, _ := newContentShopEnv(t)
	token := env.buyer("one")
	ticketID := env.ticket(token, "paid-one")
	assert.Equal(t, ticketID, env.ticket(token, "paid-one"), "같은 주문이면 같은 티켓입니다")

	tickets := env.do(http.MethodGet, "/v1/content/tickets", token, nil)
	assert.Len(t, tickets.body["items"], 1)

	input := map[string]any{"ticketId": ticketID, "name": "하늘", "birth": contentBirth("solar", 1990, 5, 15)}
	made := env.do(http.MethodPost, "/v1/content/reports", token, input)
	require.Equal(t, http.StatusCreated, made.status, "본문: %v", made.body)
	assert.Equal(t, "ready", made.body["status"])
	assert.Equal(t, "2029-02-04T00:00:00+09:00", inKST(t, made.body["expiresAt"]))
	assert.NotNil(t, made.body["newYear"])
	again := env.do(http.MethodPost, "/v1/content/reports", token, input)
	require.Equal(t, http.StatusOK, again.status)
	assert.Equal(t, made.body["number"], again.body["number"])

	path := "/v1/content/reports/" + made.body["number"].(string)
	list := env.do(http.MethodGet, "/v1/content/reports", token, nil)
	require.Len(t, list.body["items"], 1)
	line := list.body["items"].([]any)[0].(map[string]any)
	assert.Equal(t, input["name"], line["name"])
	assert.Equal(t, "vc", line["dayLevels"])
	assert.Equal(t, "새로 여는 해", line["title"], "앞서 만든 본문의 제목도 이어서 한 줄로 냅니다")
	assert.Equal(t, http.StatusOK, env.do(http.MethodGet, path, token, nil).status)
	env.do(http.MethodGet, path, env.buyer("two"), nil).requireProblem(t, http.StatusNotFound, "report.not_found")

	assert.Equal(t, http.StatusNoContent, env.do(http.MethodDelete, path, token, nil).status)
	env.do(http.MethodGet, path, token, nil).requireProblem(t, http.StatusNotFound, "report.not_found")
}

func inKST(t *testing.T, value any) string {
	t.Helper()
	at, err := time.Parse(time.RFC3339, value.(string))
	require.NoError(t, err)
	return at.In(time.FixedZone("KST", 9*60*60)).Format(time.RFC3339)
}

func TestContentShopFlow_RejectsOthersOrders(t *testing.T) {
	env, _ := newContentShopEnv(t)
	token := env.buyer("one")
	for _, orderID := range []string{"paid-two", "unknown"} {
		env.do(http.MethodPost, "/v1/content/orders", token, map[string]any{"orderId": orderID}).
			requireProblem(t, http.StatusNotFound, "order.not_found")
	}
	env.do(http.MethodPost, "/v1/content/toss/session", "", map[string]any{"code": "bad"}).
		requireProblem(t, http.StatusUnauthorized, "toss.code_invalid")
}

func TestContentShopFlow_ChecksSubjectBeforePayment(t *testing.T) {
	env, _ := newContentShopEnv(t)
	token := env.buyer("one")
	check := func(name string, birth map[string]any) flowResponse {
		return env.do(http.MethodPost, "/v1/content/reports/check", token, map[string]any{"name": name, "birth": birth})
	}
	// 시계는 2026-10-13 18:00(한국 시각)입니다.
	assert.Equal(t, http.StatusOK, check("하늘", contentBirth("solar", 2012, 10, 13)).status, "오늘 만 14세가 됩니다")
	assert.Equal(t, "1990-06-15", check("하늘", contentBirth("lunar", 1990, 5, 15)).body["solarBirthDate"], "음력은 양력으로 바꿔 답합니다")
	check("하늘", contentBirth("solar", 2012, 10, 14)).requireProblem(t, http.StatusUnprocessableEntity, "birth.too_young")
	check("하늘", contentBirth("lunar", 2012, 9, 14)).requireProblem(t, http.StatusUnprocessableEntity, "birth.too_young")
	check("하늘", contentBirth("solar", 1990, 2, 30)).requireProblem(t, http.StatusUnprocessableEntity, "date.invalid")
	check("🙂", contentBirth("solar", 1990, 5, 15)).requireProblem(t, http.StatusUnprocessableEntity, "name.emoji")

	// 거절된 만들기는 티켓을 쓰지 않습니다.
	ticketID := env.ticket(token, "paid-one")
	env.do(http.MethodPost, "/v1/content/reports", token, map[string]any{
		"ticketId": ticketID, "name": "하늘", "birth": contentBirth("solar", 2020, 1, 1),
	}).requireProblem(t, http.StatusUnprocessableEntity, "birth.too_young")
	assert.Len(t, env.do(http.MethodGet, "/v1/content/tickets", token, nil).body["items"], 1)
	assert.Empty(t, env.do(http.MethodGet, "/v1/content/reports", token, nil).body["items"])

	for range 40 {
		if check("하늘", contentBirth("solar", 1990, 5, 15)).status == http.StatusTooManyRequests {
			return
		}
	}
	t.Fatal("구매자별 요청 한도가 없습니다")
}

// 음력으로 산 리포트도 양력 생일을 내고, 그 값을 저장하기 전에 만든 리포트는 읽을 때 채웁니다.
func TestContentShopFlow_SolarBirthDate(t *testing.T) {
	env, _ := newContentShopEnv(t)
	token := env.buyer("one")
	made := env.do(http.MethodPost, "/v1/content/reports", token, map[string]any{
		"ticketId": env.ticket(token, "paid-one"), "name": "하늘", "birth": contentBirth("lunar", 1990, 5, 15),
	})
	require.Equal(t, http.StatusCreated, made.status, "본문: %v", made.body)
	assert.Equal(t, "1990-06-15", made.body["solarBirthDate"])

	_, err := env.pool.Exec(t.Context(), "UPDATE content_reports SET solar_birth_date = NULL")
	require.NoError(t, err)
	list := env.do(http.MethodGet, "/v1/content/reports", token, nil)
	assert.Equal(t, "1990-06-15", list.body["items"].([]any)[0].(map[string]any)["solarBirthDate"])
	var filled bool
	require.NoError(t, env.pool.QueryRow(t.Context(), "SELECT solar_birth_date = '1990-06-15' FROM content_reports").Scan(&filled))
	assert.True(t, filled)
}

func TestContentShopFlow_FailedReportIsRetriedWithoutTicket(t *testing.T) {
	env, writer := newContentShopEnv(t)
	token := env.buyer("one")
	writer.failing = true
	made := env.do(http.MethodPost, "/v1/content/reports", token, map[string]any{
		"ticketId": env.ticket(token, "paid-one"), "name": "하늘", "birth": contentBirth("solar", 1990, 5, 15),
	})
	require.Equal(t, http.StatusCreated, made.status, "본문: %v", made.body)
	assert.Equal(t, "failed", made.body["status"])

	writer.failing = false
	retried := env.do(http.MethodPost, "/v1/content/reports/"+made.body["number"].(string)+"/retry", token, nil)
	require.Equal(t, http.StatusOK, retried.status, "본문: %v", retried.body)
	assert.Equal(t, "ready", retried.body["status"])
}

func TestContentShopFlow_TokensAreNotInterchangeable(t *testing.T) {
	env, _ := newContentShopEnv(t)
	accountToken := env.loginAgreed(env.loginKakao("kakao-user-1"))
	env.do(http.MethodGet, "/v1/content/tickets", accountToken, nil).requireProblem(t, http.StatusUnauthorized, "auth.token_invalid")
	env.do(http.MethodGet, "/v1/me", env.buyer("one"), nil).requireProblem(t, http.StatusUnauthorized, "auth.token_invalid")
}

func TestContentShopFlow_OffWithoutToss(t *testing.T) {
	env := newFlowEnv(t)
	env.do(http.MethodPost, "/v1/content/toss/session", "", map[string]any{"code": "one"}).
		requireProblem(t, http.StatusServiceUnavailable, "service.unavailable")
}

func TestContentShopFlow_CORS(t *testing.T) {
	env, _ := newContentShopEnv(t)
	preflight := func(path, origin string) http.Header {
		req, err := http.NewRequestWithContext(t.Context(), http.MethodOptions, env.url+path, nil)
		require.NoError(t, err)
		req.Header.Set("Origin", origin)
		req.Header.Set("Access-Control-Request-Method", http.MethodPost)
		res, err := env.client.Do(req)
		require.NoError(t, err)
		require.NoError(t, res.Body.Close())
		return res.Header
	}
	allowed := preflight("/v1/content/orders", miniappOrigin)
	assert.Equal(t, miniappOrigin, allowed.Get("Access-Control-Allow-Origin"))
	assert.Equal(t, "Authorization, Content-Type", allowed.Get("Access-Control-Allow-Headers"))
	assert.Equal(t, miniappOrigin, preflight("/v1/cities", miniappOrigin).Get("Access-Control-Allow-Origin"))

	assert.Empty(t, preflight("/v1/content/orders", "https://other.example").Get("Access-Control-Allow-Origin"))
	assert.Empty(t, preflight("/v1/me", miniappOrigin).Get("Access-Control-Allow-Origin"))
}
