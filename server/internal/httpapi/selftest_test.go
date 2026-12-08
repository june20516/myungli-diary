package httpapi_test

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/httpapi"
	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
	"github.com/june20516/myungli-diary/server/internal/selftest"
)

// fakeSelfTests는 호출을 기록하고 미리 정한 오류와 집계를 돌려줍니다.
type fakeSelfTests struct {
	recordErr error
	stats     selftest.Stats
	statsErr  error
	recorded  [][2]string
	statsCall int
}

func (f *fakeSelfTests) Record(_ context.Context, testID, resultID string) error {
	f.recorded = append(f.recorded, [2]string{testID, resultID})
	return f.recordErr
}

func (f *fakeSelfTests) Stats(context.Context, string) (selftest.Stats, error) {
	f.statsCall++
	return f.stats, f.statsErr
}

func selfTestRecordRequest(path, body string) *http.Request {
	req := httptest.NewRequestWithContext(context.Background(), http.MethodPost, path, strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	return req
}

func TestSelfTest_RecordReturns204(t *testing.T) {
	fake := &fakeSelfTests{}
	handler, _ := newHandlerAPI(t, &httpapi.API{SelfTests: fake})

	rec := serve(handler, selfTestRecordRequest("/v1/self-tests/hiking-test/participations", `{"resultId":"hiking"}`))

	require.Equal(t, http.StatusNoContent, rec.Code, "body = %s", rec.Body.String())
	assert.Empty(t, rec.Body.String())
	assert.Equal(t, [][2]string{{"hiking-test", "hiking"}}, fake.recorded)
}

func TestSelfTest_RecordUnknownTest404(t *testing.T) {
	handler, _ := newHandlerAPI(t, &httpapi.API{SelfTests: &fakeSelfTests{recordErr: selftest.ErrUnknownTest}})

	rec := serve(handler, selfTestRecordRequest("/v1/self-tests/nope/participations", `{"resultId":"hiking"}`))

	require.Equal(t, http.StatusNotFound, rec.Code, "body = %s", rec.Body.String())
	assert.Equal(t, "self_test.not_found", decodeProblem(t, rec).Code)
}

func TestSelfTest_RecordUnknownResult400(t *testing.T) {
	handler, _ := newHandlerAPI(t, &httpapi.API{SelfTests: &fakeSelfTests{recordErr: selftest.ErrUnknownResult}})

	rec := serve(handler, selfTestRecordRequest("/v1/self-tests/hiking-test/participations", `{"resultId":"nope"}`))

	require.Equal(t, http.StatusBadRequest, rec.Code, "body = %s", rec.Body.String())
	assert.Equal(t, "request.invalid", decodeProblem(t, rec).Code)
}

// 경로와 본문의 형식 검사는 요청 검증 미들웨어가 계약 pattern으로 하므로 핸들러(집계기)까지 가지 않습니다.
func TestSelfTest_MalformedIDsAre400BeforeHandler(t *testing.T) {
	longID := strings.Repeat("a", 65)
	cases := map[string]*http.Request{
		"대문자 testId":    selfTestRecordRequest("/v1/self-tests/New-Year/participations", `{"resultId":"hiking"}`),
		"65자 testId":    selfTestRecordRequest("/v1/self-tests/"+longID+"/participations", `{"resultId":"hiking"}`),
		"대문자 resultId":  selfTestRecordRequest("/v1/self-tests/hiking-test/participations", `{"resultId":"Hiking"}`),
		"65자 resultId":  selfTestRecordRequest("/v1/self-tests/hiking-test/participations", `{"resultId":"`+longID+`"}`),
		"통계 대문자 testId": httptest.NewRequestWithContext(context.Background(), http.MethodGet, "/v1/self-tests/New-Year/stats", nil),
		"통계 65자 testId": httptest.NewRequestWithContext(context.Background(), http.MethodGet, "/v1/self-tests/"+longID+"/stats", nil),
	}
	for name, req := range cases {
		t.Run(name, func(t *testing.T) {
			fake := &fakeSelfTests{}
			handler, _ := newHandlerAPI(t, &httpapi.API{SelfTests: fake})

			rec := serve(handler, req)

			require.Equal(t, http.StatusBadRequest, rec.Code, "body = %s", rec.Body.String())
			assert.Equal(t, "request.invalid", decodeProblem(t, rec).Code)
			assert.Empty(t, fake.recorded)
			assert.Zero(t, fake.statsCall)
		})
	}
}

func TestSelfTest_StatsShapeAndCache(t *testing.T) {
	fake := &fakeSelfTests{stats: selftest.Stats{
		Total:            6,
		DisplayThreshold: 1000,
		Results:          []selftest.ResultCount{{ID: "a", Count: 5}, {ID: "b", Count: 1}, {ID: "c", Count: 0}},
	}}
	handler, spec := newHandlerAPI(t, &httpapi.API{SelfTests: fake})
	req := httptest.NewRequestWithContext(context.Background(), http.MethodGet, "/v1/self-tests/hiking-test/stats", nil)

	rec := serve(handler, req)

	require.Equal(t, http.StatusOK, rec.Code, "body = %s", rec.Body.String())
	assert.Equal(t, "public, max-age=60", rec.Header().Get("Cache-Control"))
	assert.JSONEq(t, `{"total":6,"displayThreshold":1000,"results":[{"id":"a","count":5},{"id":"b","count":1},{"id":"c","count":0}]}`, rec.Body.String())
	expectContractResponse(t, spec, req, rec)
}

func TestSelfTest_StatsUnknown404(t *testing.T) {
	handler, _ := newHandlerAPI(t, &httpapi.API{SelfTests: &fakeSelfTests{statsErr: selftest.ErrUnknownTest}})

	rec := serve(handler, httptest.NewRequestWithContext(context.Background(), http.MethodGet, "/v1/self-tests/nope/stats", nil))

	require.Equal(t, http.StatusNotFound, rec.Code, "body = %s", rec.Body.String())
	assert.Equal(t, "self_test.not_found", decodeProblem(t, rec).Code)
}

func TestSelfTest_StatsError503(t *testing.T) {
	handler, _ := newHandlerAPI(t, &httpapi.API{SelfTests: &fakeSelfTests{statsErr: errors.New("db down")}})

	rec := serve(handler, httptest.NewRequestWithContext(context.Background(), http.MethodGet, "/v1/self-tests/hiking-test/stats", nil))

	require.Equal(t, http.StatusServiceUnavailable, rec.Code, "body = %s", rec.Body.String())
	assert.Equal(t, "service.unavailable", decodeProblem(t, rec).Code)
}

func TestSelfTest_NotAssembled503(t *testing.T) {
	handler, _ := newHandlerAPI(t, &httpapi.API{})
	requests := []*http.Request{
		selfTestRecordRequest("/v1/self-tests/hiking-test/participations", `{"resultId":"hiking"}`),
		httptest.NewRequestWithContext(context.Background(), http.MethodGet, "/v1/self-tests/hiking-test/stats", nil),
	}
	for _, req := range requests {
		rec := serve(handler, req)

		require.Equal(t, http.StatusServiceUnavailable, rec.Code, "body = %s", rec.Body.String())
		assert.Equal(t, "service.unavailable", decodeProblem(t, rec).Code)
	}
}

// 쓰기만 분당 10회 한도이고 읽기에는 한도가 없습니다. 한도는 허용 목록 검사보다 앞이라 모르는 테스트도 한도를 씁니다.
func TestSelfTest_RecordRateLimitedStatsNot(t *testing.T) {
	spec, err := gen.GetSpec()
	require.NoError(t, err)
	deps, _ := newTestDeps()
	fake := &fakeSelfTests{recordErr: selftest.ErrUnknownTest, stats: selftest.Stats{DisplayThreshold: 1000}}
	routes := httpapi.Routes{
		Spec:         spec,
		Validate:     httpapi.ValidateRequests(spec, deps.Logger),
		Authenticate: authenticateFixedAccount,
		AppCheck:     passAppCheck,
		RateLimit: httpapi.RateLimit(&fakeLimiter{retryAfter: time.Second}, testHashKey,
			httpapi.LimitRule{Limit: 10, Window: time.Minute, Operations: []string{"recordSelfTestParticipation"}}),
	}
	handler := httpapi.NewHandler(deps, func(mux *http.ServeMux) {
		httpapi.RegisterAPI(mux, &httpapi.API{SelfTests: fake, Logger: deps.Logger, AppLink: testAppLink(t)}, deps, routes)
	})
	newWrite := func() *http.Request {
		req := selfTestRecordRequest("/v1/self-tests/nope/participations", `{"resultId":"hiking"}`)
		req.RemoteAddr = "10.0.0.1:4000"
		return req
	}

	for i := 1; i <= 10; i++ {
		rec := serve(handler, newWrite())
		require.Equal(t, http.StatusNotFound, rec.Code, "%d번째 쓰기는 한도를 지나 핸들러까지 갑니다", i)
	}
	rec := serve(handler, newWrite())
	require.Equal(t, http.StatusTooManyRequests, rec.Code, "body = %s", rec.Body.String())
	assert.Equal(t, "rate_limited", decodeProblem(t, rec).Code)
	assert.Len(t, fake.recorded, 10)

	for i := 1; i <= 20; i++ {
		req := httptest.NewRequestWithContext(context.Background(), http.MethodGet, "/v1/self-tests/hiking-test/stats", nil)
		req.RemoteAddr = "10.0.0.1:4000"
		rec := serve(handler, req)
		require.Equal(t, http.StatusOK, rec.Code, "%d번째 읽기", i)
	}
}

// TestSelfTest_MalformedBodyIs400Malformed는 본문 형식 오류가 어떤 problem 코드로 나오는지 고정합니다.
// 형식 검사는 요청 검증 미들웨어가 하므로 집계기까지 가지 않습니다.
func TestSelfTest_MalformedBodyIs400Malformed(t *testing.T) {
	const path = "/v1/self-tests/hiking-test/participations"
	cases := []struct {
		name string
		req  *http.Request
		code string
	}{
		{"깨진 JSON", selfTestRecordRequest(path, `{"resultId":`), "request.malformed"},
		{"본문 없음", selfTestRecordRequest(path, ``), "request.invalid"},
		{"resultId 빠짐", selfTestRecordRequest(path, `{}`), "request.invalid"},
		{"문자열이 아닌 resultId", selfTestRecordRequest(path, `{"resultId":1}`), "request.invalid"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			fake := &fakeSelfTests{}
			handler, _ := newHandlerAPI(t, &httpapi.API{SelfTests: fake})

			rec := serve(handler, tc.req)

			require.Equal(t, http.StatusBadRequest, rec.Code, "body = %s", rec.Body.String())
			assert.Equal(t, tc.code, decodeProblem(t, rec).Code)
			assert.Empty(t, fake.recorded)
		})
	}
}
