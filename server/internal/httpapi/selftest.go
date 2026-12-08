package httpapi

import (
	"context"
	"errors"

	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
	"github.com/june20516/myungli-diary/server/internal/httpapi/problem"
	"github.com/june20516/myungli-diary/server/internal/selftest"
)

// selfTestStatsCacheControl은 집계 응답을 CDN과 브라우저가 60초 동안 쥐게 하는 값입니다.
const selfTestStatsCacheControl = "public, max-age=60"

// SelfTestCounter는 셀프 테스트 참여 집계입니다. *selftest.Counter가 구현합니다.
type SelfTestCounter interface {
	Record(ctx context.Context, testID, resultID string) error
	Stats(ctx context.Context, testID string) (selftest.Stats, error)
}

var _ SelfTestCounter = (*selftest.Counter)(nil)

// RecordSelfTestParticipation은 셀프 테스트 참여를 기록합니다.
// testId와 resultId의 형식 검사는 요청 검증 미들웨어가 계약의 pattern으로 이미 마쳤습니다.
func (a *API) RecordSelfTestParticipation(ctx context.Context, request gen.RecordSelfTestParticipationRequestObject) (gen.RecordSelfTestParticipationResponseObject, error) {
	if a.SelfTests == nil {
		return nil, newError(problem.ServiceUnavailable, "Service unavailable")
	}
	if request.Body == nil {
		return nil, newError(problem.RequestInvalid, "Request body is required")
	}
	err := a.SelfTests.Record(ctx, request.TestId, request.Body.ResultId)
	switch {
	case err == nil:
		return gen.RecordSelfTestParticipation204Response{}, nil
	case errors.Is(err, selftest.ErrUnknownTest):
		return nil, newError(problem.SelfTestNotFound, "Self test not found")
	case errors.Is(err, selftest.ErrUnknownResult):
		return nil, newError(problem.RequestInvalid, "Unknown self test result")
	default:
		return nil, err
	}
}

// GetSelfTestStats는 셀프 테스트 참여 집계를 돌려줍니다. 읽기에는 IP 한도를 두지 않습니다.
func (a *API) GetSelfTestStats(ctx context.Context, request gen.GetSelfTestStatsRequestObject) (gen.GetSelfTestStatsResponseObject, error) {
	if a.SelfTests == nil {
		return nil, newError(problem.ServiceUnavailable, "Service unavailable")
	}
	stats, err := a.SelfTests.Stats(ctx, request.TestId)
	switch {
	case err == nil:
	case errors.Is(err, selftest.ErrUnknownTest):
		return nil, newError(problem.SelfTestNotFound, "Self test not found")
	default:
		// 스냅샷 없이 DB 읽기에 실패한 경우입니다.
		return nil, newError(problem.ServiceUnavailable, "Service unavailable")
	}
	results := make([]gen.SelfTestResultCount, len(stats.Results))
	for i, r := range stats.Results {
		results[i] = gen.SelfTestResultCount{Id: r.ID, Count: r.Count}
	}
	cacheControl := selfTestStatsCacheControl
	return gen.GetSelfTestStats200JSONResponse{
		Body: gen.SelfTestStats{
			Total:            stats.Total,
			DisplayThreshold: stats.DisplayThreshold,
			Results:          results,
		},
		Headers: gen.GetSelfTestStats200ResponseHeaders{CacheControl: &cacheControl},
	}, nil
}
