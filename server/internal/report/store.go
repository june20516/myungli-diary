package report

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/june20516/myungli-diary/server/internal/platform/clock"
	"github.com/june20516/myungli-diary/server/internal/platform/postgres"
	"github.com/june20516/myungli-diary/server/internal/report/reportdb"
)

// Store는 PostgreSQL 주문, 티켓, 리포트 저장소입니다.
type Store struct {
	pool *pgxpool.Pool
	q    *reportdb.Queries
	clk  clock.Clock
}

// NewStore는 연결 풀 위에 저장소를 만듭니다.
func NewStore(pool *pgxpool.Pool, clk clock.Clock) *Store {
	return &Store{pool: pool, q: reportdb.New(pool), clk: clk}
}

// FindOrCreateBuyer는 산 곳의 식별키로 구매자를 찾고, 없으면 만듭니다.
func (s *Store) FindOrCreateBuyer(ctx context.Context, channel, externalKey string) (uuid.UUID, error) {
	id, err := s.q.UpsertBuyer(ctx, reportdb.UpsertBuyerParams{
		ID: uuid.Must(uuid.NewV7()), Channel: channel, ExternalKey: externalKey, Now: s.clk.Now(),
	})
	if err != nil {
		return uuid.Nil, fmt.Errorf("구매자 기록: %w", err)
	}
	return id, nil
}

// buyerKey는 구매자의 산 곳 식별키를 돌려줍니다.
func (s *Store) buyerKey(ctx context.Context, buyerID uuid.UUID) (string, error) {
	key, err := s.q.GetBuyerKey(ctx, buyerID)
	if err != nil {
		return "", fmt.Errorf("구매자 읽기: %w", err)
	}
	return key, nil
}

// FindTicketByOrder는 이미 지급한 주문의 티켓을 돌려줍니다.
// 지급한 적이 없거나 다른 구매자의 주문이면 ErrOrderNotFound, 환불된 주문이면 ErrOrderRefunded입니다.
func (s *Store) FindTicketByOrder(ctx context.Context, buyerID uuid.UUID, channel, orderID string) (Ticket, error) {
	return findTicketByOrder(ctx, s.q, buyerID, channel, orderID)
}

// GrantOrder는 확인한 주문을 기록하고 티켓 한 장을 줍니다. 같은 주문으로 다시 부르면 처음 준 티켓을 돌려줍니다.
func (s *Store) GrantOrder(ctx context.Context, order Order) (Ticket, error) {
	var ticket Ticket
	err := postgres.InTx(ctx, s.pool, func(tx pgx.Tx) error {
		q := s.q.WithTx(tx)
		now := s.clk.Now()
		orderID := uuid.Must(uuid.NewV7())
		inserted, err := q.InsertOrder(ctx, reportdb.InsertOrderParams{
			ID: orderID, Channel: order.Channel, ExternalID: order.OrderID, Sku: order.SKU,
			ContentID: order.ContentID, BuyerID: order.BuyerID, Now: now,
		})
		if err != nil {
			return fmt.Errorf("주문 기록: %w", err)
		}
		if inserted == 1 {
			err := q.InsertTicket(ctx, reportdb.InsertTicketParams{
				ID: uuid.Must(uuid.NewV7()), ContentID: order.ContentID, BuyerID: order.BuyerID, OrderID: orderID, Now: now,
			})
			if err != nil {
				return fmt.Errorf("티켓 기록: %w", err)
			}
		}
		ticket, err = findTicketByOrder(ctx, q, order.BuyerID, order.Channel, order.OrderID)
		return err
	})
	return ticket, err
}

func findTicketByOrder(ctx context.Context, q *reportdb.Queries, buyerID uuid.UUID, channel, orderID string) (Ticket, error) {
	order, err := q.GetOrder(ctx, reportdb.GetOrderParams{Channel: channel, ExternalID: orderID})
	if errors.Is(err, pgx.ErrNoRows) {
		return Ticket{}, ErrOrderNotFound
	}
	if err != nil {
		return Ticket{}, fmt.Errorf("주문 읽기: %w", err)
	}
	if order.BuyerID != buyerID {
		return Ticket{}, ErrOrderNotFound
	}
	if order.RefundedAt != nil {
		return Ticket{}, ErrOrderRefunded
	}
	row, err := q.GetTicketByOrder(ctx, order.ID)
	if err != nil {
		return Ticket{}, fmt.Errorf("티켓 읽기: %w", err)
	}
	return Ticket{ID: row.ID, ContentID: row.ContentID, CreatedAt: row.CreatedAt, ReportNumber: row.ReportNumber.String}, nil
}

// ListUnusedTickets는 아직 쓰지 않은 티켓을 얻은 순서대로 돌려줍니다.
func (s *Store) ListUnusedTickets(ctx context.Context, buyerID uuid.UUID) ([]Ticket, error) {
	rows, err := s.q.ListUnusedTickets(ctx, buyerID)
	if err != nil {
		return nil, fmt.Errorf("티켓 목록 읽기: %w", err)
	}
	tickets := make([]Ticket, len(rows))
	for i, row := range rows {
		tickets[i] = Ticket{ID: row.ID, ContentID: row.ContentID, CreatedAt: row.CreatedAt}
	}
	return tickets, nil
}

// UseTicket은 티켓을 쓰고 making 상태의 리포트를 만듭니다. created는 새로 만들었을 때만 참입니다.
// 이미 쓴 티켓이면 처음 만든 리포트를 그대로 돌려주고, 이번 subject는 쓰지 않습니다.
func (s *Store) UseTicket(ctx context.Context, buyerID, ticketID uuid.UUID, subject Subject) (report Report, created bool, err error) {
	birth, err := json.Marshal(subject.Birth)
	if err != nil {
		return Report{}, false, fmt.Errorf("사주 정보 변환: %w", err)
	}
	err = postgres.InTx(ctx, s.pool, func(tx pgx.Tx) error {
		created = false
		q := s.q.WithTx(tx)
		ticket, err := q.GetTicketForUpdate(ctx, reportdb.GetTicketForUpdateParams{ID: ticketID, BuyerID: buyerID})
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrTicketNotFound
		}
		if err != nil {
			return fmt.Errorf("티켓 읽기: %w", err)
		}
		if ticket.RevokedAt != nil {
			return ErrOrderRefunded
		}
		if ticket.UsedAt != nil {
			report, err = usedTicketReport(ctx, q, ticketID)
			return err
		}
		report, err = s.insertReport(ctx, q, ticket, subject, birth)
		created = err == nil
		return err
	})
	return report, created, err
}

func usedTicketReport(ctx context.Context, q *reportdb.Queries, ticketID uuid.UUID) (Report, error) {
	row, err := q.GetReportByTicket(ctx, ticketID)
	if err != nil {
		return Report{}, fmt.Errorf("티켓의 리포트 읽기: %w", err)
	}
	if row.ErasedAt != nil {
		return Report{}, ErrReportNotFound
	}
	return toReport(row)
}

func (s *Store) insertReport(ctx context.Context, q *reportdb.Queries, ticket reportdb.ContentTicket, subject Subject, birth []byte) (Report, error) {
	content, ok := Contents()[ticket.ContentID]
	if !ok {
		return Report{}, fmt.Errorf("모르는 콘텐츠 %q의 티켓입니다", ticket.ContentID)
	}
	number, err := newNumber()
	if err != nil {
		return Report{}, err
	}
	now := s.clk.Now()
	row, err := q.InsertReport(ctx, reportdb.InsertReportParams{
		ID: uuid.Must(uuid.NewV7()), Number: number, ContentID: ticket.ContentID, TicketID: ticket.ID,
		Name: pgtype.Text{String: subject.Name, Valid: true}, Birth: birth, SolarBirthDate: solarBirthDate(subject.BornOn), Now: now, EraseAt: content.EraseAt,
	})
	if err != nil {
		return Report{}, fmt.Errorf("리포트 기록: %w", err)
	}
	if err := q.InsertReportViewer(ctx, reportdb.InsertReportViewerParams{ReportID: row.ID, BuyerID: ticket.BuyerID}); err != nil {
		return Report{}, fmt.Errorf("리포트를 볼 사람 기록: %w", err)
	}
	if err := q.MarkTicketUsed(ctx, reportdb.MarkTicketUsedParams{ID: ticket.ID, Now: &now}); err != nil {
		return Report{}, fmt.Errorf("티켓 쓰기: %w", err)
	}
	return toReport(row)
}

// Finish는 만들기를 끝냅니다. body가 nil이면 failed, 있으면 ready입니다.
// 그 사이 지웠거나, 환불했거나, 다시 만들기 시작한 리포트는 바꾸지 않습니다.
func (s *Store) Finish(ctx context.Context, report Report, body json.RawMessage) error {
	status := StatusReady
	if body == nil {
		status = StatusFailed
	}
	_, err := s.q.FinishReport(ctx, reportdb.FinishReportParams{
		ID: report.ID, StartedAt: report.StartedAt, Status: string(status), Body: body,
	})
	if err != nil {
		return fmt.Errorf("리포트 완성 기록: %w", err)
	}
	return nil
}

// Retry는 실패한 리포트를 다시 making으로 바꿉니다. restarted는 이번 호출이 다시 시작했을 때만 참입니다.
// 실패하지 않은 리포트는 그대로 돌려줍니다.
func (s *Store) Retry(ctx context.Context, buyerID uuid.UUID, number string) (report Report, restarted bool, err error) {
	current, err := s.Get(ctx, buyerID, number)
	if err != nil || current.Status != StatusFailed {
		return current, false, err
	}
	now := s.clk.Now()
	row, err := s.q.RestartReport(ctx, reportdb.RestartReportParams{ID: current.ID, Now: now, StalledBefore: now.Add(-StalledAfter)})
	if errors.Is(err, pgx.ErrNoRows) {
		// 그 사이 다른 호출이 먼저 다시 시작했거나 지웠습니다.
		current, err = s.Get(ctx, buyerID, number)
		return current, false, err
	}
	if err != nil {
		return Report{}, false, fmt.Errorf("리포트 다시 만들기: %w", err)
	}
	report, err = toReport(row)
	return report, err == nil, err
}

// List는 구매자가 볼 수 있는 리포트를 최근 것부터 돌려줍니다.
func (s *Store) List(ctx context.Context, buyerID uuid.UUID) ([]Report, error) {
	rows, err := s.q.ListReports(ctx, reportdb.ListReportsParams{BuyerID: buyerID, Now: s.clk.Now()})
	if err != nil {
		return nil, fmt.Errorf("리포트 목록 읽기: %w", err)
	}
	reports := make([]Report, len(rows))
	for i, row := range rows {
		report, err := toReport(row)
		if err != nil {
			return nil, err
		}
		reports[i] = s.settled(report)
	}
	return reports, nil
}

// Get은 구매자가 볼 수 있는 리포트 하나를 본문과 함께 돌려줍니다.
func (s *Store) Get(ctx context.Context, buyerID uuid.UUID, number string) (Report, error) {
	row, err := s.q.GetReport(ctx, reportdb.GetReportParams{BuyerID: buyerID, Number: number, Now: s.clk.Now()})
	if errors.Is(err, pgx.ErrNoRows) {
		return Report{}, ErrReportNotFound
	}
	if err != nil {
		return Report{}, fmt.Errorf("리포트 읽기: %w", err)
	}
	report, err := toReport(row)
	return s.settled(report), err
}

// setBornOn은 태어난 날의 양력 날짜를 채웁니다.
func (s *Store) setBornOn(ctx context.Context, report Report, bornOn time.Time) error {
	err := s.q.SetSolarBirthDate(ctx, reportdb.SetSolarBirthDateParams{ID: report.ID, SolarBirthDate: solarBirthDate(bornOn)})
	if err != nil {
		return fmt.Errorf("양력 생일 기록: %w", err)
	}
	return nil
}

func solarBirthDate(bornOn time.Time) pgtype.Date {
	return pgtype.Date{Time: bornOn, Valid: !bornOn.IsZero()}
}

// settled는 만들다가 멈춘 리포트를 failed로 보입니다. 구매자가 다시 만들 수 있게 하려는 것입니다.
func (s *Store) settled(report Report) Report {
	if report.Status == StatusMaking && report.StartedAt.Before(s.clk.Now().Add(-StalledAfter)) {
		report.Status = StatusFailed
	}
	return report
}

// Delete는 리포트의 이름, 사주 정보, 본문을 지웁니다. 쓴 티켓은 돌아오지 않습니다.
func (s *Store) Delete(ctx context.Context, buyerID uuid.UUID, number string) error {
	now := s.clk.Now()
	erased, err := s.q.EraseReport(ctx, reportdb.EraseReportParams{BuyerID: buyerID, Number: number, Now: &now})
	if err != nil {
		return fmt.Errorf("리포트 지우기: %w", err)
	}
	if erased == 0 {
		return ErrReportNotFound
	}
	return nil
}

// Refund는 주문을 환불로 적고, 티켓을 거두고, 리포트를 닫습니다. 지급한 적이 없거나 이미 환불로 적은 주문이면 아무것도 하지 않습니다.
func (s *Store) Refund(ctx context.Context, channel, orderID string) error {
	return postgres.InTx(ctx, s.pool, func(tx pgx.Tx) error {
		q := s.q.WithTx(tx)
		now := s.clk.Now()
		id, err := q.RefundOrder(ctx, reportdb.RefundOrderParams{Channel: channel, ExternalID: orderID, Now: &now})
		if errors.Is(err, pgx.ErrNoRows) {
			return nil
		}
		if err != nil {
			return fmt.Errorf("환불 기록: %w", err)
		}
		// 티켓 행을 먼저 바꿔, 같은 티켓으로 리포트를 만드는 중인 트랜잭션이 끝난 뒤 그 리포트를 닫습니다.
		if err := q.RevokeTicketByOrder(ctx, reportdb.RevokeTicketByOrderParams{OrderID: id, Now: &now}); err != nil {
			return fmt.Errorf("티켓 거두기: %w", err)
		}
		if err := q.CloseReportByOrder(ctx, reportdb.CloseReportByOrderParams{OrderID: id, EraseAt: now.Add(RefundedRetention)}); err != nil {
			return fmt.Errorf("환불된 리포트 닫기: %w", err)
		}
		return nil
	})
}

// ordersToRecheck는 마지막 확인이 before보다 앞선, 환불되지 않은 주문 id를 돌려줍니다.
func (s *Store) ordersToRecheck(ctx context.Context, buyerID uuid.UUID, before time.Time) ([]string, error) {
	ids, err := s.q.ListOrdersToRecheck(ctx, reportdb.ListOrdersToRecheckParams{BuyerID: buyerID, CheckedBefore: before})
	if err != nil {
		return nil, fmt.Errorf("다시 확인할 주문 읽기: %w", err)
	}
	return ids, nil
}

// touchOrder는 산 곳에 주문을 확인한 시각을 적습니다.
func (s *Store) touchOrder(ctx context.Context, channel, orderID string) error {
	err := s.q.TouchOrder(ctx, reportdb.TouchOrderParams{Channel: channel, ExternalID: orderID, Now: s.clk.Now()})
	if err != nil {
		return fmt.Errorf("주문 확인 시각 기록: %w", err)
	}
	return nil
}

func toReport(row reportdb.ContentReport) (Report, error) {
	report := Report{
		ID: row.ID, Number: row.Number, ContentID: row.ContentID, Status: Status(row.Status),
		Subject: Subject{Name: row.Name.String, BornOn: row.SolarBirthDate.Time}, Body: row.Body,
		CreatedAt: row.CreatedAt, StartedAt: row.StartedAt, EraseAt: row.EraseAt,
	}
	if err := json.Unmarshal(row.Birth, &report.Subject.Birth); err != nil {
		return Report{}, fmt.Errorf("저장한 사주 정보 읽기: %w", err)
	}
	return report, nil
}
