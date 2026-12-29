//go:build staging

package toss_test

import (
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/platform/clock/clocktest"
	"github.com/june20516/myungli-diary/server/internal/toss"
)

func TestMock_AnswersByID(t *testing.T) {
	start := time.Unix(1_800_000_000, 0)
	clk := clocktest.New(start)
	mock := toss.NewMock(nil, clk)

	key, err := mock.ExchangeCode(t.Context(), "mock.tester")
	require.NoError(t, err)

	for orderID, want := range map[string]toss.OrderStatus{
		"mock.paid.tester.1800000000":     {State: toss.StatePaymentCompleted, SKU: toss.MockSKU, PurchaserMatched: true},
		"mock.pending.tester.1800000000":  {State: toss.StateInProgress, SKU: toss.MockSKU, PurchaserMatched: true},
		"mock.slow.tester.1800000000":     {State: toss.StateInProgress, SKU: toss.MockSKU, PurchaserMatched: true},
		"mock.refunded.tester.1800000000": {State: toss.StateRefunded, SKU: toss.MockSKU, PurchaserMatched: true},
		"mock.failed.tester.1800000000":   {State: toss.StateFailed, SKU: toss.MockSKU, PurchaserMatched: true},
		"mock.paid.other.1800000000":      {State: toss.StatePaymentCompleted, SKU: toss.MockSKU, PurchaserMatched: false},
	} {
		got, err := mock.OrderStatus(t.Context(), key, orderID)
		require.NoError(t, err, orderID)
		assert.Equal(t, want, got, orderID)
	}

	clk.Advance(20 * time.Second)
	got, err := mock.OrderStatus(t.Context(), key, "mock.slow.tester.1800000000")
	require.NoError(t, err)
	assert.Equal(t, toss.StatePaymentCompleted, got.State)
}

func TestMock_OtherIDsNeedRealConnection(t *testing.T) {
	mock := toss.NewMock(nil, clocktest.New(time.Unix(0, 0)))
	_, err := mock.ExchangeCode(t.Context(), "real-code")
	require.ErrorIs(t, err, toss.ErrUnavailable)
	_, err = mock.OrderStatus(t.Context(), "key", "13c9a1ff-2baa-4495-bbfa-a0826ba8c7c0")
	require.ErrorIs(t, err, toss.ErrUnavailable)
}
