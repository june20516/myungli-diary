-- name: GetProfile :one
SELECT * FROM profiles
WHERE account_id = @account_id;

-- name: ProfileExists :one
SELECT EXISTS (SELECT 1 FROM profiles WHERE account_id = @account_id);

-- UpsertProfile은 프로필을 만들거나 통째로 바꿉니다.
-- 동시에 첫 등록이 두 번 들어와도 둘 다 성공하며, 나중에 실행된 값이 남습니다.
-- 계정을 지우는 중에 오면 INSERT가 DB trigger(migration 00015)에 막혀 지운 계정에 프로필이 다시 생기지 않습니다.
-- name: UpsertProfile :one
INSERT INTO profiles (
    account_id, honorific, language, current_timezone,
    calendar, is_leap_month, birth_year, birth_month, birth_day,
    birth_time_status, birth_time, gender, birth_timezone,
    birth_place_status, birth_city_id, longitude,
    notify_status, notify_time, birth_hash
) VALUES (
    @account_id, @honorific, @language, @current_timezone,
    @calendar, @is_leap_month, @birth_year, @birth_month, @birth_day,
    @birth_time_status, @birth_time, @gender, @birth_timezone,
    @birth_place_status, @birth_city_id, @longitude,
    @notify_status, @notify_time, @birth_hash
)
ON CONFLICT (account_id) DO UPDATE SET
    honorific          = EXCLUDED.honorific,
    language           = EXCLUDED.language,
    current_timezone   = EXCLUDED.current_timezone,
    calendar           = EXCLUDED.calendar,
    is_leap_month      = EXCLUDED.is_leap_month,
    birth_year         = EXCLUDED.birth_year,
    birth_month        = EXCLUDED.birth_month,
    birth_day          = EXCLUDED.birth_day,
    birth_time_status  = EXCLUDED.birth_time_status,
    birth_time         = EXCLUDED.birth_time,
    gender             = EXCLUDED.gender,
    birth_timezone     = EXCLUDED.birth_timezone,
    birth_place_status = EXCLUDED.birth_place_status,
    birth_city_id      = EXCLUDED.birth_city_id,
    longitude          = EXCLUDED.longitude,
    notify_status      = EXCLUDED.notify_status,
    notify_time        = EXCLUDED.notify_time,
    birth_hash         = EXCLUDED.birth_hash
RETURNING *;

-- name: ListActiveProfiles :many
-- job precompute의 대상 후보입니다(P8-3). 활동 계정의 프로필을 계정 id 순으로 페이지를 나눠 읽습니다.
SELECT sqlc.embed(p)
FROM profiles p
JOIN accounts a ON a.id = p.account_id
WHERE a.status = 'active'
  AND a.last_active_at >= @active_since
  AND p.account_id > @after
ORDER BY p.account_id
LIMIT @page_size;

-- name: ListNotifyDevices :many
-- job notify의 대상 후보입니다(P8-4, D157 ④). 보낼 수 있는 기기마다 한 행을 기기 id 순으로 읽습니다.
-- 기기: 활성, 알림 켬, FCM 토큰 있음. 계정: 활동 중, 프로필 있음, 현재 버전 필수 문서에 모두 동의
-- (required_consents는 '문서=버전' 목록이고, (계정, 문서, 버전)은 UNIQUE라 센 수가 목록 길이와 같으면 모두 동의). 세션: 기기를 등록한 로그인 세션에 쓸 수 있는 refresh token이 있음.
-- 세션이 기록되기 전에 등록된 기기(session_family_id 없음)는 계정에 살아 있는 세션이 하나라도 있으면 됩니다(AQ4-S2 ④).
SELECT sqlc.embed(p), d.id AS device_id, d.fcm_token::text AS fcm_token, d.notify_time
FROM devices d
JOIN accounts a ON a.id = d.account_id
JOIN profiles p ON p.account_id = d.account_id
WHERE d.active
  AND d.notify_status = 'enabled'
  AND d.fcm_token IS NOT NULL
  AND a.status = 'active'
  AND (
      SELECT count(*) FROM consents c
      WHERE c.account_id = d.account_id AND c.document || '=' || c.version = ANY (@required_consents::text[])
  ) = cardinality(@required_consents::text[])
  AND EXISTS (
      SELECT 1 FROM refresh_tokens r
      WHERE r.account_id = d.account_id
        AND (d.session_family_id IS NULL OR r.family_id = d.session_family_id)
        AND r.revoked_at IS NULL AND r.used_at IS NULL AND r.expires_at > @now::timestamptz
  )
  AND d.id > @after
ORDER BY d.id
LIMIT @page_size;
