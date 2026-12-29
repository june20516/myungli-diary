//go:build staging

package toss

import (
	"context"
	"regexp"
	"strconv"
	"time"

	"github.com/june20516/myungli-diary/server/internal/platform/clock"
)

// staging에서 토스와 결제 없이 끝까지 눌러 볼 수 있게 하는 모의 사용자와 모의 주문입니다(AQ8, #1906).
// build tag staging에만 있어 prod 바이너리에는 없습니다. 상태를 저장하지 않고 id의 모양으로만 답합니다.
//
//   - 인증 코드: mock.<사용자>
//   - 주문 id:   mock.<결과>.<사용자>.<만든 때 unix 초>

// MockSKU는 모의 주문의 상품 id입니다.
const MockSKU = "mock.new-year-2027"

// mockSlowDelay는 결과가 slow인 주문이 처리 중에서 결제 완료로 바뀌기까지의 시간입니다.
const mockSlowDelay = 20 * time.Second

var (
	mockCodePattern  = regexp.MustCompile(`^mock\.([a-z0-9-]{1,40})$`)
	mockOrderPattern = regexp.MustCompile(`^mock\.(paid|pending|slow|refunded|failed)\.([a-z0-9-]{1,40})\.([0-9]{1,12})$`)
)

// upstream은 모의 id가 아닌 요청을 넘길 실제 연결입니다.
type upstream interface {
	ExchangeCode(ctx context.Context, code string) (string, error)
	OrderStatus(ctx context.Context, anonKey, orderID string) (OrderStatus, error)
}

// Mock은 모의 id에는 스스로 답하고, 나머지는 실제 연결에 넘깁니다.
type Mock struct {
	real upstream
	clk  clock.Clock
}

// NewMock은 모의 연결을 만듭니다. real이 nil이면 모의 id가 아닌 요청에는 ErrUnavailable로 답합니다.
func NewMock(real upstream, clk clock.Clock) *Mock {
	return &Mock{real: real, clk: clk}
}

// ExchangeCode는 모의 인증 코드를 그대로 식별키로 씁니다.
func (m *Mock) ExchangeCode(ctx context.Context, code string) (string, error) {
	if mockCodePattern.MatchString(code) {
		return code, nil
	}
	if m.real == nil {
		return "", ErrUnavailable
	}
	return m.real.ExchangeCode(ctx, code)
}

// OrderStatus는 모의 주문 id에 적힌 결과로 답합니다. 주문 id의 사용자가 묻는 사람과 다르면 남의 주문입니다.
func (m *Mock) OrderStatus(ctx context.Context, anonKey, orderID string) (OrderStatus, error) {
	order := mockOrderPattern.FindStringSubmatch(orderID)
	if order == nil {
		if m.real == nil {
			return OrderStatus{}, ErrUnavailable
		}
		return m.real.OrderStatus(ctx, anonKey, orderID)
	}
	outcome, buyer, createdAt := order[1], order[2], order[3]
	return OrderStatus{State: m.state(outcome, createdAt), SKU: MockSKU, PurchaserMatched: anonKey == "mock."+buyer}, nil
}

func (m *Mock) state(outcome, createdAt string) State {
	switch outcome {
	case "paid":
		return StatePaymentCompleted
	case "pending":
		return StateInProgress
	case "refunded":
		return StateRefunded
	case "slow":
		seconds, err := strconv.ParseInt(createdAt, 10, 64)
		if err == nil && !m.clk.Now().Before(time.Unix(seconds, 0).Add(mockSlowDelay)) {
			return StatePaymentCompleted
		}
		return StateInProgress
	default:
		return StateFailed
	}
}
