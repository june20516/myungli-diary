package fortune_test

import (
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/engine/enginetest"
	"github.com/june20516/myungli-diary/server/internal/fortune"
	"github.com/june20516/myungli-diary/server/internal/profile"
)

// 캐시 없는 호출은 캐시를 읽지도 쓰지도 않습니다(D50). 캐시가 nil이라 닿으면 panic입니다.
func TestService_UncachedCallsNeverTouchCache(t *testing.T) {
	fake := &enginetest.Fake{}
	service := fortune.NewService(fake, newVersions(t, fake), nil, discardLogger())
	day := profile.LocalDate{Year: 2027, Month: 2, Day: 4}

	_, err := service.ChartUncached(t.Context(), testBirth(), day)
	require.NoError(t, err)
	_, err = service.DailyUncached(t.Context(), testBirth(), day, "Asia/Seoul")
	require.NoError(t, err)
	_, err = service.MonthUncached(t.Context(), testBirth(), 2027, 2, "Asia/Seoul")
	require.NoError(t, err)
	_, err = service.YearLuckUncached(t.Context(), testBirth(), 2027)
	require.NoError(t, err)
	assert.EqualValues(t, []int64{1, 1, 1, 1},
		[]int64{fake.ChartCalls.Load(), fake.DailyCalls.Load(), fake.MonthCalendarCalls.Load(), fake.YearLuckCalls.Load()})
}
