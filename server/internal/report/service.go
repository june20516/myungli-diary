package report

import (
	"context"
	"errors"
	"log/slog"
	"time"

	"github.com/google/uuid"

	"github.com/june20516/myungli-diary/server/internal/platform/clock"
	"github.com/june20516/myungli-diary/server/internal/toss"
)

const (
	// confirmTimeout은 주문 확인 전체의 상한입니다. 토스는 지급 콜백을 30초까지 기다립니다.
	confirmTimeout = 12 * time.Second
	// confirmAttempts와 confirmInterval은 처리 중이거나 답이 없는 주문을 다시 묻는 횟수와 간격입니다.
	confirmAttempts = 4
	confirmInterval = time.Second
	// refundCheckEvery는 지급한 주문이 환불됐는지 다시 묻는 간격입니다.
	refundCheckEvery = 24 * time.Hour
	// refundCheckTimeout은 목록을 열 때 환불 확인에 쓰는 전체 시간의 상한입니다.
	refundCheckTimeout = 3 * time.Second
)

// Toss는 토스에 사용자와 주문을 묻는 연결입니다. *toss.Client가 만족합니다.
type Toss interface {
	ExchangeCode(ctx context.Context, code string) (string, error)
	OrderStatus(ctx context.Context, anonKey, orderID string) (toss.OrderStatus, error)
}

// Service는 구매자를 확인하고, 주문을 확인해 티켓을 지급합니다.
type Service struct {
	store *Store
	toss  Toss
	// products는 토스 상품 id(sku)와 콘텐츠 id의 표입니다.
	products map[string]string
	clk      clock.Clock
	logger   *slog.Logger
	// wait는 다시 묻기 전에 기다립니다. 시험에서 바꿉니다.
	wait func(ctx context.Context, d time.Duration) error
}

// NewService는 저장소와 토스 연결로 서비스를 만듭니다.
func NewService(store *Store, tossClient Toss, products map[string]string, clk clock.Clock, logger *slog.Logger) *Service {
	return &Service{store: store, toss: tossClient, products: products, clk: clk, logger: logger, wait: sleep}
}

func sleep(ctx context.Context, d time.Duration) error {
	timer := time.NewTimer(d)
	defer timer.Stop()
	select {
	case <-ctx.Done():
		return ctx.Err()
	case <-timer.C:
		return nil
	}
}

// SignIn은 토스 인증 코드로 구매자를 찾거나 만듭니다.
// 코드가 틀리면 toss.ErrCodeInvalid, 토스가 답하지 않으면 toss.ErrUnavailable입니다.
func (s *Service) SignIn(ctx context.Context, code string) (uuid.UUID, error) {
	anonKey, err := s.toss.ExchangeCode(ctx, code)
	if err != nil {
		return uuid.Nil, err
	}
	return s.store.FindOrCreateBuyer(ctx, ChannelToss, anonKey)
}

// ConfirmOrder는 주문을 토스에서 확인하고 티켓을 줍니다. 이미 지급한 주문이면 토스에 묻지 않고 처음 티켓을 돌려줍니다.
// 오류는 ErrOrderNotFound, ErrOrderPending, ErrOrderRefunded, toss.ErrUnavailable입니다.
func (s *Service) ConfirmOrder(ctx context.Context, buyerID uuid.UUID, orderID string) (Ticket, error) {
	ticket, err := s.store.FindTicketByOrder(ctx, buyerID, ChannelToss, orderID)
	if !errors.Is(err, ErrOrderNotFound) {
		return ticket, err
	}
	anonKey, err := s.store.buyerKey(ctx, buyerID)
	if err != nil {
		return Ticket{}, err
	}
	status, err := s.settledStatus(ctx, anonKey, orderID)
	if err != nil {
		return Ticket{}, err
	}
	contentID, err := s.purchasedContent(ctx, status)
	if err != nil {
		return Ticket{}, err
	}
	return s.store.GrantOrder(ctx, Order{
		BuyerID: buyerID, Channel: ChannelToss, OrderID: orderID, SKU: status.SKU, ContentID: contentID,
	})
}

// settledStatus는 결제 처리가 끝난 주문 상태를 돌려줍니다. 처리 중이거나 토스가 답하지 않으면 짧게 다시 묻습니다.
func (s *Service) settledStatus(ctx context.Context, anonKey, orderID string) (toss.OrderStatus, error) {
	ctx, cancel := context.WithTimeout(ctx, confirmTimeout)
	defer cancel()
	var lastErr error
	for attempt := range confirmAttempts {
		if attempt > 0 && s.wait(ctx, confirmInterval) != nil {
			break
		}
		status, err := s.toss.OrderStatus(ctx, anonKey, orderID)
		if err == nil && status.State != toss.StateInProgress {
			return status, nil
		}
		lastErr = err
		if err == nil {
			lastErr = ErrOrderPending
		}
	}
	return toss.OrderStatus{}, lastErr
}

// purchasedContent는 이 구매자가 결제를 마친 주문의 콘텐츠 id를 돌려줍니다.
func (s *Service) purchasedContent(ctx context.Context, status toss.OrderStatus) (string, error) {
	if !status.PurchaserMatched {
		return "", ErrOrderNotFound
	}
	switch status.State {
	case toss.StatePurchased, toss.StatePaymentCompleted:
		contentID, ok := s.products[status.SKU]
		if !ok {
			s.logger.ErrorContext(ctx, "설정에 없는 토스 상품이 결제됐습니다", "sku", status.SKU)
			return "", ErrOrderNotFound
		}
		return contentID, nil
	case toss.StateRefunded:
		return "", ErrOrderRefunded
	default:
		return "", ErrOrderNotFound
	}
}

// RefreshRefunds는 마지막 확인에서 하루가 지난 주문을 토스에 다시 묻고, 환불됐으면 티켓과 리포트를 닫습니다.
// 토스에 묻지 못한 주문은 그대로 둡니다. 다음에 목록을 열 때 다시 묻습니다.
func (s *Service) RefreshRefunds(ctx context.Context, buyerID uuid.UUID) error {
	orderIDs, err := s.store.ordersToRecheck(ctx, buyerID, s.clk.Now().Add(-refundCheckEvery))
	if err != nil || len(orderIDs) == 0 {
		return err
	}
	anonKey, err := s.store.buyerKey(ctx, buyerID)
	if err != nil {
		return err
	}
	askCtx, cancel := context.WithTimeout(ctx, refundCheckTimeout)
	defer cancel()
	for _, orderID := range orderIDs {
		status, err := s.toss.OrderStatus(askCtx, anonKey, orderID)
		if err != nil {
			s.logger.WarnContext(ctx, "환불 확인을 건너뜁니다", "error", err)
			return nil
		}
		if err := s.recordRecheck(ctx, orderID, status.State); err != nil {
			return err
		}
	}
	return nil
}

func (s *Service) recordRecheck(ctx context.Context, orderID string, state toss.State) error {
	if state == toss.StateRefunded {
		return s.store.Refund(ctx, ChannelToss, orderID)
	}
	return s.store.touchOrder(ctx, ChannelToss, orderID)
}
