-- 알림 기기 쿼리입니다(S92, S119, D157 ③④).

-- name: GetDeviceByInstallationForUpdate :one
SELECT id, account_id, installation_id, token_hash, notify_status, notify_time FROM devices
WHERE installation_id = @installation_id
FOR UPDATE;

-- name: GetDeviceByTokenForUpdate :one
-- 토큰으로 기기를 찾습니다. legacy_only면 설치 id가 없는 기기(1.17.0 전 앱이 등록)만 봅니다.
SELECT id, account_id, installation_id, token_hash, notify_status, notify_time FROM devices
WHERE token_hash = @token_hash AND (NOT @legacy_only::boolean OR installation_id IS NULL)
FOR UPDATE;

-- name: InsertDevice :exec
-- 새 기기는 알림 설정이 미정입니다(D157 ②).
INSERT INTO devices (id, account_id, installation_id, fcm_token, token_hash, platform, active, last_seen_at, session_family_id)
VALUES (@id, @account_id, sqlc.narg(installation_id), sqlc.narg(fcm_token), sqlc.narg(token_hash), @platform, true, @seen_at,
        sqlc.narg(session_family_id));

-- name: UpdateRegisteredDevice :exec
-- 이미 있는 기기를 요청한 계정의 활성 기기로 되살리고 요청 세션에 묶습니다. 설치 id와 토큰은 보냈을 때만 바꿉니다.
-- reset_notification이면(다른 계정에서 옮겨 옴) 알림 설정을 미정으로 되돌립니다(D157 ④).
UPDATE devices
SET account_id        = @account_id,
    installation_id   = coalesce(sqlc.narg(installation_id), installation_id),
    fcm_token         = coalesce(sqlc.narg(fcm_token), fcm_token),
    token_hash        = coalesce(sqlc.narg(token_hash), token_hash),
    platform          = @platform,
    active            = true,
    last_seen_at      = @seen_at,
    session_family_id = sqlc.narg(session_family_id),
    notify_status     = CASE WHEN @reset_notification::boolean THEN 'not_asked' ELSE notify_status END,
    notify_time       = CASE WHEN @reset_notification::boolean THEN NULL ELSE notify_time END
WHERE id = @id;

-- name: DetachDeviceToken :exec
-- 다른 기기가 쓰던 토큰을 그 기기에서 뗍니다(토큰은 기기 하나만 가리킴). 설치 id가 있는 기기에만 씁니다.
UPDATE devices SET fcm_token = NULL, token_hash = NULL WHERE id = @id;

-- name: DeleteDeviceByID :exec
-- 설치 id가 없는 기기에서 토큰을 떼면 다시 찾을 길이 없어 지웁니다.
DELETE FROM devices WHERE id = @id;

-- name: DeactivateOverflowDevices :execrows
-- 계정의 활성 기기를 최근 순으로 세워 max_active대 뒤를 비활성으로 바꿉니다.
-- 바깥 조건에도 주인과 활성을 다시 적습니다. 고른 행을 다른 계정이 동시에 옮겨 가면, 그 커밋을 기다린 뒤
-- 바뀐 행으로 조건을 다시 보는데 subquery 결과(id)만으로는 옮겨 간 기기까지 꺼 버리기 때문입니다.
UPDATE devices SET active = false
WHERE devices.account_id = @account_id AND devices.active AND devices.id IN (
    SELECT d.id FROM devices AS d
    WHERE d.account_id = @account_id AND d.active
    ORDER BY d.last_seen_at DESC, d.id DESC
    OFFSET @max_active
);

-- name: DeactivateDevice :execrows
-- 자기 기기면 이미 비활성이어도 1행입니다. 없거나 남의 기기면 0행입니다. 알림 설정은 남깁니다(AQ4-S2 ③).
UPDATE devices SET active = false
WHERE id = @id AND account_id = @account_id;

-- name: UpdateDeviceNotification :one
-- 자기 기기(비활성 포함)의 알림 설정을 바꿉니다. 없거나 남의 기기면 행이 없습니다.
UPDATE devices SET notify_status = @notify_status, notify_time = sqlc.narg(notify_time)
WHERE id = @id AND account_id = @account_id
RETURNING id, installation_id, platform, notify_status, notify_time;

-- name: GetDevice :one
SELECT id, installation_id, platform, notify_status, notify_time FROM devices WHERE id = @id;

-- name: GetSessionDevice :one
-- 요청 세션의 활성 기기 중 가장 최근 것입니다. 옛 앱의 프로필 notification이 이 기기를 읽고 씁니다(D157 ⑤).
SELECT id, installation_id, platform, notify_status, notify_time FROM devices
WHERE account_id = @account_id AND session_family_id = @session_family_id AND active
ORDER BY last_seen_at DESC, id DESC
LIMIT 1;
