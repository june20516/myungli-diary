package report

import (
	"encoding/json"
	"sync"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/platform/clock/clocktest"
	"github.com/june20516/myungli-diary/server/internal/platform/dbtest"
	"github.com/june20516/myungli-diary/server/internal/profile"
)

var start = time.Date(2027, time.January, 10, 3, 0, 0, 0, time.UTC)

type fixture struct {
	pool  *pgxpool.Pool
	store *Store
	clk   *clocktest.Fake
	buyer uuid.UUID
}

func newFixture(t *testing.T) fixture {
	t.Helper()
	pool, clk := dbtest.New(t), clocktest.New(start)
	f := fixture{pool: pool, store: NewStore(pool, clk), clk: clk}
	f.buyer = f.newBuyer(t, "key-1")
	return f
}

func (f fixture) newBuyer(t *testing.T, key string) uuid.UUID {
	t.Helper()
	id, err := f.store.FindOrCreateBuyer(t.Context(), ChannelToss, key)
	require.NoError(t, err)
	return id
}

func (f fixture) grant(t *testing.T, orderID string) Ticket {
	t.Helper()
	ticket, err := f.store.GrantOrder(t.Context(), f.order(orderID))
	require.NoError(t, err)
	return ticket
}

func (f fixture) order(orderID string) Order {
	return Order{BuyerID: f.buyer, Channel: ChannelToss, OrderID: orderID, SKU: "sku-1", ContentID: NewYear2027}
}

func (f fixture) use(t *testing.T, ticket Ticket, name string) Report {
	t.Helper()
	report, created, err := f.store.UseTicket(t.Context(), f.buyer, ticket.ID, subject(name))
	require.NoError(t, err)
	require.True(t, created)
	return report
}

func (f fixture) count(t *testing.T, query string) int {
	t.Helper()
	var n int
	require.NoError(t, f.pool.QueryRow(t.Context(), query).Scan(&n))
	return n
}

func subject(name string) Subject {
	return Subject{Name: name, BornOn: time.Date(1990, time.May, 15, 0, 0, 0, 0, time.UTC), Birth: profile.Birth{
		Calendar: profile.CalendarSolar, Date: profile.LocalDate{Year: 1990, Month: 5, Day: 15},
		TimeStatus: profile.TimeKnown, Time: &profile.LocalTime{Hour: 9, Minute: 30},
		Gender: "female", Timezone: "Asia/Seoul", PlaceStatus: profile.PlaceNotAsked,
	}}
}

// concurrently는 fn을 n번 함께 부르고 결과를 모읍니다.
func concurrently[T any](n int, fn func() (T, error)) ([]T, []error) {
	results, errs := make([]T, n), make([]error, n)
	var wg sync.WaitGroup
	for i := range n {
		wg.Go(func() { results[i], errs[i] = fn() })
	}
	wg.Wait()
	return results, errs
}

func TestFindOrCreateBuyer_SameKeyIsSameBuyer(t *testing.T) {
	f := newFixture(t)
	assert.Equal(t, f.buyer, f.newBuyer(t, "key-1"))
	assert.NotEqual(t, f.buyer, f.newBuyer(t, "key-2"))
}

func TestGrantOrder_ConcurrentCallsMakeOneTicket(t *testing.T) {
	f := newFixture(t)
	tickets, errs := concurrently(10, func() (Ticket, error) { return f.store.GrantOrder(t.Context(), f.order("order-1")) })
	for i := range tickets {
		require.NoError(t, errs[i])
		assert.Equal(t, tickets[0], tickets[i])
	}
	assert.Equal(t, 1, f.count(t, "SELECT count(*) FROM content_tickets"))
}

func TestGrantOrder_OtherBuyerIsRejected(t *testing.T) {
	f := newFixture(t)
	f.grant(t, "order-1")
	order := f.order("order-1")
	order.BuyerID = f.newBuyer(t, "key-2")
	_, err := f.store.GrantOrder(t.Context(), order)
	require.ErrorIs(t, err, ErrOrderNotFound)
	assert.Equal(t, 1, f.count(t, "SELECT count(*) FROM content_tickets"))
}

func TestUseTicket_ConcurrentCallsReturnSameReport(t *testing.T) {
	f := newFixture(t)
	ticket := f.grant(t, "order-1")
	reports, errs := concurrently(5, func() (Report, error) {
		report, _, err := f.store.UseTicket(t.Context(), f.buyer, ticket.ID, subject("하루"))
		return report, err
	})
	for i := range reports {
		require.NoError(t, errs[i])
		assert.Equal(t, reports[0].Number, reports[i].Number)
	}
	assert.Equal(t, 1, f.count(t, "SELECT count(*) FROM content_reports"))

	again, created, err := f.store.UseTicket(t.Context(), f.buyer, ticket.ID, subject("다른 이름"))
	require.NoError(t, err)
	assert.False(t, created)
	assert.Equal(t, subject("하루"), again.Subject)

	left, err := f.store.ListUnusedTickets(t.Context(), f.buyer)
	require.NoError(t, err)
	assert.Empty(t, left)
}

func TestUseTicket_OtherBuyerIsRejected(t *testing.T) {
	f := newFixture(t)
	ticket := f.grant(t, "order-1")
	_, _, err := f.store.UseTicket(t.Context(), f.newBuyer(t, "key-2"), ticket.ID, subject("하루"))
	require.ErrorIs(t, err, ErrTicketNotFound)
}

func TestList_ManyReportsPerBuyer(t *testing.T) {
	f := newFixture(t)
	first := f.use(t, f.grant(t, "order-1"), "하루")
	f.clk.Advance(time.Minute)
	second := f.use(t, f.grant(t, "order-2"), "엄마")

	reports, err := f.store.List(t.Context(), f.buyer)
	require.NoError(t, err)
	require.Len(t, reports, 2)
	assert.Equal(t, []string{second.Number, first.Number}, []string{reports[0].Number, reports[1].Number})
	assert.Equal(t, subject("엄마"), reports[0].Subject)

	others, err := f.store.List(t.Context(), f.newBuyer(t, "key-2"))
	require.NoError(t, err)
	assert.Empty(t, others)
}

func TestGet_HidesOtherBuyersAndExpiredReports(t *testing.T) {
	f := newFixture(t)
	report := f.use(t, f.grant(t, "order-1"), "하루")
	_, err := f.store.Get(t.Context(), f.newBuyer(t, "key-2"), report.Number)
	require.ErrorIs(t, err, ErrReportNotFound)

	f.clk.Set(time.Date(2029, time.February, 3, 15, 0, 0, 0, time.UTC))
	_, err = f.store.Get(t.Context(), f.buyer, report.Number)
	require.ErrorIs(t, err, ErrReportNotFound)
}

func TestFinish_StoresBody(t *testing.T) {
	f := newFixture(t)
	report := f.use(t, f.grant(t, "order-1"), "하루")
	require.NoError(t, f.store.Finish(t.Context(), report, json.RawMessage(`{"year": 2027}`)))
	got, err := f.store.Get(t.Context(), f.buyer, report.Number)
	require.NoError(t, err)
	assert.Equal(t, StatusReady, got.Status)
	assert.JSONEq(t, `{"year": 2027}`, string(got.Body))
}

func TestRetry_FailedReportNeedsNoNewTicket(t *testing.T) {
	f := newFixture(t)
	report := f.use(t, f.grant(t, "order-1"), "하루")

	_, restarted, err := f.store.Retry(t.Context(), f.buyer, report.Number)
	require.NoError(t, err)
	assert.False(t, restarted, "만드는 중이면 다시 시작하지 않습니다")

	require.NoError(t, f.store.Finish(t.Context(), report, nil))
	f.clk.Advance(time.Second)
	again, restarted, err := f.store.Retry(t.Context(), f.buyer, report.Number)
	require.NoError(t, err)
	assert.True(t, restarted)
	assert.Equal(t, StatusMaking, again.Status)
	assert.Equal(t, report.Number, again.Number)

	// 처음 만들기가 뒤늦게 끝나도 다시 시작한 만들기를 덮지 않습니다.
	require.NoError(t, f.store.Finish(t.Context(), report, nil))
	got, err := f.store.Get(t.Context(), f.buyer, report.Number)
	require.NoError(t, err)
	assert.Equal(t, StatusMaking, got.Status)
}

func TestRetry_StalledReport(t *testing.T) {
	f := newFixture(t)
	report := f.use(t, f.grant(t, "order-1"), "하루")
	f.clk.Advance(StalledAfter + time.Second)

	got, err := f.store.Get(t.Context(), f.buyer, report.Number)
	require.NoError(t, err)
	assert.Equal(t, StatusFailed, got.Status)

	_, restarted, err := f.store.Retry(t.Context(), f.buyer, report.Number)
	require.NoError(t, err)
	assert.True(t, restarted)
}

func TestRefund_RevokesTicketAndClosesReport(t *testing.T) {
	f := newFixture(t)
	report := f.use(t, f.grant(t, "order-1"), "하루")
	require.NoError(t, f.store.Finish(t.Context(), report, json.RawMessage(`{}`)))
	unused := f.grant(t, "order-2")

	require.NoError(t, f.store.Refund(t.Context(), ChannelToss, "order-1"))
	require.NoError(t, f.store.Refund(t.Context(), ChannelToss, "order-2"))
	require.NoError(t, f.store.Refund(t.Context(), ChannelToss, "order-2"), "두 번 불러도 됩니다")

	got, err := f.store.Get(t.Context(), f.buyer, report.Number)
	require.NoError(t, err)
	assert.Equal(t, StatusRefunded, got.Status)
	assert.Empty(t, got.Body)
	assert.WithinDuration(t, f.clk.Now().Add(RefundedRetention), got.EraseAt, 0)

	_, _, err = f.store.UseTicket(t.Context(), f.buyer, unused.ID, subject("하루"))
	require.ErrorIs(t, err, ErrOrderRefunded)
	_, err = f.store.GrantOrder(t.Context(), f.order("order-2"))
	require.ErrorIs(t, err, ErrOrderRefunded)
}

func TestDelete_ErasesPersonalData(t *testing.T) {
	f := newFixture(t)
	ticket := f.grant(t, "order-1")
	report := f.use(t, ticket, "하루")
	require.NoError(t, f.store.Finish(t.Context(), report, json.RawMessage(`{}`)))
	require.ErrorIs(t, f.store.Delete(t.Context(), f.newBuyer(t, "key-2"), report.Number), ErrReportNotFound)

	require.NoError(t, f.store.Delete(t.Context(), f.buyer, report.Number))
	assert.Equal(t, 1, f.count(t, "SELECT count(*) FROM content_reports WHERE name IS NULL AND birth IS NULL AND solar_birth_date IS NULL AND body IS NULL"))
	require.ErrorIs(t, f.store.Delete(t.Context(), f.buyer, report.Number), ErrReportNotFound)

	_, _, err := f.store.UseTicket(t.Context(), f.buyer, ticket.ID, subject("하루"))
	require.ErrorIs(t, err, ErrReportNotFound, "쓴 티켓은 돌아오지 않습니다")
}

func TestNewNumber_Format(t *testing.T) {
	seen := map[string]bool{}
	for range 1000 {
		number, err := newNumber()
		require.NoError(t, err)
		assert.Regexp(t, `^[2-9A-HJ-KM-NP-Z]{12}$`, number)
		seen[number] = true
	}
	assert.Len(t, seen, 1000)
}

// 저장한 사주 정보는 2029년까지 읽어야 합니다. 이 글자가 바뀌면 이미 저장한 리포트를 읽지 못합니다.
func TestStoredBirth_FormatIsFixed(t *testing.T) {
	got, err := json.Marshal(subject("하루").Birth)
	require.NoError(t, err)
	assert.JSONEq(t, `{"Calendar":"solar","IsLeapMonth":false,"Date":{"Year":1990,"Month":5,"Day":15},
		"TimeStatus":"known","Time":{"Hour":9,"Minute":30},"Gender":"female","Timezone":"Asia/Seoul",
		"PlaceStatus":"not_asked","CityID":"","Longitude":null}`, string(got))
}
