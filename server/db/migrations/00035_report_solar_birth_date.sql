-- 태어난 날의 양력 날짜입니다. 음력과 양력으로 다르게 넣은 같은 생일을 견주는 데 씁니다(#1988).
-- 전에 만든 리포트는 비어 있고, 목록이나 리포트를 읽을 때 채웁니다. 사주 정보와 함께 지웁니다.

-- +goose Up
ALTER TABLE content_reports ADD COLUMN solar_birth_date date,
    ADD CONSTRAINT content_reports_erased_solar_birth_date CHECK (erased_at IS NULL OR solar_birth_date IS NULL);

-- +goose Down
ALTER TABLE content_reports DROP COLUMN solar_birth_date;
