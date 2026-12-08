-- 셀프 테스트 참여 집계 쿼리입니다. 숫자만 다루며 개인 정보는 없습니다.

-- name: AddSelfTestCounts :exec
-- 세 배열을 같은 위치끼리 묶어 한 문장으로 더합니다. 같은 (test_id, result_id)를 한 호출에 두 번 넣지 않습니다(ON CONFLICT가 같은 행을 두 번 건드릴 수 없습니다). 호출자가 먼저 합쳐서 부릅니다.
INSERT INTO self_test_counts (test_id, result_id, count)
SELECT t.test_id, r.result_id, c.count
FROM unnest(@test_ids::text[]) WITH ORDINALITY AS t(test_id, pos)
JOIN unnest(@result_ids::text[]) WITH ORDINALITY AS r(result_id, pos) ON r.pos = t.pos
JOIN unnest(@counts::bigint[]) WITH ORDINALITY AS c(count, pos) ON c.pos = t.pos
ON CONFLICT (test_id, result_id) DO UPDATE SET count = self_test_counts.count + EXCLUDED.count;

-- name: ListSelfTestCounts :many
-- 한 테스트의 결과별 누적 수를 읽습니다.
SELECT result_id, count
FROM self_test_counts
WHERE test_id = @test_id;
