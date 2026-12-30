package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
	openapi_types "github.com/oapi-codegen/runtime/types"

	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
	"github.com/june20516/myungli-diary/server/internal/httpapi/problem"
	"github.com/june20516/myungli-diary/server/internal/report"
)

// ContentShop은 콘텐츠 operation이 쓰는 구매자, 주문, 티켓, 리포트 서비스입니다. *report.Service가 만족합니다.
type ContentShop interface {
	SignIn(ctx context.Context, code string) (uuid.UUID, error)
	ConfirmOrder(ctx context.Context, buyerID uuid.UUID, orderID string) (report.Ticket, error)
	Tickets(ctx context.Context, buyerID uuid.UUID) ([]report.Ticket, error)
	CheckSubject(ctx context.Context, subject report.Subject) (report.Subject, error)
	Create(ctx context.Context, buyerID, ticketID uuid.UUID, subject report.Subject) (report.Report, bool, error)
	Reports(ctx context.Context, buyerID uuid.UUID) ([]report.Report, error)
	Report(ctx context.Context, buyerID uuid.UUID, number string) (report.Report, error)
	Retry(ctx context.Context, buyerID uuid.UUID, number string) (report.Report, error)
	Delete(ctx context.Context, buyerID uuid.UUID, number string) error
}

var _ ContentShop = (*report.Service)(nil)

// BuyerTokenIssuer는 콘텐츠 구매자 토큰을 발급합니다. *token.AccessIssuer가 만족합니다.
type BuyerTokenIssuer interface {
	IssueBuyer(buyerID uuid.UUID) (string, time.Time, error)
}

// 결제 전 확인(checkContentReport)의 구매자별 요청 한도입니다. 엔진을 부르므로 한 사람이 되풀이하지 못하게 합니다.
const (
	buyerCheckLimit  = 30
	buyerCheckWindow = time.Minute
)

// errNoBuyer는 buyerAuth 없이 핸들러에 닿은 조립 버그입니다.
var errNoBuyer = errors.New("구매자 인증 없이 콘텐츠 핸들러에 닿았습니다")

// contentShop은 구매자와 서비스를 꺼냅니다. 토스 설정이 없는 환경이면 503입니다.
func (a *API) contentShop(ctx context.Context) (ContentShop, uuid.UUID, error) {
	if a.ContentShop == nil {
		return nil, uuid.Nil, newError(problem.ServiceUnavailable, "Service unavailable")
	}
	buyerID, ok := buyerFrom(ctx)
	if !ok {
		return nil, uuid.Nil, errNoBuyer
	}
	return a.ContentShop, buyerID, nil
}

// CreateTossContentSession은 토스 인증 코드로 구매자를 확인하고 구매자 토큰을 줍니다.
func (a *API) CreateTossContentSession(ctx context.Context, req gen.CreateTossContentSessionRequestObject) (gen.CreateTossContentSessionResponseObject, error) {
	if a.ContentShop == nil {
		return nil, newError(problem.ServiceUnavailable, "Service unavailable")
	}
	buyerID, err := a.ContentShop.SignIn(ctx, req.Body.Code)
	if err != nil {
		return nil, err
	}
	raw, expiresAt, err := a.BuyerTokens.IssueBuyer(buyerID)
	if err != nil {
		return nil, err
	}
	return gen.CreateTossContentSession200JSONResponse{AccessToken: raw, ExpiresAt: expiresAt}, nil
}

// ConfirmContentOrder는 주문을 확인하고 티켓을 지급합니다.
func (a *API) ConfirmContentOrder(ctx context.Context, req gen.ConfirmContentOrderRequestObject) (gen.ConfirmContentOrderResponseObject, error) {
	shop, buyerID, err := a.contentShop(ctx)
	if err != nil {
		return nil, err
	}
	ticket, err := shop.ConfirmOrder(ctx, buyerID, req.Body.OrderId)
	if err != nil {
		return nil, err
	}
	return gen.ConfirmContentOrder200JSONResponse(toContentTicket(ticket)), nil
}

// ListContentTickets는 쓰지 않은 티켓을 돌려줍니다.
func (a *API) ListContentTickets(ctx context.Context, _ gen.ListContentTicketsRequestObject) (gen.ListContentTicketsResponseObject, error) {
	shop, buyerID, err := a.contentShop(ctx)
	if err != nil {
		return nil, err
	}
	tickets, err := shop.Tickets(ctx, buyerID)
	if err != nil {
		return nil, err
	}
	items := make([]gen.ContentTicket, len(tickets))
	for i, ticket := range tickets {
		items[i] = toContentTicket(ticket)
	}
	return gen.ListContentTickets200JSONResponse{Items: items}, nil
}

// CheckContentReport는 결제 전에 이름과 사주 정보를 확인합니다. 아무것도 저장하지 않습니다.
func (a *API) CheckContentReport(ctx context.Context, req gen.CheckContentReportRequestObject) (gen.CheckContentReportResponseObject, error) {
	shop, buyerID, err := a.contentShop(ctx)
	if err != nil {
		return nil, err
	}
	allowed, retryAfter, err := a.BuyerLimiter.Allow(ctx, "checkContentReport:"+buyerID.String(), buyerCheckLimit, buyerCheckWindow)
	if err != nil {
		return nil, fmt.Errorf("구매자 요청 한도 확인: %w", err)
	}
	if !allowed {
		limited := newError(problem.RateLimited, "Too many requests")
		limited.RetryAfter = ceilSeconds(retryAfter)
		return nil, limited
	}
	subject, err := toSubject(req.Body.Name, req.Body.Birth)
	if err != nil {
		return nil, err
	}
	checked, err := shop.CheckSubject(ctx, subject)
	if err != nil {
		return nil, err
	}
	return gen.CheckContentReport200JSONResponse{SolarBirthDate: openapi_types.Date{Time: checked.BornOn}}, nil
}

// CreateContentReport는 티켓 한 장으로 리포트를 만듭니다. 같은 티켓이면 처음 만든 리포트를 200으로 돌려줍니다.
func (a *API) CreateContentReport(ctx context.Context, req gen.CreateContentReportRequestObject) (gen.CreateContentReportResponseObject, error) {
	shop, buyerID, err := a.contentShop(ctx)
	if err != nil {
		return nil, err
	}
	subject, err := toSubject(req.Body.Name, req.Body.Birth)
	if err != nil {
		return nil, err
	}
	made, created, err := shop.Create(ctx, buyerID, req.Body.TicketId, subject)
	if err != nil {
		return nil, err
	}
	out, err := toContentReport(made)
	if err != nil {
		return nil, err
	}
	if created {
		return gen.CreateContentReport201JSONResponse(out), nil
	}
	return gen.CreateContentReport200JSONResponse(out), nil
}

// ListContentReports는 구매자가 볼 수 있는 리포트를 돌려줍니다. 본문 대신 달력 무늬를 그릴 값만 담습니다.
func (a *API) ListContentReports(ctx context.Context, _ gen.ListContentReportsRequestObject) (gen.ListContentReportsResponseObject, error) {
	shop, buyerID, err := a.contentShop(ctx)
	if err != nil {
		return nil, err
	}
	reports, err := shop.Reports(ctx, buyerID)
	if err != nil {
		return nil, err
	}
	items := make([]gen.ContentReportSummary, len(reports))
	for i, r := range reports {
		full, err := toContentReport(r)
		if err != nil {
			return nil, err
		}
		items[i] = gen.ContentReportSummary{
			Number: full.Number, ContentId: full.ContentId, Status: full.Status,
			Name: full.Name, Birth: full.Birth, CreatedAt: full.CreatedAt, ExpiresAt: full.ExpiresAt,
			SolarBirthDate: full.SolarBirthDate, DayLevels: dayLevels(full.NewYear), Title: reportTitle(full.NewYear),
		}
	}
	return gen.ListContentReports200JSONResponse{Items: items}, nil
}

// GetContentReport는 리포트 하나를 본문과 함께 돌려줍니다.
func (a *API) GetContentReport(ctx context.Context, req gen.GetContentReportRequestObject) (gen.GetContentReportResponseObject, error) {
	shop, buyerID, err := a.contentShop(ctx)
	if err != nil {
		return nil, err
	}
	found, err := shop.Report(ctx, buyerID, req.Number)
	if err != nil {
		return nil, err
	}
	out, err := toContentReport(found)
	if err != nil {
		return nil, err
	}
	return gen.GetContentReport200JSONResponse(out), nil
}

// RetryContentReport는 실패한 리포트를 티켓 없이 다시 만듭니다.
func (a *API) RetryContentReport(ctx context.Context, req gen.RetryContentReportRequestObject) (gen.RetryContentReportResponseObject, error) {
	shop, buyerID, err := a.contentShop(ctx)
	if err != nil {
		return nil, err
	}
	made, err := shop.Retry(ctx, buyerID, req.Number)
	if err != nil {
		return nil, err
	}
	out, err := toContentReport(made)
	if err != nil {
		return nil, err
	}
	return gen.RetryContentReport200JSONResponse(out), nil
}

// DeleteContentReport는 리포트의 개인정보와 본문을 지웁니다.
func (a *API) DeleteContentReport(ctx context.Context, req gen.DeleteContentReportRequestObject) (gen.DeleteContentReportResponseObject, error) {
	shop, buyerID, err := a.contentShop(ctx)
	if err != nil {
		return nil, err
	}
	if err := shop.Delete(ctx, buyerID, req.Number); err != nil {
		return nil, err
	}
	return gen.DeleteContentReport204Response{}, nil
}

func toSubject(name string, birth gen.Birth) (report.Subject, error) {
	converted, err := toBirth(birth)
	if err != nil {
		return report.Subject{}, err
	}
	return report.Subject{Name: name, Birth: converted}, nil
}

func toContentTicket(t report.Ticket) gen.ContentTicket {
	out := gen.ContentTicket{Id: t.ID, ContentId: t.ContentID, CreatedAt: t.CreatedAt}
	if t.ReportNumber != "" {
		out.ReportNumber = &t.ReportNumber
	}
	return out
}

// toContentReport는 리포트를 응답으로 바꿉니다. 본문은 ready일 때만 있고, 저장한 그대로 내보냅니다.
func toContentReport(r report.Report) (gen.ContentReport, error) {
	out := gen.ContentReport{
		Number: r.Number, ContentId: r.ContentID, Status: gen.ContentReportStatus(r.Status),
		Name: r.Subject.Name, Birth: toGenBirth(r.Subject.Birth), CreatedAt: r.CreatedAt, ExpiresAt: r.EraseAt,
	}
	if bornOn := r.Subject.BornOn; !bornOn.IsZero() {
		out.SolarBirthDate = &openapi_types.Date{Time: bornOn}
	}
	if r.Status != report.StatusReady {
		return out, nil
	}
	if r.ContentID != report.NewYear2027 {
		return gen.ContentReport{}, fmt.Errorf("모르는 콘텐츠 %q의 리포트입니다", r.ContentID)
	}
	if err := json.Unmarshal(r.Body, &out.NewYear); err != nil {
		return gen.ContentReport{}, fmt.Errorf("저장한 리포트 읽기: %w", err)
	}
	return out, nil
}

// reportTitle은 목록에 보이는 그해의 제목입니다. 본문이 없으면 nil입니다.
func reportTitle(body *gen.NewYearReport) *string {
	if body == nil {
		return nil
	}
	var title strings.Builder
	for _, segment := range body.Theme.Title.Segments {
		title.WriteString(segment.Text)
	}
	out := title.String()
	return &out
}

// dayLevelLetters는 목록의 달력 무늬에서 하루의 등급을 나타내는 글자입니다(계약 ContentReportSummary.dayLevels).
var dayLevelLetters = map[gen.LuckLevel]byte{"very_good": 'v', "good": 'g', "neutral": 'n', "caution": 'c'}

// dayLevels는 본문의 하루하루 등급을 한 글자씩 잇습니다. 본문이 없으면 nil입니다.
func dayLevels(body *gen.NewYearReport) *string {
	if body == nil {
		return nil
	}
	letters := make([]byte, len(body.Calendar.Days))
	for i, day := range body.Calendar.Days {
		letters[i] = dayLevelLetters[day.LuckLevel]
	}
	out := string(letters)
	return &out
}
