-- 콘텐츠 구매자, 주문, 티켓, 리포트 쿼리입니다(D164, #1906).

-- name: UpsertBuyer :one
INSERT INTO content_buyers (id, channel, external_key, created_at, last_seen_at)
VALUES (@id, @channel, @external_key, @now, @now)
ON CONFLICT (channel, external_key) DO UPDATE SET last_seen_at = excluded.last_seen_at
RETURNING id;

-- name: GetBuyerKey :one
SELECT external_key FROM content_buyers WHERE id = @id;

-- name: InsertOrder :execrows
INSERT INTO content_orders (id, channel, external_id, sku, content_id, buyer_id, created_at, checked_at)
VALUES (@id, @channel, @external_id, @sku, @content_id, @buyer_id, @now, @now)
ON CONFLICT (channel, external_id) DO NOTHING;

-- name: GetOrder :one
SELECT * FROM content_orders WHERE channel = @channel AND external_id = @external_id;

-- name: InsertTicket :exec
INSERT INTO content_tickets (id, content_id, buyer_id, order_id, created_at)
VALUES (@id, @content_id, @buyer_id, @order_id, @now);

-- name: GetTicketByOrder :one
SELECT t.*, r.number AS report_number
FROM content_tickets t LEFT JOIN content_reports r ON r.ticket_id = t.id
WHERE t.order_id = @order_id;

-- name: ListUnusedTickets :many
SELECT * FROM content_tickets
WHERE buyer_id = @buyer_id AND used_at IS NULL AND revoked_at IS NULL
ORDER BY created_at, id;

-- name: GetTicketForUpdate :one
SELECT * FROM content_tickets WHERE id = @id AND buyer_id = @buyer_id FOR UPDATE;

-- name: MarkTicketUsed :exec
UPDATE content_tickets SET used_at = @now WHERE id = @id;

-- name: InsertReport :one
INSERT INTO content_reports (id, number, content_id, ticket_id, status, name, birth, solar_birth_date, created_at, started_at, erase_at)
VALUES (@id, @number, @content_id, @ticket_id, 'making', @name, @birth, @solar_birth_date, @now, @now, @erase_at)
RETURNING *;

-- name: InsertReportViewer :exec
INSERT INTO content_report_viewers (report_id, buyer_id) VALUES (@report_id, @buyer_id);

-- name: GetReportByTicket :one
SELECT * FROM content_reports WHERE ticket_id = @ticket_id;

-- name: ListReports :many
SELECT r.* FROM content_reports r JOIN content_report_viewers v ON v.report_id = r.id
WHERE v.buyer_id = @buyer_id AND r.erased_at IS NULL AND r.erase_at > @now
ORDER BY r.created_at DESC, r.id DESC;

-- name: GetReport :one
SELECT r.* FROM content_reports r JOIN content_report_viewers v ON v.report_id = r.id
WHERE r.number = @number AND v.buyer_id = @buyer_id AND r.erased_at IS NULL AND r.erase_at > @now;

-- name: SetSolarBirthDate :exec
UPDATE content_reports SET solar_birth_date = @solar_birth_date WHERE id = @id AND erased_at IS NULL;

-- name: FinishReport :execrows
-- 만드는 중에 지우거나 환불한 리포트, 그 사이 다시 만들기 시작한 리포트는 바꾸지 않습니다.
UPDATE content_reports SET status = @status, body = @body
WHERE id = @id AND status = 'making' AND started_at = @started_at AND erased_at IS NULL;

-- name: RestartReport :one
-- 실패했거나, 만들다가 멈춘(stalled_before 전에 시작한) 리포트만 다시 시작합니다.
UPDATE content_reports SET status = 'making', started_at = @now
WHERE id = @id AND erased_at IS NULL
  AND (status = 'failed' OR (status = 'making' AND started_at < @stalled_before))
RETURNING *;

-- name: EraseReport :execrows
UPDATE content_reports r SET name = NULL, birth = NULL, solar_birth_date = NULL, body = NULL, erased_at = @now
FROM content_report_viewers v
WHERE v.report_id = r.id AND v.buyer_id = @buyer_id AND r.number = @number AND r.erased_at IS NULL AND r.erase_at > @now;

-- name: ListOrdersToRecheck :many
SELECT external_id FROM content_orders
WHERE buyer_id = @buyer_id AND refunded_at IS NULL AND checked_at < @checked_before
ORDER BY checked_at;

-- name: TouchOrder :exec
UPDATE content_orders SET checked_at = @now WHERE channel = @channel AND external_id = @external_id;

-- name: RefundOrder :one
UPDATE content_orders SET refunded_at = @now, checked_at = @now
WHERE channel = @channel AND external_id = @external_id AND refunded_at IS NULL
RETURNING id;

-- name: RevokeTicketByOrder :exec
UPDATE content_tickets SET revoked_at = @now WHERE order_id = @order_id AND revoked_at IS NULL;

-- name: CloseReportByOrder :exec
UPDATE content_reports SET status = 'refunded', body = NULL, erase_at = least(erase_at, @erase_at)
WHERE ticket_id = (SELECT id FROM content_tickets WHERE order_id = @order_id);
