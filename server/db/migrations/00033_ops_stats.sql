-- 운영 지표 보기(server ops stats, #1831)의 감사 동작과 읽기 권한입니다.

-- +goose Up
ALTER TABLE ops_audit DROP CONSTRAINT ops_audit_action_check;
ALTER TABLE ops_audit ADD CONSTRAINT ops_audit_action_check
    CHECK (action IN ('account_show', 'grant', 'revoke', 'content_view', 'audit_list', 'stats', 'denied'));

-- 알림 지표가 세는 칸만 엽니다. 알림 token과 알림 시각, 발송 기록의 계정과 기기는 계속 읽지 못합니다.
GRANT SELECT (notify_status) ON devices TO myungli_ops;
GRANT SELECT (result, claimed_at) ON notification_log TO myungli_ops;

-- +goose Down
REVOKE SELECT (result, claimed_at) ON notification_log FROM myungli_ops;
REVOKE SELECT (notify_status) ON devices FROM myungli_ops;

-- 이미 남은 stats 감사 행은 보관 의무가 있어 지우지 않습니다. 그래서 있던 행은 검사하지 않고(NOT VALID) 새 행만 막습니다.
ALTER TABLE ops_audit DROP CONSTRAINT ops_audit_action_check;
ALTER TABLE ops_audit ADD CONSTRAINT ops_audit_action_check
    CHECK (action IN ('account_show', 'grant', 'revoke', 'content_view', 'audit_list', 'denied')) NOT VALID;
