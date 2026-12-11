-- +goose Up
-- 알림 설정을 계정에서 기기로 옮깁니다(D157 ③④⑤, AQ4-S2, AQ4-S3).
-- 기기는 app이 설치본마다 만든 설치 id로 찾고, 1.17.0 전 앱이 등록한 기기는 설치 id 없이 FCM 토큰으로 찾습니다.
-- 알림 권한이 없어도 기기를 먼저 등록하므로 토큰이 없는 기기가 생깁니다. 토큰과 그 hash는 함께 있거나 함께 없고,
-- 설치 id와 토큰 중 하나는 있어야 기기를 찾을 수 있습니다. 설치 id unique는 NULL끼리 겹치지 않습니다.
-- session_family_id는 기기를 등록한 로그인 세션(refresh_tokens.family_id)입니다. refresh token 행은 retention이 지우므로 FK를 두지 않습니다.
-- 알림 설정 칸의 규칙은 profiles의 notify_status, notify_time과 같습니다(migration 00004).
ALTER TABLE devices
    ALTER COLUMN fcm_token DROP NOT NULL,
    ALTER COLUMN token_hash DROP NOT NULL,
    ADD COLUMN installation_id   uuid UNIQUE,
    ADD COLUMN session_family_id uuid,
    ADD COLUMN notify_status     text NOT NULL DEFAULT 'not_asked'
        CHECK (notify_status IN ('not_asked', 'enabled', 'disabled')),
    ADD COLUMN notify_time       time,
    ADD CONSTRAINT devices_token_together CHECK ((fcm_token IS NULL) = (token_hash IS NULL)),
    ADD CONSTRAINT devices_findable CHECK (installation_id IS NOT NULL OR token_hash IS NOT NULL),
    ADD CONSTRAINT devices_notify_status_time CHECK ((notify_status = 'enabled') = (notify_time IS NOT NULL)),
    ADD CONSTRAINT devices_notify_time_step CHECK (
        notify_time IS NULL
        OR (extract(minute FROM notify_time)::int % 5 = 0 AND extract(second FROM notify_time) = 0)
    );

-- 기존 계정의 알림 설정을 그 계정의 활성 기기마다 옮깁니다(D157 ③, Endstate E5). 비활성 기기는 미정으로 둡니다.
-- 새 server가 기기 칸을 읽기 전에 적용합니다(D110). 동작 PR의 migration이 같은 옮기기를 한 번 더 합니다(AQ4-S3).
UPDATE devices AS d
SET notify_status = p.notify_status, notify_time = p.notify_time
FROM profiles AS p
WHERE p.account_id = d.account_id AND d.active;

-- 발송 Job이 기기 칸으로 대상을 고를 때 쓰는 index입니다.
CREATE INDEX devices_notify_enabled_idx ON devices (account_id) WHERE active AND notify_status = 'enabled';

-- +goose Down
-- 토큰 없는 기기는 옛 표 모양(토큰 필수)에 둘 수 없어 지웁니다. 알림 설정은 프로필에 남아 있습니다.
DROP INDEX devices_notify_enabled_idx;
DELETE FROM devices WHERE fcm_token IS NULL;
ALTER TABLE devices
    DROP CONSTRAINT devices_notify_time_step,
    DROP CONSTRAINT devices_notify_status_time,
    DROP CONSTRAINT devices_findable,
    DROP CONSTRAINT devices_token_together,
    DROP COLUMN notify_time,
    DROP COLUMN notify_status,
    DROP COLUMN session_family_id,
    DROP COLUMN installation_id,
    ALTER COLUMN token_hash SET NOT NULL,
    ALTER COLUMN fcm_token SET NOT NULL;
