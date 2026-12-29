// Package toss는 앱인토스 파트너 API(mTLS)를 부릅니다. 사용자 식별키 교환과 인앱결제 주문 조회만 있습니다(#1906).
// 인증 코드, 식별키, 주문 번호는 오류 문구와 로그에 남기지 않습니다.
package toss

import (
	"bytes"
	"context"
	"crypto/tls"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"time"

	"github.com/june20516/myungli-diary/server/internal/platform/clock"
)

// BaseURL은 앱인토스 파트너 API의 운영 주소입니다.
const BaseURL = "https://apps-in-toss-api.toss.im"

const (
	exchangePath    = "/api-partner/v1/apps-in-toss/users/anon-key/exchange"
	orderStatusPath = "/api-partner/v1/apps-in-toss/order/get-order-status"

	requestTimeout  = 3 * time.Second
	maxResponseSize = 64 << 10
	// certWarning은 클라이언트 인증서 만료를 알리기 시작하는 때입니다.
	certWarning = 30 * 24 * time.Hour

	errorCodeInvalidCode = "4011"
	resultSuccess        = "SUCCESS"
)

var (
	// ErrCodeInvalid는 인증 코드가 틀렸거나, 이미 썼거나, 만료됐다는 뜻입니다.
	ErrCodeInvalid = errors.New("토스 인증 코드가 유효하지 않습니다")
	// ErrUnavailable은 토스에 묻지 못했거나 답을 알 수 없다는 뜻입니다. 잠시 뒤 다시 하면 됩니다.
	ErrUnavailable = errors.New("토스의 답을 받지 못했습니다")
)

// State는 토스 주문의 상태입니다.
type State string

// 토스가 답하는 주문 상태입니다(공식 문서 2026-12-29 확인).
const (
	StatePurchased        State = "PURCHASED"
	StatePaymentCompleted State = "PAYMENT_COMPLETED"
	StateFailed           State = "FAILED"
	StateRefunded         State = "REFUNDED"
	StateInProgress       State = "ORDER_IN_PROGRESS"
	StateNotFound         State = "NOT_FOUND"
	StateMiniappMismatch  State = "MINIAPP_MISMATCH"
	// stateError는 토스 내부 오류입니다. 답을 모르는 것이므로 ErrUnavailable로 바꿉니다.
	stateError State = "ERROR"
)

// Paid는 결제가 끝난 주문인지 알려 줍니다.
func (s State) Paid() bool { return s == StatePurchased || s == StatePaymentCompleted }

// OrderStatus는 주문 조회 결과입니다.
type OrderStatus struct {
	State State
	SKU   string
	// PurchaserMatched는 물어본 식별키의 사용자가 구매자일 때만 참입니다. 결제되지 않은 주문에서 토스가 답하지 않으면 거짓입니다.
	PurchaserMatched bool
}

// Client는 앱인토스 파트너 API 클라이언트입니다.
type Client struct {
	baseURL string
	http    *http.Client
}

// New는 mTLS 인증서로 클라이언트를 만듭니다. 인증서 만료가 가까우면 Error 로그를 남깁니다.
func New(baseURL string, cert tls.Certificate, clk clock.Clock, logger *slog.Logger) *Client {
	if cert.Leaf != nil && cert.Leaf.NotAfter.Before(clk.Now().Add(certWarning)) {
		logger.Error("토스 mTLS 인증서 만료가 30일 안으로 다가왔습니다", "not_after", cert.Leaf.NotAfter)
	}
	return newClient(baseURL, &tls.Config{MinVersion: tls.VersionTLS12, Certificates: []tls.Certificate{cert}})
}

func newClient(baseURL string, tlsConfig *tls.Config) *Client {
	return &Client{baseURL: baseURL, http: &http.Client{
		Timeout:   requestTimeout,
		Transport: &http.Transport{TLSClientConfig: tlsConfig, ForceAttemptHTTP2: true, IdleConnTimeout: 90 * time.Second},
	}}
}

// ExchangeCode는 화면이 받은 인증 코드를 익명 사용자 식별키로 바꿉니다.
func (c *Client) ExchangeCode(ctx context.Context, code string) (string, error) {
	var success struct {
		AnonKey string `json:"anonKey"`
	}
	if err := c.post(ctx, exchangePath, "", map[string]string{"code": code}, &success); err != nil {
		return "", err
	}
	if success.AnonKey == "" {
		return "", fmt.Errorf("%w: 식별키가 비어 있습니다", ErrUnavailable)
	}
	return success.AnonKey, nil
}

// OrderStatus는 주문 상태와, 식별키의 사용자가 구매자인지를 묻습니다.
func (c *Client) OrderStatus(ctx context.Context, anonKey, orderID string) (OrderStatus, error) {
	var success struct {
		Status           State  `json:"status"`
		SKU              string `json:"sku"`
		PurchaserMatched *bool  `json:"purchaserMatched"`
	}
	if err := c.post(ctx, orderStatusPath, anonKey, map[string]string{"orderId": orderID}, &success); err != nil {
		return OrderStatus{}, err
	}
	switch success.Status {
	case StatePurchased, StatePaymentCompleted, StateFailed, StateRefunded, StateInProgress, StateNotFound, StateMiniappMismatch:
		return purchaserKnown(OrderStatus{State: success.Status, SKU: success.SKU}, success.PurchaserMatched)
	case stateError:
		return OrderStatus{}, fmt.Errorf("%w: 토스 내부 오류", ErrUnavailable)
	default:
		return OrderStatus{}, fmt.Errorf("%w: 모르는 주문 상태 %.40q", ErrUnavailable, string(success.Status))
	}
}

// purchaserKnown은 구매자가 맞는지를 상태에 더합니다. 결제된 주문인데 토스가 구매자를 알려 주지 않으면 ErrUnavailable입니다.
// 남의 주문으로 보면 돈을 낸 사람에게 주문이 없다고 답해 다시 결제하게 만들 수 있습니다.
func purchaserKnown(status OrderStatus, matched *bool) (OrderStatus, error) {
	if matched == nil && status.State.Paid() {
		return OrderStatus{}, fmt.Errorf("%w: 결제된 주문의 구매자를 알려 주지 않음", ErrUnavailable)
	}
	status.PurchaserMatched = matched != nil && *matched
	return status, nil
}

// post는 요청을 보내고 성공 값을 success에 담습니다. 토스는 HTTP 200으로도 실패를 주므로 resultType을 봅니다.
func (c *Client) post(ctx context.Context, path, anonKey string, body, success any) error {
	payload, err := json.Marshal(body)
	if err != nil {
		return fmt.Errorf("토스 요청 만들기: %w", err)
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+path, bytes.NewReader(payload))
	if err != nil {
		return fmt.Errorf("토스 요청 만들기: %w", err)
	}
	req.Header.Set("Content-Type", "application/json")
	if anonKey != "" {
		req.Header.Set("x-anon-key", anonKey)
	}
	resp, err := c.http.Do(req)
	if err != nil {
		return fmt.Errorf("%w: %w", ErrUnavailable, err)
	}
	defer func() { _ = resp.Body.Close() }()

	var envelope struct {
		ResultType string          `json:"resultType"`
		Success    json.RawMessage `json:"success"`
		Error      struct {
			ErrorCode string `json:"errorCode"`
		} `json:"error"`
	}
	if err := json.NewDecoder(io.LimitReader(resp.Body, maxResponseSize)).Decode(&envelope); err != nil {
		return fmt.Errorf("%w: HTTP %d, 읽을 수 없는 응답", ErrUnavailable, resp.StatusCode)
	}
	if envelope.Error.ErrorCode == errorCodeInvalidCode {
		return ErrCodeInvalid
	}
	if resp.StatusCode != http.StatusOK || envelope.ResultType != resultSuccess {
		return fmt.Errorf("%w: HTTP %d, 오류 코드 %.20q", ErrUnavailable, resp.StatusCode, envelope.Error.ErrorCode)
	}
	if err := json.Unmarshal(envelope.Success, success); err != nil {
		return fmt.Errorf("%w: 성공 응답의 모양이 다릅니다", ErrUnavailable)
	}
	return nil
}
