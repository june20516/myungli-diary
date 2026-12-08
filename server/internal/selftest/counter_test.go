package selftest

import (
	"context"
	"errors"
	"io"
	"log/slog"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/june20516/myungli-diary/server/internal/platform/clock/clocktest"
	"github.com/june20516/myungli-diary/server/internal/platform/dbtest"
	"github.com/june20516/myungli-diary/server/internal/selftest/selftestdb"
	allowlist "github.com/june20516/myungli-diary/server/selftest"
)

const testID = "t"

var startTime = time.Date(2026, 12, 8, 0, 0, 0, 0, time.UTC)

func testAllowlist(t *testing.T) allowlist.Allowlist {
	t.Helper()
	allow, err := allowlist.Parse([]byte(`{"tests": {"t": ["a", "b", "c"]}}`))
	if err != nil {
		t.Fatalf("허용 목록 준비: %v", err)
	}
	return allow
}

func discardLogger() *slog.Logger {
	return slog.New(slog.NewTextHandler(io.Discard, nil))
}

// dbCount는 DB에 쌓인 한 결과의 수를 읽습니다. 행이 없으면 0입니다.
func dbCount(t *testing.T, pool *pgxpool.Pool, resultID string) int64 {
	t.Helper()
	rows, err := selftestdb.New(pool).ListSelfTestCounts(context.Background(), testID)
	if err != nil {
		t.Fatalf("DB 조회: %v", err)
	}
	for _, row := range rows {
		if row.ResultID == resultID {
			return row.Count
		}
	}
	return 0
}

func seedCount(t *testing.T, pool *pgxpool.Pool, resultID string, count int64) {
	t.Helper()
	err := selftestdb.New(pool).AddSelfTestCounts(context.Background(), selftestdb.AddSelfTestCountsParams{
		TestIds: []string{testID}, ResultIds: []string{resultID}, Counts: []int64{count},
	})
	if err != nil {
		t.Fatalf("DB 준비: %v", err)
	}
}

func mustRecord(t *testing.T, c *Counter, resultID string, times int) {
	t.Helper()
	for range times {
		if err := c.Record(context.Background(), testID, resultID); err != nil {
			t.Fatalf("Record(%q): %v", resultID, err)
		}
	}
}

// fakeStore는 실제 저장소 앞에 서서 실패를 끼워 넣고 호출 수를 셉니다.
type fakeStore struct {
	next store

	addCalls  atomic.Int64
	listCalls atomic.Int64

	mu        sync.Mutex
	addFails  int  // 앞으로 실패시킬 AddSelfTestCounts 호출 수
	listFails bool // 참이면 ListSelfTestCounts가 실패합니다
	listGate  chan struct{}
	addGate   chan struct{} // nil이 아니면 AddSelfTestCounts가 닫힐 때까지 기다립니다
}

var errInjected = errors.New("injected failure")

func (s *fakeStore) AddSelfTestCounts(ctx context.Context, arg selftestdb.AddSelfTestCountsParams) error {
	s.addCalls.Add(1)
	s.mu.Lock()
	fail := s.addFails > 0
	if fail {
		s.addFails--
	}
	gate := s.addGate
	s.mu.Unlock()
	if gate != nil {
		<-gate
	}
	if fail {
		return errInjected
	}
	return s.next.AddSelfTestCounts(ctx, arg)
}

func (s *fakeStore) ListSelfTestCounts(ctx context.Context, id string) ([]selftestdb.ListSelfTestCountsRow, error) {
	s.listCalls.Add(1)
	s.mu.Lock()
	fail, gate := s.listFails, s.listGate
	s.mu.Unlock()
	if gate != nil {
		<-gate
	}
	if fail {
		return nil, errInjected
	}
	return s.next.ListSelfTestCounts(ctx, id)
}

func (s *fakeStore) setListFails(fail bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.listFails = fail
}

func newDBCounter(t *testing.T) (*Counter, *pgxpool.Pool, *clocktest.Fake) {
	t.Helper()
	pool := dbtest.New(t)
	clk := clocktest.New(startTime)
	return NewCounter(pool, testAllowlist(t), clk, discardLogger()), pool, clk
}

func newFakeCounter(t *testing.T) (*Counter, *fakeStore, *pgxpool.Pool, *clocktest.Fake) {
	t.Helper()
	pool := dbtest.New(t)
	clk := clocktest.New(startTime)
	fake := &fakeStore{next: selftestdb.New(pool)}
	return newCounter(fake, testAllowlist(t), clk, discardLogger()), fake, pool, clk
}

func TestCounter_FlushAfterInterval(t *testing.T) {
	counter, pool, clk := newDBCounter(t)

	mustRecord(t, counter, "a", 3)
	if got := dbCount(t, pool, "a"); got != 0 {
		t.Fatalf("10초 전 DB count = %d, want 0", got)
	}

	clk.Advance(flushInterval)
	mustRecord(t, counter, "a", 1)
	if got := dbCount(t, pool, "a"); got != 4 {
		t.Fatalf("10초 뒤 DB count = %d, want 4", got)
	}
}

func TestCounter_CloseFlushesRemainder(t *testing.T) {
	counter, pool, _ := newDBCounter(t)

	mustRecord(t, counter, "b", 2)
	if err := counter.Close(context.Background()); err != nil {
		t.Fatalf("Close: %v", err)
	}
	if got := dbCount(t, pool, "b"); got != 2 {
		t.Fatalf("Close 뒤 DB count = %d, want 2", got)
	}
}

func TestCounter_CloseReturnsErrorAndKeepsCounts(t *testing.T) {
	counter, fake, pool, _ := newFakeCounter(t)
	fake.addFails = 1

	mustRecord(t, counter, "a", 2)
	if err := counter.Close(context.Background()); !errors.Is(err, errInjected) {
		t.Fatalf("Close 오류 = %v, want errInjected", err)
	}
	if err := counter.Close(context.Background()); err != nil {
		t.Fatalf("두 번째 Close: %v", err)
	}
	if got := dbCount(t, pool, "a"); got != 2 {
		t.Fatalf("다시 Close한 뒤 DB count = %d, want 2", got)
	}
}

func TestCounter_RetriesFailedFlush(t *testing.T) {
	counter, fake, pool, clk := newFakeCounter(t)
	fake.addFails = 1

	mustRecord(t, counter, "a", 1)
	clk.Advance(flushInterval)
	mustRecord(t, counter, "a", 1) // flush 시도, 실패해도 오류 없이 지나갑니다
	if got := fake.addCalls.Load(); got != 1 {
		t.Fatalf("첫 flush 시도 수 = %d, want 1", got)
	}
	if got := dbCount(t, pool, "a"); got != 0 {
		t.Fatalf("실패한 flush 뒤 DB count = %d, want 0", got)
	}

	// 마지막 flush 시각은 시도 시각이라, 10초가 지나기 전에는 다시 시도하지 않습니다.
	clk.Advance(flushInterval - time.Second)
	mustRecord(t, counter, "a", 1)
	if got := fake.addCalls.Load(); got != 1 {
		t.Fatalf("10초 전 flush 시도 수 = %d, want 1", got)
	}

	clk.Advance(time.Second)
	mustRecord(t, counter, "a", 1)
	if got := fake.addCalls.Load(); got != 2 {
		t.Fatalf("재시도 뒤 flush 시도 수 = %d, want 2", got)
	}
	if got := dbCount(t, pool, "a"); got != 4 {
		t.Fatalf("재시도 뒤 DB count = %d, want 4", got)
	}
}

func TestCounter_ConcurrentRecords(t *testing.T) {
	counter, pool, clk := newDBCounter(t)

	const workers, perWorker = 50, 20
	var wg sync.WaitGroup
	done := make(chan struct{})
	// 기록하는 동안 시계를 계속 밀어, flush가 기록과 겹치게 합니다.
	go func() {
		for {
			select {
			case <-done:
				return
			default:
				clk.Advance(flushInterval)
				time.Sleep(time.Millisecond)
			}
		}
	}()
	for range workers {
		wg.Go(func() {
			for range perWorker {
				if err := counter.Record(context.Background(), testID, "a"); err != nil {
					t.Errorf("Record: %v", err)
				}
			}
		})
	}
	wg.Wait()
	close(done)

	if err := counter.Close(context.Background()); err != nil {
		t.Fatalf("Close: %v", err)
	}
	if got := dbCount(t, pool, "a"); got != workers*perWorker {
		t.Fatalf("DB count = %d, want %d", got, workers*perWorker)
	}
}

func TestCounter_StatsIncludesUnflushedAndZeros(t *testing.T) {
	counter, pool, _ := newDBCounter(t)
	seedCount(t, pool, "a", 5)
	mustRecord(t, counter, "b", 1)

	stats, err := counter.Stats(context.Background(), testID)
	if err != nil {
		t.Fatalf("Stats: %v", err)
	}
	want := []ResultCount{{ID: "a", Count: 5}, {ID: "b", Count: 1}, {ID: "c", Count: 0}}
	assertResults(t, stats.Results, want)
	if stats.Total != 6 {
		t.Errorf("Total = %d, want 6", stats.Total)
	}
	if stats.DisplayThreshold != 1000 {
		t.Errorf("DisplayThreshold = %d, want 1000", stats.DisplayThreshold)
	}
}

func TestCounter_StatsIgnoresRemovedResults(t *testing.T) {
	counter, pool, _ := newDBCounter(t)
	seedCount(t, pool, "a", 1)
	seedCount(t, pool, "z", 9)

	stats, err := counter.Stats(context.Background(), testID)
	if err != nil {
		t.Fatalf("Stats: %v", err)
	}
	assertResults(t, stats.Results, []ResultCount{{ID: "a", Count: 1}, {ID: "b"}, {ID: "c"}})
	if stats.Total != 1 {
		t.Errorf("Total = %d, want 1", stats.Total)
	}
}

func TestCounter_SnapshotTTL(t *testing.T) {
	pool := dbtest.New(t)
	clk := clocktest.New(startTime)
	reader := NewCounter(pool, testAllowlist(t), clk, discardLogger())
	writer := NewCounter(pool, testAllowlist(t), clk, discardLogger())

	assertTotal(t, reader, 0)

	mustRecord(t, writer, "c", 2)
	if err := writer.Close(context.Background()); err != nil {
		t.Fatalf("writer Close: %v", err)
	}

	clk.Advance(snapshotTTL - time.Second)
	assertTotal(t, reader, 0)

	clk.Advance(time.Second)
	assertTotal(t, reader, 2)
}

func TestCounter_SnapshotSingleflight(t *testing.T) {
	counter, fake, _, clk := newFakeCounter(t)
	assertTotal(t, counter, 0)
	if got := fake.listCalls.Load(); got != 1 {
		t.Fatalf("첫 조회 수 = %d, want 1", got)
	}

	gate := make(chan struct{})
	fake.mu.Lock()
	fake.listGate = gate
	fake.mu.Unlock()
	clk.Advance(snapshotTTL)

	const callers = 20
	var wg sync.WaitGroup
	for range callers {
		wg.Go(func() {
			if _, err := counter.Stats(context.Background(), testID); err != nil {
				t.Errorf("Stats: %v", err)
			}
		})
	}
	// 모든 호출이 조회를 기다리는 자리에 닿을 시간을 준 뒤 조회를 풉니다.
	time.Sleep(100 * time.Millisecond)
	close(gate)
	wg.Wait()

	if got := fake.listCalls.Load(); got != 2 {
		t.Fatalf("만료 뒤 동시 Stats %d개의 조회 수 = %d, want 1", callers, got-1)
	}
}

func TestCounter_StatsNeverDecreasesAcrossFlush(t *testing.T) {
	counter, _, clk := newDBCounter(t)

	mustRecord(t, counter, "a", 3)
	assertTotal(t, counter, 3)

	clk.Advance(flushInterval)
	mustRecord(t, counter, "a", 1) // 4가 DB로 flush됩니다
	assertTotal(t, counter, 4)
}

func TestCounter_StatsCountsInflightDuringFlush(t *testing.T) {
	counter, fake, _, clk := newFakeCounter(t)
	mustRecord(t, counter, "a", 2)
	assertTotal(t, counter, 2)

	gate := make(chan struct{})
	fake.mu.Lock()
	fake.addGate = gate
	fake.mu.Unlock()
	clk.Advance(flushInterval)

	recorded := make(chan struct{})
	go func() {
		defer close(recorded)
		if err := counter.Record(context.Background(), testID, "a"); err != nil {
			t.Errorf("Record: %v", err)
		}
	}()
	for fake.addCalls.Load() == 0 {
		time.Sleep(time.Millisecond)
	}

	// flush가 DB 반영을 기다리는 동안에도 떼어 낸 3이 보여야 합니다.
	assertTotal(t, counter, 3)

	close(gate)
	<-recorded
	assertTotal(t, counter, 3)
}

func TestCounter_StaleGenerationReloads(t *testing.T) {
	counter, fake, _, clk := newFakeCounter(t)
	assertTotal(t, counter, 0)

	mustRecord(t, counter, "a", 1)
	clk.Advance(flushInterval)
	mustRecord(t, counter, "a", 1) // flush 성공으로 세대가 오릅니다

	assertTotal(t, counter, 2)
	if got := fake.listCalls.Load(); got != 2 {
		t.Fatalf("세대가 낡은 스냅샷의 조회 수 = %d, want 2(60초 전이라도 다시 읽기)", got)
	}
	assertTotal(t, counter, 2)
	if got := fake.listCalls.Load(); got != 2 {
		t.Fatalf("새 세대 스냅샷의 조회 수 = %d, want 2(다시 읽지 않음)", got)
	}
}

func TestCounter_StatsKeepsOldSnapshotOnError(t *testing.T) {
	counter, fake, pool, clk := newFakeCounter(t)
	seedCount(t, pool, "a", 5)
	assertTotal(t, counter, 5)

	seedCount(t, pool, "a", 1)
	fake.setListFails(true)
	clk.Advance(snapshotTTL)

	assertTotal(t, counter, 5)
	if got := fake.listCalls.Load(); got != 2 {
		t.Fatalf("조회 수 = %d, want 2(만료 뒤 다시 읽기 시도)", got)
	}

	fake.setListFails(false)
	assertTotal(t, counter, 6)
}

func TestCounter_StatsErrorWithoutSnapshot(t *testing.T) {
	counter, fake, _, _ := newFakeCounter(t)
	fake.setListFails(true)

	if _, err := counter.Stats(context.Background(), testID); !errors.Is(err, errInjected) {
		t.Fatalf("Stats 오류 = %v, want errInjected", err)
	}
}

func TestCounter_Unknown(t *testing.T) {
	counter := newCounter(&fakeStore{}, testAllowlist(t), clocktest.New(startTime), discardLogger())
	ctx := context.Background()

	if err := counter.Record(ctx, "x", "a"); !errors.Is(err, ErrUnknownTest) {
		t.Errorf("Record 모르는 테스트 = %v, want ErrUnknownTest", err)
	}
	if err := counter.Record(ctx, testID, "z"); !errors.Is(err, ErrUnknownResult) {
		t.Errorf("Record 목록 밖 결과 = %v, want ErrUnknownResult", err)
	}
	if _, err := counter.Stats(ctx, "x"); !errors.Is(err, ErrUnknownTest) {
		t.Errorf("Stats 모르는 테스트 = %v, want ErrUnknownTest", err)
	}
}

// Task 2 질의의 회귀 테스트입니다. 세 배열의 길이가 다르면 unnest가 NULL을 채워 NOT NULL 위반으로 실패해야 합니다.
func TestStore_AddRejectsMismatchedLengths(t *testing.T) {
	pool := dbtest.New(t)
	err := selftestdb.New(pool).AddSelfTestCounts(context.Background(), selftestdb.AddSelfTestCountsParams{
		TestIds: []string{testID, testID}, ResultIds: []string{"a"}, Counts: []int64{1, 1},
	})
	var pgErr *pgconn.PgError
	if !errors.As(err, &pgErr) || pgErr.Code != "23502" {
		t.Fatalf("길이가 다른 배열 오류 = %v, want NOT NULL 위반(23502)", err)
	}
	if got := dbCount(t, pool, "a"); got != 0 {
		t.Fatalf("실패한 문장 뒤 DB count = %d, want 0", got)
	}
}

func assertTotal(t *testing.T, c *Counter, want int64) {
	t.Helper()
	stats, err := c.Stats(context.Background(), testID)
	if err != nil {
		t.Fatalf("Stats: %v", err)
	}
	if stats.Total != want {
		t.Fatalf("Total = %d, want %d", stats.Total, want)
	}
}

func assertResults(t *testing.T, got, want []ResultCount) {
	t.Helper()
	if len(got) != len(want) {
		t.Fatalf("Results = %v, want %v", got, want)
	}
	for i := range want {
		if got[i] != want[i] {
			t.Fatalf("Results = %v, want %v", got, want)
		}
	}
}
