-- +goose Up
-- 새 server가 기기 알림 칸을 읽기 시작하는 migration입니다(D157 ③④, AQ4-S3).

-- migration 00031 뒤 이 migration 전까지 기기 알림 칸을 쓰는 코드가 없었으므로, 그사이 옛 server로 바뀐 프로필 값까지
-- 계정의 활성 기기에 다시 옮깁니다. 이 migration 뒤로 프로필의 알림 칸은 읽지 않습니다.
UPDATE devices AS d
SET notify_status = p.notify_status, notify_time = p.notify_time
FROM profiles AS p
WHERE p.account_id = d.account_id AND d.active;

-- 발송 기록을 (계정, 현지 날짜)에서 (기기, 현지 날짜)로 바꿉니다. 기기마다 알림 시각이 다르기 때문입니다.
-- 기존 기록은 그 계정의 활성 기기마다 한 행으로 옮겨, 배포한 날 이미 보낸 기기에 다시 보내지 않습니다.
-- 활성 기기가 없는 계정의 기록은 보낼 곳이 없어 옮기지 않습니다. device_id는 기기 행이 retention으로 지워져도
-- 30일 기록으로 남으므로 FK를 두지 않습니다. 계정 FK, 지운 계정 trigger, claimed_at index는 그대로입니다.
ALTER TABLE notification_log
    DROP CONSTRAINT notification_log_pkey,
    ADD COLUMN device_id uuid;

INSERT INTO notification_log (device_id, account_id, local_date, result, claimed_at, sent_at)
SELECT d.id, l.account_id, l.local_date, l.result, l.claimed_at, l.sent_at
FROM notification_log AS l
JOIN devices AS d ON d.account_id = l.account_id AND d.active
WHERE l.device_id IS NULL;

DELETE FROM notification_log WHERE device_id IS NULL;

ALTER TABLE notification_log
    ALTER COLUMN device_id SET NOT NULL,
    ADD PRIMARY KEY (device_id, local_date);

-- 계정 삭제가 계정의 기록을 지울 때 씁니다(PK가 기기 기준이 되어 계정 id로 찾는 index가 따로 필요함).
CREATE INDEX notification_log_account_idx ON notification_log (account_id);

-- +goose Down
-- 기기별 기록을 (계정, 현지 날짜)마다 한 행으로 되돌립니다. 보낸 기록이 있으면 그 행, 없으면 가장 늦게 claim한 행을 남깁니다.
DROP INDEX notification_log_account_idx;
ALTER TABLE notification_log DROP CONSTRAINT notification_log_pkey;

DELETE FROM notification_log
WHERE ctid NOT IN (
    SELECT DISTINCT ON (account_id, local_date) ctid
    FROM notification_log
    ORDER BY account_id, local_date, (result = 'sent') DESC, claimed_at DESC
);

ALTER TABLE notification_log
    DROP COLUMN device_id,
    ADD PRIMARY KEY (account_id, local_date);
