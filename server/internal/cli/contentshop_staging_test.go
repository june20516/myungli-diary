//go:build staging

package cli

import (
	"fmt"
	"log/slog"
	"net/http"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/platform/config"
)

// staging 빌드는 토스 설정 없이 모의 사용자와 모의 주문으로 리포트까지 갑니다(AQ8 E1).
func TestContentShopFlow_MockTossReachesReport(t *testing.T) {
	env := newFlowEnvWith(t, func(deps *serverDeps) {
		deps.ContentShop = newContentShop(config.TossConfig{}, fakeContentEngine{}, deps.Clock, slog.New(slog.DiscardHandler))
		deps.ContentShop.Writer = &fakeWriter{}
	})
	token := env.buyer("mock.tester")
	order := func(outcome, buyer string) string {
		return fmt.Sprintf("mock.%s.%s.%d", outcome, buyer, env.clk.Now().Unix())
	}
	confirm := func(orderID string) flowResponse {
		return env.do(http.MethodPost, "/v1/content/orders", token, map[string]any{"orderId": orderID})
	}
	confirm(order("refunded", "tester")).requireProblem(t, http.StatusConflict, "order.refunded")
	confirm(order("failed", "tester")).requireProblem(t, http.StatusNotFound, "order.not_found")
	confirm(order("paid", "other")).requireProblem(t, http.StatusNotFound, "order.not_found")

	made := env.do(http.MethodPost, "/v1/content/reports", token, map[string]any{
		"ticketId": env.ticket(token, order("paid", "tester")), "name": "하늘", "birth": contentBirth("solar", 1990, 5, 15),
	})
	require.Equal(t, http.StatusCreated, made.status, "본문: %v", made.body)
	assert.Equal(t, "ready", made.body["status"])
}
