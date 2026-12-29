-- 운영 명령(#1321)의 감사 기록 쿼리입니다.

-- name: InsertOpsAudit :exec
-- 운영 행위 한 건을 남깁니다. purpose는 content_view일 때만 값이 있습니다.
-- at은 trigger(00029 ops_audit_stamp)가 now()로 덮습니다. channel은 ops_api 하나이고 actor는 덮지 않습니다.
INSERT INTO ops_audit (id, at, actor, actor_sub, channel, action, account_id, purpose, reason, target, before, after)
VALUES (@id, now(), @actor, @actor_sub, 'ops_api', @action, sqlc.narg('account_id'), sqlc.narg('purpose'), @reason, @target, sqlc.narg('before'), sqlc.narg('after'));

-- name: GetOpsAccount :one
-- 지원 조회용 계정 한 건입니다.
SELECT id, status, created_at, deleted_at, last_active_at
FROM accounts
WHERE id = @id;

-- name: ListOpsIdentities :many
-- 로그인 수단입니다. 제공자 subject와 Apple 토큰은 읽지 않습니다.
SELECT provider, created_at
FROM auth_identities
WHERE account_id = @account_id
ORDER BY created_at, id;

-- name: ListOpsDevices :many
-- 기기입니다. 알림 token은 읽지 않습니다.
SELECT platform, active, created_at, last_seen_at
FROM devices
WHERE account_id = @account_id
ORDER BY created_at, id;

-- name: ListOpsPurchases :many
-- 구매 장부입니다. original_account_id가 account_id와 다르면 합치기로 옮겨 온 구매입니다.
SELECT product_id, store, store_purchase_id, purchased_at, refunded_at, production, original_account_id
FROM purchases
WHERE account_id = @account_id
ORDER BY purchased_at DESC, id;

-- name: ListOpsAccountsByStoreTransaction :many
-- 스토어 거래 id를 가진 구매의 계정입니다. 둘 이상이면 호출한 쪽이 모호함으로 다룹니다.
SELECT DISTINCT account_id
FROM purchases
WHERE store_purchase_id = @store_purchase_id
ORDER BY account_id;

-- name: ListOpsAudit :many
-- 감사 기록입니다. 최근 기록이 먼저입니다.
SELECT id, at, actor, actor_sub, channel, action, account_id, purpose, reason, target, before, after
FROM ops_audit
WHERE (sqlc.narg('account_id')::uuid IS NULL OR account_id = sqlc.narg('account_id')::uuid)
  AND (sqlc.narg('since')::timestamptz IS NULL OR at >= sqlc.narg('since')::timestamptz)
ORDER BY at DESC, id DESC
LIMIT @row_limit;

-- name: ListOpsDiariesByDate :many
-- 그날 살아 있는 일기입니다. 지웠거나 본문을 비운 일기는 읽지 않습니다. 쓴 순서입니다.
SELECT id, date, body, created_at, updated_at
FROM diaries
WHERE account_id = @account_id AND date = @date
  AND deleted_at IS NULL AND content_purged_at IS NULL
ORDER BY created_at, id;

-- name: CountOpsDeletedDiariesByDate :one
-- 그날 지웠거나 본문을 비운 일기의 개수입니다.
SELECT count(*)
FROM diaries
WHERE account_id = @account_id AND date = @date
  AND (deleted_at IS NOT NULL OR content_purged_at IS NOT NULL);

-- name: ListOpsDiariesByID :many
-- id로 연 살아 있는 일기입니다. 다른 계정의 id는 찾지 못합니다.
SELECT id, date, body, created_at, updated_at
FROM diaries
WHERE account_id = @account_id AND id = @id
  AND deleted_at IS NULL AND content_purged_at IS NULL;

-- name: CountOpsDeletedDiariesByID :one
-- id로 연 일기가 지웠거나 본문을 비운 것이면 1입니다.
SELECT count(*)
FROM diaries
WHERE account_id = @account_id AND id = @id
  AND (deleted_at IS NOT NULL OR content_purged_at IS NOT NULL);

-- name: GetOpsDiaryDayTags :one
-- 그날 기록(날짜 기록)의 태그입니다. 날짜 기록이 없으면 행이 없습니다.
SELECT all_tags
FROM diary_days
WHERE account_id = @account_id AND date = @date;

-- name: ListOpsSchedulesByDate :many
-- 그날 살아 있는 일정입니다. 지웠거나 본문을 비운 일정은 읽지 않습니다.
SELECT id, date, all_day, time, title, memo
FROM schedules
WHERE account_id = @account_id AND date = @date
  AND deleted_at IS NULL AND content_purged_at IS NULL
ORDER BY all_day DESC, time, created_at, id;

-- name: CountOpsDeletedSchedulesByDate :one
-- 그날 지웠거나 본문을 비운 일정의 개수입니다.
SELECT count(*)
FROM schedules
WHERE account_id = @account_id AND date = @date
  AND (deleted_at IS NOT NULL OR content_purged_at IS NOT NULL);

-- name: ListOpsSchedulesByID :many
-- id로 연 살아 있는 일정입니다. 다른 계정의 id는 찾지 못합니다.
SELECT id, date, all_day, time, title, memo
FROM schedules
WHERE account_id = @account_id AND id = @id
  AND deleted_at IS NULL AND content_purged_at IS NULL;

-- name: CountOpsDeletedSchedulesByID :one
-- id로 연 일정이 지웠거나 본문을 비운 것이면 1입니다.
SELECT count(*)
FROM schedules
WHERE account_id = @account_id AND id = @id
  AND (deleted_at IS NOT NULL OR content_purged_at IS NOT NULL);

-- name: GetOpsProfile :one
-- 계산 오류 문의 확인용 프로필입니다. 알림 설정, 출생 정보 해시, 익명화 시각은 읽지 않습니다.
SELECT honorific, language, current_timezone, calendar, is_leap_month,
       birth_year, birth_month, birth_day, birth_time_status, birth_time,
       gender, birth_timezone, birth_place_status, birth_city_id, longitude
FROM profiles
WHERE account_id = @account_id;

-- 운영 지표(#1831)입니다. 합계만 내고 계정 id는 돌려주지 않습니다.
-- 가입을 마친 계정은 프로필이 있는 활성 계정입니다(프로필은 동의 뒤에만 만들 수 있고 사주 정보가 모두 있어야 함).
-- 날짜는 time_zone의 달력 날짜이고, from과 until은 그 시간대 0시의 시각입니다(until은 포함하지 않음).

-- name: CountOpsStatsAccounts :one
-- 계정 총합과 활동, 알림을 켠 계정 수입니다. 활동과 알림은 가입을 마친 계정만 셉니다.
SELECT
    count(*) FILTER (WHERE a.status = 'active' AND p.account_id IS NOT NULL) AS completed,
    count(*) FILTER (WHERE a.status = 'active' AND p.account_id IS NULL) AS incomplete,
    count(*) FILTER (WHERE a.status = 'deleted') AS deleted,
    count(*) FILTER (WHERE a.status = 'active' AND p.account_id IS NOT NULL AND a.last_active_at >= @active_1d_since::timestamptz) AS active_1d,
    count(*) FILTER (WHERE a.status = 'active' AND p.account_id IS NOT NULL AND a.last_active_at >= @active_7d_since::timestamptz) AS active_7d,
    count(*) FILTER (WHERE a.status = 'active' AND p.account_id IS NOT NULL AND a.last_active_at >= @active_30d_since::timestamptz) AS active_30d,
    count(*) FILTER (WHERE a.status = 'active' AND p.account_id IS NOT NULL AND n.account_id IS NOT NULL) AS notify_enabled
FROM accounts a
LEFT JOIN profiles p ON p.account_id = a.id
LEFT JOIN (
    SELECT DISTINCT account_id FROM devices WHERE active AND notify_status = 'enabled'
) n ON n.account_id = a.id;

-- name: CountOpsStatsDiaries :one
-- 지우지 않은 일기 수와, 지운 일기까지 쳐서 한 편이라도 쓴 계정 수입니다.
SELECT count(*) FILTER (WHERE deleted_at IS NULL) AS live, count(DISTINCT account_id) AS writers
FROM diaries;

-- name: CountOpsStatsDaily :many
-- 날짜별 가입(지금 상태로 나눔), 탈퇴, 새 일기 수입니다. 아무 일도 없던 날은 행이 없습니다.
SELECT event.day::date AS day,
    count(*) FILTER (WHERE event.kind = 'signup_completed') AS signup_completed,
    count(*) FILTER (WHERE event.kind = 'signup_incomplete') AS signup_incomplete,
    count(*) FILTER (WHERE event.kind = 'signup_deleted') AS signup_deleted,
    count(*) FILTER (WHERE event.kind = 'withdrawal') AS withdrawals,
    count(*) FILTER (WHERE event.kind = 'diary') AS diaries
FROM (
    SELECT (a.created_at AT TIME ZONE @time_zone::text)::date AS day,
        CASE WHEN a.status = 'deleted' THEN 'signup_deleted'
             WHEN p.account_id IS NULL THEN 'signup_incomplete'
             ELSE 'signup_completed' END AS kind
    FROM accounts a
    LEFT JOIN profiles p ON p.account_id = a.id
    WHERE a.created_at >= @from_at::timestamptz AND a.created_at < @until_at::timestamptz
    UNION ALL
    SELECT (deleted_at AT TIME ZONE @time_zone::text)::date, 'withdrawal'
    FROM accounts
    WHERE status = 'deleted' AND deleted_at >= @from_at::timestamptz AND deleted_at < @until_at::timestamptz
    UNION ALL
    SELECT (created_at AT TIME ZONE @time_zone::text)::date, 'diary'
    FROM diaries
    WHERE created_at >= @from_at::timestamptz AND created_at < @until_at::timestamptz
) AS event
GROUP BY event.day
ORDER BY event.day;

-- name: CountOpsStatsWritingDays :one
-- 기간 안에 일기를 쓴 날 수로 나눈 계정 수입니다. 하루에 여러 편을 써도 하루입니다.
SELECT
    count(*) FILTER (WHERE days = 1) AS one_day,
    count(*) FILTER (WHERE days BETWEEN 2 AND 3) AS two_to_three_days,
    count(*) FILTER (WHERE days >= 4) AS four_or_more_days
FROM (
    SELECT count(DISTINCT (created_at AT TIME ZONE @time_zone::text)::date) AS days
    FROM diaries
    WHERE created_at >= @from_at::timestamptz AND created_at < @until_at::timestamptz
    GROUP BY account_id
) AS writer;

-- name: CountOpsStatsNotifications :one
-- 기간 안에 보낸 알림의 결과를 기기별 기록으로 셉니다.
SELECT count(*) FILTER (WHERE result = 'sent') AS sent, count(*) FILTER (WHERE result = 'failed') AS failed
FROM notification_log
WHERE claimed_at >= @from_at::timestamptz AND claimed_at < @until_at::timestamptz;

-- name: CountOpsStatsCohorts :many
-- 가입한 주(월요일)별로 첫 일기와 다시 오기를 셉니다. 일기 수는 가입을 마친 계정만 셉니다.
-- 가입일이 0일째이고, 1주 뒤는 7~13일째, 4주 뒤는 28~34일째입니다. 가입이 없던 주는 행이 없습니다.
WITH cohort AS (
    SELECT a.id, a.status, p.account_id IS NOT NULL AS has_profile,
        (a.created_at AT TIME ZONE @time_zone::text)::date AS signup_day
    FROM accounts a
    LEFT JOIN profiles p ON p.account_id = a.id
    WHERE a.created_at >= @from_at::timestamptz AND a.created_at < @until_at::timestamptz
), wrote AS (
    SELECT c.id,
        bool_or(d.day = c.signup_day) AS on_signup_day,
        bool_or(d.day - c.signup_day BETWEEN 7 AND 13) AS after_1_week,
        bool_or(d.day - c.signup_day BETWEEN 28 AND 34) AS after_4_weeks
    FROM cohort c
    JOIN (
        SELECT account_id, (created_at AT TIME ZONE @time_zone::text)::date AS day FROM diaries
    ) d ON d.account_id = c.id
    WHERE c.has_profile
    GROUP BY c.id
)
SELECT date_trunc('week', c.signup_day::timestamp)::date AS week,
    count(*) FILTER (WHERE c.status = 'active' AND c.has_profile) AS completed,
    count(*) FILTER (WHERE c.status = 'active' AND NOT c.has_profile) AS incomplete,
    count(*) FILTER (WHERE c.status = 'deleted') AS deleted,
    count(w.id) AS wrote,
    count(*) FILTER (WHERE w.on_signup_day) AS wrote_on_signup_day,
    count(*) FILTER (WHERE w.after_1_week) AS wrote_after_1_week,
    count(*) FILTER (WHERE w.after_4_weeks) AS wrote_after_4_weeks
FROM cohort c
LEFT JOIN wrote w ON w.id = c.id
GROUP BY week
ORDER BY week;
