package httpapi

import (
	"context"
	"errors"

	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
	"github.com/june20516/myungli-diary/server/internal/httpapi/problem"
	"github.com/june20516/myungli-diary/server/internal/quizstats"
)

// quizStatsCacheControl은 집계 응답을 CDN과 브라우저가 60초 동안 쥐게 하는 값입니다.
const quizStatsCacheControl = "public, max-age=60"

// QuizCounter는 셀프 테스트 참여 집계입니다. *quizstats.Counter가 구현합니다.
type QuizCounter interface {
	Record(ctx context.Context, quizID, resultID string) error
	Stats(ctx context.Context, quizID string) (quizstats.Stats, error)
}

var _ QuizCounter = (*quizstats.Counter)(nil)

// RecordQuizParticipation은 셀프 테스트 참여를 기록합니다.
// quizId와 resultId의 형식 검사는 요청 검증 미들웨어가 계약의 pattern으로 이미 마쳤습니다.
func (a *API) RecordQuizParticipation(ctx context.Context, request gen.RecordQuizParticipationRequestObject) (gen.RecordQuizParticipationResponseObject, error) {
	if a.Quizzes == nil {
		return nil, newError(problem.ServiceUnavailable, "Service unavailable")
	}
	if request.Body == nil {
		return nil, newError(problem.RequestInvalid, "Request body is required")
	}
	err := a.Quizzes.Record(ctx, request.QuizId, request.Body.ResultId)
	switch {
	case err == nil:
		return gen.RecordQuizParticipation204Response{}, nil
	case errors.Is(err, quizstats.ErrUnknownQuiz):
		return nil, newError(problem.QuizNotFound, "Self test not found")
	case errors.Is(err, quizstats.ErrUnknownResult):
		return nil, newError(problem.RequestInvalid, "Unknown self test result")
	default:
		return nil, err
	}
}

// GetQuizStats는 셀프 테스트 참여 집계를 돌려줍니다. 읽기에는 IP 한도를 두지 않습니다.
func (a *API) GetQuizStats(ctx context.Context, request gen.GetQuizStatsRequestObject) (gen.GetQuizStatsResponseObject, error) {
	if a.Quizzes == nil {
		return nil, newError(problem.ServiceUnavailable, "Service unavailable")
	}
	stats, err := a.Quizzes.Stats(ctx, request.QuizId)
	switch {
	case err == nil:
	case errors.Is(err, quizstats.ErrUnknownQuiz):
		return nil, newError(problem.QuizNotFound, "Self test not found")
	default:
		// 스냅샷 없이 DB 읽기에 실패한 경우입니다.
		return nil, newError(problem.ServiceUnavailable, "Service unavailable")
	}
	results := make([]gen.QuizResultCount, len(stats.Results))
	for i, r := range stats.Results {
		results[i] = gen.QuizResultCount{Id: r.ID, Count: r.Count}
	}
	cacheControl := quizStatsCacheControl
	return gen.GetQuizStats200JSONResponse{
		Body: gen.QuizStats{
			Total:            stats.Total,
			DisplayThreshold: stats.DisplayThreshold,
			Results:          results,
		},
		Headers: gen.GetQuizStats200ResponseHeaders{CacheControl: &cacheControl},
	}, nil
}
