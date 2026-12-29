package toss

import (
	"bytes"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/tls"
	"crypto/x509"
	"io"
	"log/slog"
	"math/big"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/platform/clock/clocktest"
)

var now = time.Date(2027, time.January, 10, 0, 0, 0, 0, time.UTC)

func selfSigned(t *testing.T, notAfter time.Time) tls.Certificate {
	t.Helper()
	key, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	require.NoError(t, err)
	template := &x509.Certificate{SerialNumber: big.NewInt(1), NotBefore: now.AddDate(-1, 0, 0), NotAfter: notAfter}
	der, err := x509.CreateCertificate(rand.Reader, template, template, &key.PublicKey, key)
	require.NoError(t, err)
	leaf, err := x509.ParseCertificate(der)
	require.NoError(t, err)
	return tls.Certificate{Certificate: [][]byte{der}, PrivateKey: key, Leaf: leaf}
}

// serve는 클라이언트 인증서를 요구하는 가짜 토스와, 그것을 부르는 클라이언트를 만듭니다.
func serve(t *testing.T, handler http.HandlerFunc) *Client {
	t.Helper()
	server := httptest.NewUnstartedServer(handler)
	server.TLS = &tls.Config{MinVersion: tls.VersionTLS12, ClientAuth: tls.RequireAnyClientCert}
	server.StartTLS()
	t.Cleanup(server.Close)
	roots := x509.NewCertPool()
	roots.AddCert(server.Certificate())
	return newClient(server.URL, &tls.Config{
		MinVersion: tls.VersionTLS12, RootCAs: roots, Certificates: []tls.Certificate{selfSigned(t, now.AddDate(1, 0, 0))},
	})
}

func reply(status int, body string) http.HandlerFunc {
	return func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(status)
		_, _ = io.WriteString(w, body)
	}
}

func TestExchangeCode_SendsCertificateAndCode(t *testing.T) {
	client := serve(t, func(w http.ResponseWriter, r *http.Request) {
		body, _ := io.ReadAll(r.Body)
		assert.Len(t, r.TLS.PeerCertificates, 1)
		assert.Equal(t, http.MethodPost, r.Method)
		assert.Equal(t, "/api-partner/v1/apps-in-toss/users/anon-key/exchange", r.URL.Path)
		assert.JSONEq(t, `{"code":"code-1"}`, string(body))
		_, _ = io.WriteString(w, `{"resultType":"SUCCESS","success":{"anonKey":"key-1"}}`)
	})
	key, err := client.ExchangeCode(t.Context(), "code-1")
	require.NoError(t, err)
	assert.Equal(t, "key-1", key)
}

func TestOrderStatus_SendsBuyerKey(t *testing.T) {
	client := serve(t, func(w http.ResponseWriter, r *http.Request) {
		body, _ := io.ReadAll(r.Body)
		assert.Equal(t, "/api-partner/v1/apps-in-toss/order/get-order-status", r.URL.Path)
		assert.Equal(t, "key-1", r.Header.Get("x-anon-key"))
		assert.JSONEq(t, `{"orderId":"order-1"}`, string(body))
		_, _ = io.WriteString(w, `{"resultType":"SUCCESS","success":{"orderId":"order-1","sku":"sku-1","status":"PAYMENT_COMPLETED","purchaserMatched":true}}`)
	})
	got, err := client.OrderStatus(t.Context(), "key-1", "order-1")
	require.NoError(t, err)
	assert.Equal(t, OrderStatus{State: StatePaymentCompleted, SKU: "sku-1", PurchaserMatched: true}, got)
}

func TestOrderStatus_MissingPurchaserIsNotMatched(t *testing.T) {
	client := serve(t, reply(200, `{"resultType":"SUCCESS","success":{"status":"NOT_FOUND"}}`))
	got, err := client.OrderStatus(t.Context(), "key-1", "order-1")
	require.NoError(t, err)
	assert.Equal(t, OrderStatus{State: StateNotFound}, got)
}

// 결제됐는데 구매자를 알 수 없으면 남의 주문으로 보지 않습니다. 화면이 다시 결제하게 두지 않기 위해서입니다.
func TestOrderStatus_PaidWithoutPurchaserIsUnavailable(t *testing.T) {
	for _, state := range []State{StatePurchased, StatePaymentCompleted} {
		client := serve(t, reply(200, `{"resultType":"SUCCESS","success":{"status":"`+string(state)+`","sku":"sku-1"}}`))
		_, err := client.OrderStatus(t.Context(), "key-1", "order-1")
		require.ErrorIs(t, err, ErrUnavailable, state)
	}
}

func TestExchangeCode_InvalidCode(t *testing.T) {
	client := serve(t, reply(200, `{"resultType":"FAIL","error":{"errorCode":"4011","reason":"secret-code"}}`))
	_, err := client.ExchangeCode(t.Context(), "secret-code")
	require.ErrorIs(t, err, ErrCodeInvalid)
	assert.NotContains(t, err.Error(), "secret-code")
}

func TestOrderStatus_UnknownAnswersAreUnavailable(t *testing.T) {
	for name, handler := range map[string]http.HandlerFunc{
		"요청 한도":    reply(200, `{"resultType":"FAIL","error":{"errorCode":"4095","reason":"secret-key secret-order"}}`),
		"서버 오류":    reply(500, `{"resultType":"INTERNAL_ERROR"}`),
		"JSON이 아님": reply(502, `<html>secret-order</html>`),
		"토스 내부 오류": reply(200, `{"resultType":"SUCCESS","success":{"status":"ERROR"}}`),
		"모르는 상태":   reply(200, `{"resultType":"SUCCESS","success":{"status":"SOMETHING_NEW"}}`),
		"성공 값이 없음": reply(200, `{"resultType":"SUCCESS"}`),
		"너무 큰 응답":  reply(200, `{"resultType":"SUCCESS","pad":"`+string(bytes.Repeat([]byte("a"), maxResponseSize))+`"}`),
		"연결이 끊어짐":  func(http.ResponseWriter, *http.Request) { panic(http.ErrAbortHandler) },
	} {
		t.Run(name, func(t *testing.T) {
			_, err := serve(t, handler).OrderStatus(t.Context(), "secret-key", "secret-order")
			require.ErrorIs(t, err, ErrUnavailable)
			assert.NotContains(t, err.Error(), "secret")
		})
	}
}

func TestNew_WarnsBeforeCertificateExpires(t *testing.T) {
	for days, warns := range map[int]bool{29: true, 31: false} {
		var log bytes.Buffer
		New(BaseURL, selfSigned(t, now.AddDate(0, 0, days)), clocktest.New(now), slog.New(slog.NewTextHandler(&log, nil)))
		assert.Equal(t, warns, bytes.Contains(log.Bytes(), []byte("level=ERROR")), "만료 %d일 전", days)
	}
}
