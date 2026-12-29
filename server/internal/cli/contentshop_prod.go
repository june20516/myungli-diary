//go:build !staging

package cli

import "github.com/june20516/myungli-diary/server/internal/platform/clock"

// withMockToss는 prod 빌드에서 아무것도 바꾸지 않습니다. 모의 사용자와 모의 주문은 build tag staging에만 있습니다.
func (p contentShopParts) withMockToss(clock.Clock) contentShopParts { return p }
