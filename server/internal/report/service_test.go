package report

import (
	"bytes"
	"context"
	"errors"
	"log/slog"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/toss"
)

type answer struct {
	status toss.OrderStatus
	err    error
}

// fakeToss는 정해 둔 답을 차례로 주고, 마지막 답을 되풀이합니다.
type fakeToss struct {
	answers []answer
	asked   int
}

func (f *fakeToss) ExchangeCode(_ context.Context, code string) (string, error) {
	if code == "bad" {
		return "", toss.ErrCodeInvalid
	}
	return "key-" + code, nil
}

func (f *fakeToss) OrderStatus(context.Context, string, string) (toss.OrderStatus, error) {
	got := f.answers[min(f.asked, len(f.answers)-1)]
	f.asked++
	return got.status, got.err
}

func paid(state toss.State) answer {
	return answer{status: toss.OrderStatus{State: state, SKU: "sku-1", PurchaserMatched: true}}
}

func newService(f fixture, answers ...answer) (*Service, *fakeToss, *bytes.Buffer) {
	fake, log := &fakeToss{answers: answers}, &bytes.Buffer{}
	service := NewService(Deps{
		Store: f.store, Toss: fake, Products: map[string]string{"sku-1": NewYear2027},
		Clock: f.clk, Logger: slog.New(slog.NewTextHandler(log, nil)),
	})
	service.wait = func(_ context.Context, d time.Duration) error {
		f.clk.Advance(d)
		return nil
	}
	return service, fake, log
}

func TestSignIn(t *testing.T) {
	f := newFixture(t)
	service, _, _ := newService(f)
	id, err := service.SignIn(t.Context(), "1")
	require.NoError(t, err)
	assert.Equal(t, f.buyer, id)
	_, err = service.SignIn(t.Context(), "bad")
	require.ErrorIs(t, err, toss.ErrCodeInvalid)
}

func TestConfirmOrder_ByTossState(t *testing.T) {
	stranger := paid(toss.StatePurchased)
	stranger.status.PurchaserMatched = false
	unknownProduct := paid(toss.StatePurchased)
	unknownProduct.status.SKU = "sku-unknown"
	unavailable := answer{err: toss.ErrUnavailable}

	f := newFixture(t)
	for name, tt := range map[string]struct {
		answers []answer
		want    error
	}{
		"결제 완료":         {[]answer{paid(toss.StatePaymentCompleted)}, nil},
		"주문 완료":         {[]answer{paid(toss.StatePurchased)}, nil},
		"처리 중이다가 결제 완료": {[]answer{paid(toss.StateInProgress), paid(toss.StatePaymentCompleted)}, nil},
		"답이 없다가 결제 완료":  {[]answer{unavailable, paid(toss.StatePurchased)}, nil},
		"계속 처리 중":       {[]answer{paid(toss.StateInProgress)}, ErrOrderPending},
		"계속 답이 없음":      {[]answer{unavailable}, toss.ErrUnavailable},
		"남의 주문":         {[]answer{stranger}, ErrOrderNotFound},
		"환불":            {[]answer{paid(toss.StateRefunded)}, ErrOrderRefunded},
		"결제 실패":         {[]answer{paid(toss.StateFailed)}, ErrOrderNotFound},
		"없는 주문":         {[]answer{{status: toss.OrderStatus{State: toss.StateNotFound}}}, ErrOrderNotFound},
		"다른 미니앱의 주문":    {[]answer{{status: toss.OrderStatus{State: toss.StateMiniappMismatch}}}, ErrOrderNotFound},
		"설정에 없는 상품":     {[]answer{unknownProduct}, toss.ErrUnavailable},
	} {
		t.Run(name, func(t *testing.T) {
			service, _, log := newService(f, tt.answers...)
			ticket, err := service.ConfirmOrder(t.Context(), f.buyer, name)
			require.ErrorIs(t, err, tt.want)
			if tt.want == nil {
				assert.Equal(t, NewYear2027, ticket.ContentID)
			}
			// 돈을 냈는데 지급하지 못했을 수 있는 경우는 운영자가 알아야 합니다.
			assert.Equal(t, errors.Is(tt.want, toss.ErrUnavailable), bytes.Contains(log.Bytes(), []byte("level=ERROR")))
		})
	}
	assert.Equal(t, 4, f.count(t, "SELECT count(*) FROM content_tickets"), "지급은 성공한 넷뿐입니다")
}

func TestConfirmOrder_GrantedOrderDoesNotAskAgain(t *testing.T) {
	f := newFixture(t)
	want := f.grant(t, "order-1")
	service, fake, _ := newService(f, answer{err: toss.ErrUnavailable})
	got, err := service.ConfirmOrder(t.Context(), f.buyer, "order-1")
	require.NoError(t, err)
	assert.Equal(t, want, got)
	assert.Zero(t, fake.asked)
}

func TestRefreshRefunds(t *testing.T) {
	f := newFixture(t)
	report := f.use(t, f.grant(t, "order-1"), "하루")

	service, fake, _ := newService(f, paid(toss.StateRefunded))
	require.NoError(t, service.RefreshRefunds(t.Context(), f.buyer))
	assert.Zero(t, fake.asked, "하루가 지나지 않은 주문은 묻지 않습니다")

	f.clk.Advance(25 * time.Hour)
	service, _, _ = newService(f, answer{err: toss.ErrUnavailable})
	require.NoError(t, service.RefreshRefunds(t.Context(), f.buyer))
	assertStatus(t, f, report, StatusFailed)

	service, fake, _ = newService(f, paid(toss.StatePurchased))
	require.NoError(t, service.RefreshRefunds(t.Context(), f.buyer))
	require.NoError(t, service.RefreshRefunds(t.Context(), f.buyer))
	assert.Equal(t, 1, fake.asked, "확인한 주문은 하루 동안 다시 묻지 않습니다")

	f.clk.Advance(25 * time.Hour)
	service, _, _ = newService(f, paid(toss.StateRefunded))
	require.NoError(t, service.RefreshRefunds(t.Context(), f.buyer))
	assertStatus(t, f, report, StatusRefunded)
}

func TestRefreshRefunds_SkipsOrderThatKeepsFailing(t *testing.T) {
	f := newFixture(t)
	f.grant(t, "order-1")
	f.clk.Advance(time.Minute)
	report := f.use(t, f.grant(t, "order-2"), "하루")
	f.clk.Advance(25 * time.Hour)

	service, fake, _ := newService(f, answer{err: toss.ErrUnavailable}, paid(toss.StateRefunded))
	require.NoError(t, service.RefreshRefunds(t.Context(), f.buyer))
	assert.Equal(t, 2, fake.asked)
	assertStatus(t, f, report, StatusRefunded)
}

func assertStatus(t *testing.T, f fixture, report Report, want Status) {
	t.Helper()
	got, err := f.store.Get(t.Context(), f.buyer, report.Number)
	require.NoError(t, err)
	assert.Equal(t, want, got.Status)
}
