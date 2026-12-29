package cli

import (
	"log/slog"
	"net/http"
	"slices"

	"github.com/june20516/myungli-diary/server/internal/engine"
	"github.com/june20516/myungli-diary/server/internal/fortune"
	"github.com/june20516/myungli-diary/server/internal/httpapi"
	"github.com/june20516/myungli-diary/server/internal/platform/clock"
	"github.com/june20516/myungli-diary/server/internal/platform/config"
	"github.com/june20516/myungli-diary/server/internal/report"
	"github.com/june20516/myungli-diary/server/internal/toss"
)

// contentEngine은 캐시 없는 원국 계산(fortune)과 음력 변환(엔진 직접 호출)을 묶습니다.
type contentEngine struct {
	*fortune.Service
	*engine.Client
}

// contentShopParts는 콘텐츠 판매(D164)의 바깥 연결입니다. Toss가 nil이면 콘텐츠 operation은 503입니다.
type contentShopParts struct {
	Toss report.Toss
	// Products는 토스 상품 id(sku)에서 콘텐츠 id로 가는 표입니다.
	Products map[string]string
	// Origins는 콘텐츠 경로를 다른 주소에서 부를 수 있는 화면의 주소입니다.
	Origins []string
	// Engine은 사주 정보 확인에 쓰는 엔진입니다.
	Engine report.Engine
	// Writer는 리포트 본문을 만듭니다. 없으면 리포트 만들기만 503입니다.
	Writer report.Writer
}

// newContentShop은 설정으로 바깥 연결을 만들고 리포트 만들기를 붙입니다. 토스 설정이 없으면 Toss가 nil입니다(staging 빌드는 모의 연결이 대신함).
func newContentShop(cfg config.TossConfig, engine report.Engine, writer report.Writer, clk clock.Clock, logger *slog.Logger) contentShopParts {
	parts := contentShopParts{Products: cfg.Products, Origins: cfg.Origins, Engine: engine, Writer: writer}
	if cfg.Configured() {
		parts.Toss = toss.New(toss.BaseURL, cfg.Certificate, clk, logger)
	}
	return parts.withMockToss(clk)
}

// enable은 api에 콘텐츠 서비스를 켭니다.
func (p contentShopParts) enable(api *httpapi.API, tokens httpapi.BuyerTokenIssuer, limiter httpapi.Limiter, deps serverDeps) {
	if p.Toss == nil {
		return
	}
	api.ContentShop = report.NewService(report.Deps{
		Store: report.NewStore(deps.Pool, deps.Clock), Toss: p.Toss, Engine: p.Engine, Writer: p.Writer,
		Products: p.Products, Clock: deps.Clock, Logger: deps.Logger,
	})
	api.BuyerTokens = tokens
	api.BuyerLimiter = limiter
}

// allowOrigins는 허용한 주소에만 콘텐츠 경로의 CORS를 엽니다.
func (p contentShopParts) allowOrigins(next http.Handler) http.Handler {
	return httpapi.AllowContentOrigins(func(origin string) bool { return slices.Contains(p.Origins, origin) }, next)
}
