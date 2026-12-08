-- 셀프 테스트 참여 집계 표입니다(#1502). 숫자만 있고 계정, IP, 시각 열이 없어 개인 정보가 없으며, 보관 기간 정리(retention) 대상이 아닙니다.

-- +goose Up
CREATE TABLE self_test_counts (
    test_id   text   NOT NULL,
    result_id text   NOT NULL,
    count     bigint NOT NULL CHECK (count >= 0),
    PRIMARY KEY (test_id, result_id)
);

-- +goose Down
DROP TABLE self_test_counts;
