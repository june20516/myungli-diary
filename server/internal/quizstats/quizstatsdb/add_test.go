package quizstatsdb_test

import (
	"context"
	"errors"
	"testing"

	"github.com/jackc/pgx/v5/pgconn"

	"github.com/june20516/myungli-diary/server/internal/platform/dbtest"
	"github.com/june20516/myungli-diary/server/internal/quizstats/quizstatsdb"
)

const notNullViolation = "23502"

// 세 배열의 길이가 다르면 unnest가 NULL을 채워 NOT NULL 위반으로 실패하고, 아무 행도 남기지 않아야 합니다.
func TestAddQuizCounts_RejectsMismatchedLengths(t *testing.T) {
	pool := dbtest.New(t)
	queries := quizstatsdb.New(pool)
	ctx := context.Background()

	err := queries.AddQuizCounts(ctx, quizstatsdb.AddQuizCountsParams{
		QuizIds: []string{"t", "t"}, ResultIds: []string{"a"}, Counts: []int64{1, 1},
	})
	var pgErr *pgconn.PgError
	if !errors.As(err, &pgErr) || pgErr.Code != notNullViolation {
		t.Fatalf("길이가 다른 배열 오류 = %v, want NOT NULL 위반(%s)", err, notNullViolation)
	}

	rows, err := queries.ListQuizCounts(ctx, "t")
	if err != nil {
		t.Fatalf("ListQuizCounts: %v", err)
	}
	if len(rows) != 0 {
		t.Fatalf("실패한 문장 뒤 행 = %v, want 없음", rows)
	}
}
