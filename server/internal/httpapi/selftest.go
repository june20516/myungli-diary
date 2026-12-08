package httpapi

import (
	"context"

	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
	"github.com/june20516/myungli-diary/server/internal/httpapi/problem"
)

// 셀프 테스트 허용 목록 조회와 집계기 연결 전의 자리입니다. 허용 목록이 비어 있을 때와 같이
// 모든 testId를 모르는 테스트로 보고 404 self_test.not_found를 돌려줍니다.

// RecordSelfTestParticipation은 셀프 테스트 참여를 기록합니다.
func (a *API) RecordSelfTestParticipation(context.Context, gen.RecordSelfTestParticipationRequestObject) (gen.RecordSelfTestParticipationResponseObject, error) {
	return nil, newError(problem.SelfTestNotFound, "Self test not found")
}

// GetSelfTestStats는 셀프 테스트 참여 집계를 돌려줍니다.
func (a *API) GetSelfTestStats(context.Context, gen.GetSelfTestStatsRequestObject) (gen.GetSelfTestStatsResponseObject, error) {
	return nil, newError(problem.SelfTestNotFound, "Self test not found")
}
