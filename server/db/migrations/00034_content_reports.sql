-- 콘텐츠, 티켓, 리포트의 저장 구조입니다(D164, #1906).
-- 구매자는 앱 계정과 따로입니다. 앱 계정에 연결하는 기능은 content_report_viewers에 볼 수 있는 사람을 더하는 일이 됩니다.

-- +goose Up
CREATE TABLE content_buyers (
    id           uuid        PRIMARY KEY,
    channel      text        NOT NULL CHECK (channel IN ('toss')),
    -- 산 곳의 식별키입니다. 토스는 미니앱마다 고유하고 개인정보가 없는 값입니다.
    external_key text        NOT NULL,
    created_at   timestamptz NOT NULL,
    last_seen_at timestamptz NOT NULL,
    UNIQUE (channel, external_key)
);

CREATE TABLE content_orders (
    id           uuid        PRIMARY KEY,
    channel      text        NOT NULL CHECK (channel IN ('toss')),
    external_id  text        NOT NULL,
    sku          text        NOT NULL,
    content_id   text        NOT NULL,
    buyer_id     uuid        NOT NULL REFERENCES content_buyers (id) ON DELETE RESTRICT,
    created_at   timestamptz NOT NULL,
    -- 산 곳에 주문 상태를 마지막으로 확인한 시각입니다. 환불 확인이 하루에 한 번만 다시 묻는 데 씁니다.
    checked_at   timestamptz NOT NULL,
    refunded_at  timestamptz,
    UNIQUE (channel, external_id)
);
CREATE INDEX content_orders_buyer_idx ON content_orders (buyer_id);

CREATE TABLE content_tickets (
    id         uuid        PRIMARY KEY,
    content_id text        NOT NULL,
    buyer_id   uuid        NOT NULL REFERENCES content_buyers (id) ON DELETE RESTRICT,
    -- 주문 하나에 티켓 한 장입니다.
    order_id   uuid        NOT NULL UNIQUE REFERENCES content_orders (id) ON DELETE RESTRICT,
    created_at timestamptz NOT NULL,
    used_at    timestamptz,
    revoked_at timestamptz
);
CREATE INDEX content_tickets_buyer_idx ON content_tickets (buyer_id, created_at);

CREATE TABLE content_reports (
    id         uuid        PRIMARY KEY,
    number     text        NOT NULL UNIQUE CHECK (number ~ '^[2-9A-HJ-KM-NP-Z]{12}$'),
    content_id text        NOT NULL,
    -- 티켓 하나에 리포트 하나입니다.
    ticket_id  uuid        NOT NULL UNIQUE REFERENCES content_tickets (id) ON DELETE RESTRICT,
    status     text        NOT NULL CHECK (status IN ('making', 'ready', 'failed', 'refunded')),
    name       text,
    birth      jsonb,
    body       jsonb,
    created_at timestamptz NOT NULL,
    -- 만들기를 (다시) 시작한 시각입니다. 만들다가 server가 꺼진 리포트를 실패로 보는 데 씁니다.
    started_at timestamptz NOT NULL,
    erase_at   timestamptz NOT NULL,
    erased_at  timestamptz,
    CONSTRAINT content_reports_ready_has_body CHECK (status <> 'ready' OR erased_at IS NOT NULL OR body IS NOT NULL),
    -- 지우기 전에는 이름과 사주 정보가 있고, 지운 뒤에는 이름, 사주 정보, 본문이 모두 없습니다.
    CONSTRAINT content_reports_erased CHECK (
        CASE WHEN erased_at IS NULL
             THEN name IS NOT NULL AND birth IS NOT NULL
             ELSE name IS NULL AND birth IS NULL AND body IS NULL
        END
    )
);
CREATE INDEX content_reports_erase_idx ON content_reports (erase_at) WHERE erased_at IS NULL;

CREATE TABLE content_report_viewers (
    report_id uuid NOT NULL REFERENCES content_reports (id) ON DELETE CASCADE,
    buyer_id  uuid NOT NULL REFERENCES content_buyers (id) ON DELETE RESTRICT,
    PRIMARY KEY (report_id, buyer_id)
);
CREATE INDEX content_report_viewers_buyer_idx ON content_report_viewers (buyer_id);

-- +goose Down
DROP TABLE content_report_viewers;
DROP TABLE content_reports;
DROP TABLE content_tickets;
DROP TABLE content_orders;
DROP TABLE content_buyers;
