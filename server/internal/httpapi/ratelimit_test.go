package httpapi_test

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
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
)

// testHashKey는 한도 키 HMAC에 쓰는 시험용 키입니다.
var testHashKey = []byte("rate-limit-test-key-0123456789abcdef")

// fakeLimiter는 호출 키를 모으고 키마다 limit번째까지만 허용합니다.
type fakeLimiter struct {
	retryAfter time.Duration
	err        error
	keys       []string
	counts     map[string]int
}

func (f *fakeLimiter) Allow(_ context.Context, key string, limit int, _ time.Duration) (bool, time.Duration, error) {
	f.keys = append(f.keys, key)
	if f.err != nil {
		return false, 0, f.err
	}
	if f.counts == nil {
		f.counts = map[string]int{}
	}
	f.counts[key]++
	if f.counts[key] <= limit {
		return true, 0, nil
	}
	return false, f.retryAfter, nil
}

// defaultRateLimitRules는 시진 확인과 음력 변환만 분당 30회로 묶은 규칙입니다.
var defaultRateLimitRules = []httpapi.LimitRule{
	{Limit: 30, Window: time.Minute, Operations: []string{"getBirthHour", "convertLunarDate"}},
}

func newRateLimitHandler(t *testing.T, limiter httpapi.Limiter, verifier httpapi.AppCheckVerifier) (http.Handler, *bytes.Buffer) {
	t.Helper()
	return newRateLimitHandlerWith(t, limiter, verifier, defaultRateLimitRules...)
}

func newRateLimitHandlerWith(t *testing.T, limiter httpapi.Limiter, verifier httpapi.AppCheckVerifier, rules ...httpapi.LimitRule) (http.Handler, *bytes.Buffer) {
	t.Helper()
	spec, err := gen.GetSpec()
	require.NoError(t, err)
	deps, logs := newTestDeps()
	routes := httpapi.Routes{
		Spec:         spec,
		Validate:     httpapi.ValidateRequests(spec, deps.Logger),
		Authenticate: authenticateFixedAccount,
		AppCheck:     httpapi.RequireAppCheck(verifier, deps.Logger),
		RateLimit:    httpapi.RateLimit(limiter, testHashKey, rules...),
	}
	handler := httpapi.NewHandler(deps, func(mux *http.ServeMux) {
		httpapi.RegisterAPI(mux, httpapi.Unimplemented{}, deps, routes)
	})
	return handler, logs
}

func rateLimitedRequest(t *testing.T, forwardedFor string) *http.Request {
	t.Helper()
	req := birthHourRequest(t, validAppCheckToken)
	req.RemoteAddr = "10.0.0.1:4000"
	req.Header.Set("X-Forwarded-For", forwardedFor)
	return req
}

func TestRateLimit_Rejects31stWith429AndRetryAfter(t *testing.T) {
	limiter := &fakeLimiter{retryAfter: 12300 * time.Millisecond}
	handler, _ := newRateLimitHandler(t, limiter, &fakeAppCheck{})

	for i := 1; i <= 30; i++ {
		rec := serve(handler, rateLimitedRequest(t, "1.1.1.1, 203.0.113.7"))
		require.Equal(t, http.StatusNotImplemented, rec.Code, "%d번째 요청은 한도를 지나 핸들러까지 갑니다", i)
	}
	rec := serve(handler, rateLimitedRequest(t, "1.1.1.1, 203.0.113.7"))

	require.Equal(t, http.StatusTooManyRequests, rec.Code, "body = %s", rec.Body.String())
	assert.Equal(t, "rate_limited", decodeProblem(t, rec).Code)
	assert.Equal(t, "13", rec.Header().Get("Retry-After"), "12.3초는 올림해 13초")
}

func TestRateLimit_KeyIsOperationAndHMACOfClientIP(t *testing.T) {
	limiter := &fakeLimiter{}
	handler, logs := newRateLimitHandler(t, limiter, &fakeAppCheck{})

	serve(handler, rateLimitedRequest(t, "1.1.1.1, 203.0.113.7"))

	mac := hmac.New(sha256.New, testHashKey)
	mac.Write([]byte("203.0.113.7"))
	plainDigest := sha256.Sum256([]byte("203.0.113.7"))
	require.Len(t, limiter.keys, 1)
	assert.Equal(t, "getBirthHour:"+hex.EncodeToString(mac.Sum(nil)), limiter.keys[0])
	assert.NotContains(t, limiter.keys[0], "203.0.113.7")
	assert.NotContains(t, limiter.keys[0], hex.EncodeToString(plainDigest[:]), "salt 없는 SHA-256은 쓰지 않습니다")
	assert.NotContains(t, logs.String(), "203.0.113.7")

	// 같은 IP는 같은 키, 다른 IP는 다른 키입니다.
	serve(handler, rateLimitedRequest(t, "9.9.9.9, 203.0.113.7"))
	serve(handler, rateLimitedRequest(t, "9.9.9.9, 203.0.113.8"))
	assert.Equal(t, limiter.keys[0], limiter.keys[1])
	assert.NotEqual(t, limiter.keys[0], limiter.keys[2])
}

func TestRateLimit_RulesCountSeparately(t *testing.T) {
	limiter := &fakeLimiter{retryAfter: 5 * time.Second}
	handler, _ := newRateLimitHandlerWith(t, limiter, &fakeAppCheck{},
		httpapi.LimitRule{Limit: 30, Window: time.Minute, Operations: []string{"createPreview"}},
		httpapi.LimitRule{Limit: 60, Window: time.Minute, Operations: []string{"loginKakao"}},
	)
	loginRequest := func() *http.Request {
		req := httptest.NewRequestWithContext(t.Context(), http.MethodPost, "/v1/auth/kakao", strings.NewReader(`{"idToken":"t","nonce":"nonce-0123456789ab"}`))
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("X-Forwarded-For", "203.0.113.7")
		return req
	}

	for i := 1; i <= 60; i++ {
		rec := serve(handler, loginRequest())
		require.NotEqual(t, http.StatusTooManyRequests, rec.Code, "%d번째 로그인은 한도 안입니다", i)
	}
	rec := serve(handler, loginRequest())
	require.Equal(t, http.StatusTooManyRequests, rec.Code, "body = %s", rec.Body.String())
	assert.Equal(t, "rate_limited", decodeProblem(t, rec).Code)
	assert.Equal(t, "5", rec.Header().Get("Retry-After"))

	preview := httptest.NewRequestWithContext(t.Context(), http.MethodPost, "/v1/preview", strings.NewReader(`{}`))
	preview.Header.Set("Content-Type", "application/json")
	preview.Header.Set("X-Firebase-AppCheck", validAppCheckToken)
	preview.Header.Set("X-Forwarded-For", "203.0.113.7")
	rec = serve(handler, preview)
	assert.NotEqual(t, http.StatusTooManyRequests, rec.Code, "미리보기는 로그인과 따로 셉니다")
	assert.Regexp(t, `^createPreview:[0-9a-f]{64}$`, limiter.keys[len(limiter.keys)-1])
}

func TestRateLimit_DuplicateOperationPanics(t *testing.T) {
	assert.Panics(t, func() {
		httpapi.RateLimit(&fakeLimiter{}, testHashKey,
			httpapi.LimitRule{Limit: 30, Window: time.Minute, Operations: []string{"createPreview", "loginKakao"}},
			httpapi.LimitRule{Limit: 60, Window: time.Minute, Operations: []string{"loginKakao"}},
		)
	})
}

func TestRateLimit_NonTargetOperationPasses(t *testing.T) {
	limiter := &fakeLimiter{}
	handler, _ := newRateLimitHandler(t, limiter, &fakeAppCheck{})

	rec := serve(handler, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/v1/me", nil))

	assert.NotEqual(t, http.StatusTooManyRequests, rec.Code)
	assert.Empty(t, limiter.keys, "대상이 아닌 operation은 한도를 세지 않습니다")
}

func TestRateLimit_AppCheckFailureDoesNotUseLimit(t *testing.T) {
	limiter := &fakeLimiter{}
	handler, _ := newRateLimitHandler(t, limiter, &fakeAppCheck{})
	req := rateLimitedRequest(t, "203.0.113.7")
	req.Header.Set("X-Firebase-AppCheck", "other")

	rec := serve(handler, req)

	require.Equal(t, http.StatusUnauthorized, rec.Code)
	assert.Empty(t, limiter.keys)
}

func TestRateLimit_StoreErrorIs500(t *testing.T) {
	limiter := &fakeLimiter{err: errors.New("db down")}
	handler, logs := newRateLimitHandler(t, limiter, &fakeAppCheck{})

	rec := serve(handler, rateLimitedRequest(t, "203.0.113.7"))

	require.Equal(t, http.StatusInternalServerError, rec.Code, "body = %s", rec.Body.String())
	assert.Equal(t, "internal", decodeProblem(t, rec).Code)
	assert.NotContains(t, logs.String(), "203.0.113.7")
}

func TestRateLimit_IPv6SharesKeyWithinSlash64(t *testing.T) {
	limiter := &fakeLimiter{}
	handler, _ := newRateLimitHandler(t, limiter, &fakeAppCheck{})

	serve(handler, rateLimitedRequest(t, "2001:db8:1:2::1"))
	serve(handler, rateLimitedRequest(t, "2001:db8:1:2:ffff:ffff:ffff:ffff"))
	serve(handler, rateLimitedRequest(t, "2001:db8:1:3::1"))

	require.Len(t, limiter.keys, 3)
	assert.Equal(t, limiter.keys[0], limiter.keys[1], "같은 /64는 같은 키")
	assert.NotEqual(t, limiter.keys[0], limiter.keys[2], "다른 /64는 다른 키")
}

// Hosting을 거친 요청은 XFF 끝이 Hosting 대역이라 오른쪽 두 번째 값이 클라이언트이고, IPv6면 /64로 묶입니다.
func TestRateLimit_HostingForwardedIPv6SharesLimitWithinSlash64(t *testing.T) {
	limiter := &fakeLimiter{}
	handler, _ := newRateLimitHandler(t, limiter, &fakeAppCheck{})

	for i := 1; i <= 30; i++ {
		rec := serve(handler, rateLimitedRequest(t, "2001:db8:1:2::1, 66.249.66.1"))
		require.Equal(t, http.StatusNotImplemented, rec.Code, "%d번째 요청은 한도를 지나 핸들러까지 갑니다", i)
	}
	rec := serve(handler, rateLimitedRequest(t, "2001:db8:1:2::9, 66.249.66.1"))

	require.Equal(t, http.StatusTooManyRequests, rec.Code, "같은 /64의 다른 주소가 한도를 함께 씁니다, body = %s", rec.Body.String())
}

func TestRateLimit_DistinctIPv4MappedAddressesUseDistinctKeys(t *testing.T) {
	limiter := &fakeLimiter{}
	handler, _ := newRateLimitHandler(t, limiter, &fakeAppCheck{})

	serve(handler, rateLimitedRequest(t, "::ffff:1.2.3.4"))
	serve(handler, rateLimitedRequest(t, "::ffff:5.6.7.8"))

	require.Len(t, limiter.keys, 2)
	assert.NotEqual(t, limiter.keys[0], limiter.keys[1], "IPv4-mapped 주소는 /64로 묶지 않고 IPv4로 구분")
}
