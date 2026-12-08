// Package selftest는 셀프 테스트 결과의 참여 수를 모으고 읽습니다.
//
// 쓰기는 인스턴스 메모리에 모았다가 10초마다 요청 안에서 DB에 더하고(flush),
// 읽기는 테스트별로 60초 동안 쓰는 DB 합계 스냅샷에 이 인스턴스의 미반영분(모인 수와 flush 중인 수)을 더해 답합니다.
// flush가 성공하면 그 테스트의 세대(generation)를 올려 스냅샷을 낡은 것으로 만들고, 다음 읽기가 DB에서 다시 가져옵니다.
// 그래서 같은 인스턴스에서 수가 줄어 보이지 않고, 다른 인스턴스분만 최대 10초 늦게 보입니다.
// 예외는 하나입니다. 다시 읽기가 실패해 이전 스냅샷으로 답할 때 그 스냅샷이 방금 flush한 수를 모르면 잠시 줄어 보일 수 있습니다.
package selftest

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"sync"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/sync/singleflight"

	"github.com/june20516/myungli-diary/server/internal/platform/clock"
	"github.com/june20516/myungli-diary/server/internal/selftest/selftestdb"
	allowlist "github.com/june20516/myungli-diary/server/selftest"
)

// DisplayThreshold는 web이 결과별 수를 보여 주기 시작하는 전체 참여 수입니다.
const DisplayThreshold = 1000

const (
	// flushInterval은 마지막 flush 시도 뒤 다음 flush까지 기다리는 시간입니다.
	flushInterval = 10 * time.Second
	// snapshotTTL은 DB 합계 스냅샷을 다시 읽지 않고 쓰는 시간입니다.
	snapshotTTL = 60 * time.Second
	// dbTimeout은 요청 안에서 하는 flush와 스냅샷 다시 읽기의 상한입니다.
	dbTimeout = 2 * time.Second
)

var (
	// ErrUnknownTest는 허용 목록에 없는 테스트입니다.
	ErrUnknownTest = errors.New("selftest: unknown test")
	// ErrUnknownResult는 테스트의 허용 목록 밖 결과입니다.
	ErrUnknownResult = errors.New("selftest: unknown result")
)

// ResultCount는 결과 하나의 참여 수입니다.
type ResultCount struct {
	ID    string
	Count int64
}

// Stats는 한 테스트의 참여 집계입니다. Results는 허용 목록 순서이고 수가 없는 결과는 0입니다.
type Stats struct {
	Total            int64
	DisplayThreshold int
	Results          []ResultCount
}

// store는 Counter가 쓰는 DB 질의입니다. *selftestdb.Queries가 만족하고, 테스트는 가짜를 넣습니다.
type store interface {
	AddSelfTestCounts(ctx context.Context, arg selftestdb.AddSelfTestCountsParams) error
	ListSelfTestCounts(ctx context.Context, testID string) ([]selftestdb.ListSelfTestCountsRow, error)
}

type countKey struct {
	testID   string
	resultID string
}

// snapshot은 한 테스트의 DB 합계(결과 id → 수)와 읽은 시각, 조회할 때의 세대입니다. 만든 뒤에는 고치지 않습니다.
type snapshot struct {
	counts     map[string]int64
	readAt     time.Time
	generation uint64
}

// refreshResult는 테스트별로 묶인 다시 읽기의 결과입니다. 함께 기다린 요청이 모두 같은 값을 받습니다.
type refreshResult struct {
	snap snapshot
	// fallback은 다시 읽기가 실패해 이전 스냅샷으로 답한다는 뜻입니다.
	fallback bool
}

// Counter는 셀프 테스트 참여 수를 모으고 읽는 인스턴스 단위 집계기입니다. 여러 고루틴에서 함께 써도 됩니다.
//
// 잠금 순서는 flushMu → dbMu → mu이고, 거꾸로 잡지 않습니다. mu는 짧게만 잡고 그 안에서 다른 잠금을 잡지 않습니다.
type Counter struct {
	store  store
	allow  allowlist.Allowlist
	clk    clock.Clock
	logger *slog.Logger

	// flushMu는 flush를 동시에 하나만 돌게 합니다. 요청 안 flush는 TryLock으로 건너뛰고, Close는 기다립니다.
	flushMu sync.Mutex

	// dbMu는 flush의 "DB 쓰기 → inflight 비우기 → 세대 올리기"(쓰기 잠금)와 스냅샷 조회(읽기 잠금)가 겹치지 않게 합니다.
	// 그래서 스냅샷은 늘 자기 세대와 맞는 DB 합계를 담습니다. 커밋됐지만 세대가 안 오른 구간을 읽어
	// 같은 수를 스냅샷과 inflight에서 두 번 세는 일이 없습니다. 대가로 다시 읽기가 진행 중 flush를 최대 dbTimeout 기다립니다.
	dbMu sync.RWMutex

	// mu는 아래 필드를 지킵니다. DB 호출 동안에는 잡지 않습니다.
	mu sync.Mutex
	// pending은 아직 flush에 넘기지 않은 수입니다.
	pending map[countKey]int64
	// inflight는 진행 중인 flush가 떼어 내 DB 반영을 기다리는 수입니다. flush는 하나만 돌므로 map 하나면 됩니다.
	inflight  map[countKey]int64
	lastFlush time.Time
	snapshots map[string]snapshot
	// generations는 테스트별 세대입니다. 그 테스트의 수를 담은 flush가 성공할 때마다 1 오릅니다.
	generations map[string]uint64

	// refreshes는 테스트별 스냅샷 다시 읽기를 동시에 하나로 묶습니다.
	refreshes singleflight.Group

	hooks testHooks
}

// testHooks는 테스트가 경합 지점을 재현하려고 끼우는 함수입니다. 운영에서는 비어 있습니다.
type testHooks struct {
	// beforeRefresh는 스냅샷이 신선하지 않아 다시 읽기에 들어서기 직전에 불립니다.
	beforeRefresh func()
	// afterSnapshot은 Stats가 스냅샷을 받은 뒤 메모리 수를 읽기 전에 불립니다.
	afterSnapshot func()
}

// NewCounter는 pool로 DB에 쓰고 읽는 집계기를 만듭니다. 마지막 flush 시각은 만든 시각에서 시작합니다.
func NewCounter(pool *pgxpool.Pool, allow allowlist.Allowlist, clk clock.Clock, logger *slog.Logger) *Counter {
	return newCounter(selftestdb.New(pool), allow, clk, logger)
}

func newCounter(s store, allow allowlist.Allowlist, clk clock.Clock, logger *slog.Logger) *Counter {
	return &Counter{
		store:       s,
		allow:       allow,
		clk:         clk,
		logger:      logger,
		pending:     make(map[countKey]int64),
		inflight:    make(map[countKey]int64),
		lastFlush:   clk.Now(),
		snapshots:   make(map[string]snapshot),
		generations: make(map[string]uint64),
	}
}

// Record는 결과 하나의 참여를 메모리에 1 더합니다. flush할 때가 되었으면 이 요청 안에서 flush하고,
// flush가 실패해도 수는 메모리에 남아 다음 flush에 더해지므로 경고 로그만 남기고 nil을 돌려줍니다.
func (c *Counter) Record(ctx context.Context, testID, resultID string) error {
	if !c.allow.Has(testID) {
		return ErrUnknownTest
	}
	if !c.allow.Allowed(testID, resultID) {
		return ErrUnknownResult
	}

	c.mu.Lock()
	c.pending[countKey{testID: testID, resultID: resultID}]++
	c.mu.Unlock()

	c.maybeFlush(ctx)
	return nil
}

// Stats는 한 테스트의 집계를 돌려줍니다. 스냅샷이 만료되었거나 세대가 낡았으면 다시 읽고,
// 실패하면 이전 스냅샷으로 답합니다. 이전 스냅샷도 없으면 오류를 돌려줍니다.
func (c *Counter) Stats(ctx context.Context, testID string) (Stats, error) {
	if !c.allow.Has(testID) {
		return Stats{}, ErrUnknownTest
	}

	c.maybeFlush(ctx)

	resultIDs := c.allow.Results(testID)
	// 세대가 어긋나 다시 하려면 그 사이에 flush가 하나 끝나 세대가 올라야 합니다. flush는 마지막 시도 뒤
	// flushInterval(10초)이 지나야 다시 돌므로 어긋남은 곧 멈추고, 이 반복은 상한 없이도 저절로 끝납니다.
	for {
		refreshed, err := c.currentSnapshot(ctx, testID)
		if err != nil {
			return Stats{}, err
		}
		callHook(c.hooks.afterSnapshot)

		c.mu.Lock()
		// 스냅샷을 받은 뒤 flush가 끝났으면 inflight는 비었는데 스냅샷은 그 수를 모릅니다. 스냅샷부터 다시 합니다.
		// 다시 읽기가 실패해 이전 스냅샷으로 답할 때는 확인하지 않습니다(이 경우의 잠시 감소는 받아들입니다).
		consistent := refreshed.fallback || refreshed.snap.generation == c.generations[testID]
		if !consistent {
			c.mu.Unlock()
			continue
		}
		stats := c.sumLocked(testID, resultIDs, refreshed.snap)
		c.mu.Unlock()
		return stats, nil
	}
}

// sumLocked는 스냅샷에 이 인스턴스의 pending과 inflight를 더해 허용 목록 순서로 셉니다. c.mu를 잡은 채로 부릅니다.
func (c *Counter) sumLocked(testID string, resultIDs []string, snap snapshot) Stats {
	results := make([]ResultCount, 0, len(resultIDs))
	var total int64
	for _, resultID := range resultIDs {
		key := countKey{testID: testID, resultID: resultID}
		count := snap.counts[resultID] + c.pending[key] + c.inflight[key]
		results = append(results, ResultCount{ID: resultID, Count: count})
		total += count
	}
	return Stats{Total: total, DisplayThreshold: DisplayThreshold, Results: results}
}

// Close는 남은 수를 모두 flush합니다. 진행 중인 flush가 있으면 끝나기를 기다립니다.
// DB 호출의 상한은 호출자 ctx가 정하지만(종료 때 1초), 진행 중인 flush나 스냅샷 조회가 끝나기를 먼저 최대 2초 기다릴 수 있습니다.
// 실패하면 수를 메모리에 되돌려 놓고 오류를 돌려줍니다.
func (c *Counter) Close(ctx context.Context) error {
	c.flushMu.Lock()
	defer c.flushMu.Unlock()

	c.mu.Lock()
	c.lastFlush = c.clk.Now()
	batch := c.takePendingLocked()
	c.mu.Unlock()

	return c.writeBatch(ctx, batch)
}

// maybeFlush는 마지막 flush 시도 뒤 flushInterval이 지났고 다른 flush가 돌고 있지 않으면 flush합니다.
// 요청이 취소되어도 flush는 끝까지 하도록 요청 ctx의 취소를 끊고 dbTimeout 상한을 둡니다.
func (c *Counter) maybeFlush(ctx context.Context) {
	if !c.flushMu.TryLock() {
		return
	}
	defer c.flushMu.Unlock()

	c.mu.Lock()
	now := c.clk.Now()
	if now.Sub(c.lastFlush) < flushInterval {
		c.mu.Unlock()
		return
	}
	// 실패해도 flushInterval 뒤에 다시 시도하도록 시도 시각을 기록합니다.
	c.lastFlush = now
	batch := c.takePendingLocked()
	c.mu.Unlock()

	flushCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), dbTimeout)
	defer cancel()
	if err := c.writeBatch(flushCtx, batch); err != nil {
		// 요청 ctx를 넘기지 않아 이 로그가 trace id로 요청 로그(IP 포함)와 이어지지 않게 합니다.
		c.logger.WarnContext(context.Background(), "셀프 테스트 집계 flush 실패, 다음 flush에 다시 더함", "error", err)
	}
}

// takePendingLocked는 메모리에 모인 수를 떼어 inflight로 옮기고 pending을 빈 map으로 바꿉니다. c.mu를 잡은 채로 부릅니다.
func (c *Counter) takePendingLocked() map[countKey]int64 {
	batch := c.pending
	c.pending = make(map[countKey]int64)
	c.inflight = batch
	return batch
}

// writeBatch는 떼어 낸 수를 한 문장으로 DB에 더합니다. 한 문장은 그 자체로 한 트랜잭션이라 BEGIN을 따로 쓰지 않습니다.
// dbMu 쓰기 잠금 안에서 DB 쓰기, inflight 비우기, 세대 올리기(성공) 또는 pending으로 되돌리기(실패)를 마칩니다.
func (c *Counter) writeBatch(ctx context.Context, batch map[countKey]int64) error {
	if len(batch) == 0 {
		return nil
	}

	params := selftestdb.AddSelfTestCountsParams{
		TestIds:   make([]string, 0, len(batch)),
		ResultIds: make([]string, 0, len(batch)),
		Counts:    make([]int64, 0, len(batch)),
	}
	for key, count := range batch {
		params.TestIds = append(params.TestIds, key.testID)
		params.ResultIds = append(params.ResultIds, key.resultID)
		params.Counts = append(params.Counts, count)
	}

	c.dbMu.Lock()
	defer c.dbMu.Unlock()

	err := c.store.AddSelfTestCounts(ctx, params)

	c.mu.Lock()
	defer c.mu.Unlock()
	c.inflight = make(map[countKey]int64)
	if err != nil {
		// 상한에 걸려 오류가 났지만 DB에는 이미 커밋된 경우 되돌린 수가 다음 flush에 또 더해집니다(at-least-once 한계).
		for key, count := range batch {
			c.pending[key] += count
		}
		return fmt.Errorf("셀프 테스트 집계 더하기: %w", err)
	}
	flushedTests := make(map[string]bool)
	for key := range batch {
		flushedTests[key.testID] = true
	}
	for flushedTestID := range flushedTests {
		c.generations[flushedTestID]++
	}
	return nil
}

// currentSnapshot은 테스트의 스냅샷을 돌려줍니다. 없거나 만료되었거나 세대가 낡았으면 다시 읽고(테스트당 동시에 하나),
// 다시 읽기가 실패하면 이전 스냅샷을 fallback으로, 그것도 없으면 오류를 돌려줍니다.
// fallback 스냅샷의 세대가 낡았으면 방금 flush한 수를 모를 수 있어, 이 경우에만 수가 잠시 줄어 보일 수 있습니다.
func (c *Counter) currentSnapshot(ctx context.Context, testID string) (refreshResult, error) {
	if snap, fresh := c.cachedSnapshot(testID); fresh {
		return refreshResult{snap: snap}, nil
	}

	callHook(c.hooks.beforeRefresh)
	result, err, _ := c.refreshes.Do(testID, func() (any, error) {
		// 앞선 다시 읽기가 막 끝났을 수 있으니 한 번 더 확인합니다.
		if snap, fresh := c.cachedSnapshot(testID); fresh {
			return refreshResult{snap: snap}, nil
		}
		snap, err := c.readSnapshot(ctx, testID)
		if err == nil {
			return refreshResult{snap: snap}, nil
		}
		old, ok := c.storedSnapshot(testID)
		if !ok {
			return nil, err
		}
		// 묶인 요청 수와 상관없이 다시 읽기 한 번에 경고 하나만 남깁니다. 요청 ctx는 넘기지 않습니다.
		c.logger.WarnContext(context.Background(), "셀프 테스트 집계 스냅샷 다시 읽기 실패, 이전 스냅샷으로 답함", "test_id", testID, "error", err)
		return refreshResult{snap: old, fallback: true}, nil
	})
	if err != nil {
		return refreshResult{}, err
	}
	return result.(refreshResult), nil
}

// readSnapshot은 DB 합계를 읽어 스냅샷으로 저장합니다. 함께 기다리는 요청이 있어 요청 ctx의 취소를 끊고 dbTimeout 상한을 둡니다.
// dbMu 읽기 잠금 안에서 세대를 기록하고 조회하므로, 조회 도중 flush가 끝나 세대가 바뀌는 일이 없습니다.
func (c *Counter) readSnapshot(ctx context.Context, testID string) (snapshot, error) {
	readCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), dbTimeout)
	defer cancel()

	c.dbMu.RLock()
	defer c.dbMu.RUnlock()

	generation := c.currentGeneration(testID)
	rows, err := c.store.ListSelfTestCounts(readCtx, testID)
	if err != nil {
		return snapshot{}, fmt.Errorf("셀프 테스트 집계 읽기: %w", err)
	}

	counts := make(map[string]int64, len(rows))
	for _, row := range rows {
		counts[row.ResultID] = row.Count
	}
	snap := snapshot{counts: counts, readAt: c.clk.Now(), generation: generation}

	c.mu.Lock()
	c.snapshots[testID] = snap
	c.mu.Unlock()
	return snap, nil
}

// cachedSnapshot은 저장된 스냅샷과 그것이 신선한지(읽은 지 snapshotTTL 미만이고 세대가 현재와 같은지)를 돌려줍니다.
func (c *Counter) cachedSnapshot(testID string) (snapshot, bool) {
	c.mu.Lock()
	defer c.mu.Unlock()
	snap, ok := c.snapshots[testID]
	if !ok {
		return snapshot{}, false
	}
	fresh := c.clk.Now().Sub(snap.readAt) < snapshotTTL && snap.generation == c.generations[testID]
	return snap, fresh
}

func (c *Counter) currentGeneration(testID string) uint64 {
	c.mu.Lock()
	defer c.mu.Unlock()
	return c.generations[testID]
}

func (c *Counter) storedSnapshot(testID string) (snapshot, bool) {
	c.mu.Lock()
	defer c.mu.Unlock()
	snap, ok := c.snapshots[testID]
	return snap, ok
}

func callHook(hook func()) {
	if hook != nil {
		hook()
	}
}
