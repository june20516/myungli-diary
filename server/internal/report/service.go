package report

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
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
	// writeTimeout은 리포트 한 편을 만드는 시간의 상한입니다. StalledAfter보다 짧아야 합니다.
	writeTimeout = 60 * time.Second
)

// Toss는 토스에 사용자와 주문을 묻는 연결입니다. *toss.Client가 만족합니다.
type Toss interface {
	ExchangeCode(ctx context.Context, code string) (string, error)
	OrderStatus(ctx context.Context, anonKey, orderID string) (toss.OrderStatus, error)
}

// Writer는 리포트 본문을 만듭니다.
type Writer interface {
	Write(ctx context.Context, order WriteOrder) (json.RawMessage, error)
}

// WriteOrder는 만들 리포트 한 편입니다.
type WriteOrder struct {
	ContentID string
	Subject   Subject
	// BornOn은 태어난 날의 양력 날짜입니다.
	BornOn time.Time
	// MadeOn은 만드는 때입니다. 특별한 날은 이날부터 고릅니다.
	MadeOn time.Time
}

// ErrNoWriter는 리포트를 만드는 부분이 조립되지 않은 server라는 뜻입니다.
var ErrNoWriter = errors.New("리포트를 만들 수 없는 server입니다")

// Service는 구매자와 주문을 확인하고, 티켓으로 리포트를 만듭니다.
type Service struct {
	store  *Store
	toss   Toss
	engine Engine
	writer Writer
	// products는 토스 상품 id(sku)와 콘텐츠 id의 표입니다.
	products map[string]string
	clk      clock.Clock
	logger   *slog.Logger
	// wait는 다시 묻기 전에 기다립니다. 시험에서 바꿉니다.
	wait func(ctx context.Context, d time.Duration) error
}

// Deps는 Service의 의존성입니다.
type Deps struct {
	Store  *Store
	Toss   Toss
	Engine Engine
	// Writer가 없으면 티켓을 쓰지 않고 ErrNoWriter로 답합니다.
	Writer Writer
	// Products는 토스 상품 id(sku)에서 콘텐츠 id로 가는 표입니다.
	Products map[string]string
	Clock    clock.Clock
	Logger   *slog.Logger
}

// NewService는 서비스를 만듭니다.
func NewService(d Deps) *Service {
	return &Service{
		store: d.Store, toss: d.Toss, engine: d.Engine, writer: d.Writer,
		products: d.Products, clk: d.Clock, logger: d.Logger, wait: sleep,
	}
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
	if !errors.Is(lastErr, ErrOrderPending) {
		s.logger.ErrorContext(ctx, "주문을 토스에서 확인하지 못했습니다", "error", lastErr)
	}
	return toss.OrderStatus{}, lastErr
}

// purchasedContent는 이 구매자가 결제를 마친 주문의 콘텐츠 id를 돌려줍니다.
// 결제됐는데 설정에 없는 상품이면 우리 설정이 빠진 것이므로 주문이 없다고 하지 않고 toss.ErrUnavailable로 답합니다.
func (s *Service) purchasedContent(ctx context.Context, status toss.OrderStatus) (string, error) {
	if !status.PurchaserMatched {
		return "", ErrOrderNotFound
	}
	switch status.State {
	case toss.StatePurchased, toss.StatePaymentCompleted:
		contentID, ok := s.products[status.SKU]
		if !ok {
			s.logger.ErrorContext(ctx, "설정에 없는 토스 상품이 결제됐습니다", "sku", status.SKU)
			return "", fmt.Errorf("%w: 설정에 없는 상품", toss.ErrUnavailable)
		}
		return contentID, nil
	case toss.StateRefunded:
		return "", ErrOrderRefunded
	default:
		return "", ErrOrderNotFound
	}
}

// RefreshRefunds는 마지막 확인에서 하루가 지난 주문을 토스에 다시 묻고, 환불됐으면 티켓과 리포트를 닫습니다.
// 토스에 묻지 못한 주문은 건너뛰고 나머지를 이어 묻습니다. 다음에 목록을 열 때 다시 묻습니다.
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
		if askCtx.Err() != nil {
			return nil
		}
		status, err := s.toss.OrderStatus(askCtx, anonKey, orderID)
		if err != nil {
			s.logger.WarnContext(ctx, "환불 확인을 건너뜁니다", "error", err)
			continue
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

// Tickets는 아직 쓰지 않은 티켓입니다.
func (s *Service) Tickets(ctx context.Context, buyerID uuid.UUID) ([]Ticket, error) {
	return s.store.ListUnusedTickets(ctx, buyerID)
}

// Reports는 환불을 확인한 뒤 구매자가 볼 수 있는 리포트를 돌려줍니다.
func (s *Service) Reports(ctx context.Context, buyerID uuid.UUID) ([]Report, error) {
	if err := s.RefreshRefunds(ctx, buyerID); err != nil {
		return nil, err
	}
	reports, err := s.store.List(ctx, buyerID)
	if err != nil {
		return nil, err
	}
	for i := range reports {
		reports[i] = s.withBornOn(ctx, reports[i])
	}
	return reports, nil
}

// Report는 리포트 하나를 본문과 함께 돌려줍니다.
func (s *Service) Report(ctx context.Context, buyerID uuid.UUID, number string) (Report, error) {
	report, err := s.store.Get(ctx, buyerID, number)
	if err != nil {
		return Report{}, err
	}
	return s.withBornOn(ctx, report), nil
}

// withBornOn은 양력 생일을 저장하기 전에 만든 리포트에 그 값을 채웁니다.
// 같은 생일을 알아보는 데만 쓰는 값이라, 채우지 못해도 리포트는 그대로 보입니다.
func (s *Service) withBornOn(ctx context.Context, report Report) Report {
	if !report.Subject.BornOn.IsZero() {
		return report
	}
	bornOn, err := s.solarBirthday(ctx, report.Subject.Birth)
	if err == nil {
		err = s.store.setBornOn(ctx, report, bornOn)
	}
	if err != nil {
		s.logger.WarnContext(ctx, "리포트의 양력 생일을 채우지 못했습니다", "number", report.Number, "error", err)
		return report
	}
	report.Subject.BornOn = bornOn
	return report
}

// Delete는 리포트의 개인정보와 본문을 지웁니다.
func (s *Service) Delete(ctx context.Context, buyerID uuid.UUID, number string) error {
	return s.store.Delete(ctx, buyerID, number)
}

// Create는 티켓 한 장으로 리포트를 만듭니다. created는 이번에 만들었을 때만 참입니다.
// 만들기에 실패해도 오류가 아니라 failed 리포트를 돌려줍니다. 티켓 없이 Retry로 다시 만들 수 있습니다.
func (s *Service) Create(ctx context.Context, buyerID, ticketID uuid.UUID, subject Subject) (report Report, created bool, err error) {
	if s.writer == nil {
		return Report{}, false, ErrNoWriter
	}
	subject, err = s.CheckSubject(ctx, subject)
	if err != nil {
		return Report{}, false, err
	}
	report, created, err = s.store.UseTicket(ctx, buyerID, ticketID, subject)
	if err != nil {
		return Report{}, false, err
	}
	if created {
		err = s.write(ctx, report)
	}
	if err != nil {
		return Report{}, false, err
	}
	report, err = s.store.Get(ctx, buyerID, report.Number)
	return report, created, err
}

// Retry는 실패한 리포트를 다시 만듭니다. 실패하지 않은 리포트는 그대로 돌려줍니다.
func (s *Service) Retry(ctx context.Context, buyerID uuid.UUID, number string) (Report, error) {
	if s.writer == nil {
		return Report{}, ErrNoWriter
	}
	report, restarted, err := s.store.Retry(ctx, buyerID, number)
	if err != nil || !restarted {
		return report, err
	}
	if err := s.write(ctx, report); err != nil {
		return Report{}, err
	}
	return s.store.Get(ctx, buyerID, number)
}

// write는 본문을 만들어 저장합니다. 화면이 연결을 끊어도 끝까지 만들어 둡니다.
// Cloud Run은 응답 뒤의 CPU를 보장하지 않으므로 응답 뒤로 미루지 않고 요청 안에서 만듭니다.
func (s *Service) write(ctx context.Context, report Report) error {
	ctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), writeTimeout)
	defer cancel()
	body, err := s.body(ctx, report)
	if err != nil {
		s.logger.ErrorContext(ctx, "리포트를 만들지 못했습니다", "number", report.Number, "error", err)
		body = nil
	}
	// 만드는 시간이 다 됐어도 실패는 적어야 하므로 시간 상한이 없는 ctx로 적습니다.
	return s.store.Finish(context.WithoutCancel(ctx), report, body)
}

func (s *Service) body(ctx context.Context, report Report) (json.RawMessage, error) {
	bornOn, err := s.solarBirthday(ctx, report.Subject.Birth)
	if err != nil {
		return nil, err
	}
	return s.writer.Write(ctx, WriteOrder{
		ContentID: report.ContentID, Subject: report.Subject, BornOn: bornOn, MadeOn: report.StartedAt,
	})
}
