//go:build !staging

package cli

import (
	"log/slog"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"

	"github.com/june20516/myungli-diary/server/internal/platform/clock/clocktest"
	"github.com/june20516/myungli-diary/server/internal/platform/config"
)

// prod 빌드는 토스 설정이 없으면 콘텐츠 판매가 꺼지고, 모의 사용자, 모의 상품, 시험 주소가 없습니다(AQ8 E9).
func TestNewContentShop_ProdHasNoMock(t *testing.T) {
	parts := newContentShop(config.TossConfig{}, fakeContentEngine{}, &fakeWriter{}, clocktest.New(time.Now()), slog.New(slog.DiscardHandler))
	assert.Nil(t, parts.Toss)
	assert.Empty(t, parts.Products)
	assert.Empty(t, parts.Origins)
}
