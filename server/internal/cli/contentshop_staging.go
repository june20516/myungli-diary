//go:build staging

package cli

import (
	"maps"

	"github.com/june20516/myungli-diary/server/internal/platform/clock"
	"github.com/june20516/myungli-diary/server/internal/report"
	"github.com/june20516/myungli-diary/server/internal/toss"
)

// mockTossOrigins는 토스 밖에서 토스판을 눌러 보는 화면의 주소입니다(web #1919). 나머지는 web을 로컬에서 띄울 때의 주소입니다.
var mockTossOrigins = []string{"https://social.staging.myungli-diary.app", "http://127.0.0.1:47296", "http://127.0.0.1:47298"}

// withMockToss는 토스 인증서와 결제 없이 끝까지 눌러 볼 수 있게 모의 사용자와 모의 주문을 더합니다(AQ8 E1).
// 모의 id가 아닌 요청은 실제 토스 연결이 있으면 그리로 갑니다.
func (p contentShopParts) withMockToss(clk clock.Clock) contentShopParts {
	mock := toss.NewMock(nil, clk)
	if p.Toss != nil {
		mock = toss.NewMock(p.Toss, clk)
	}
	products := map[string]string{toss.MockSKU: report.NewYear2027}
	maps.Copy(products, p.Products)
	p.Toss = mock
	p.Products = products
	p.Origins = append(append([]string{}, p.Origins...), mockTossOrigins...)
	return p
}
