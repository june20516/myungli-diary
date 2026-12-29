// Package report는 한 번 사서 받는 콘텐츠의 주문, 티켓, 리포트를 다룹니다(D164, #1906).
// 구매자는 앱 계정과 따로이고, 산 곳(지금은 토스)의 식별키로 구분합니다.
package report

import (
	"crypto/rand"
	"encoding/json"
	"errors"
	"fmt"
	"math/big"
	"time"

	"github.com/google/uuid"

	"github.com/june20516/myungli-diary/server/internal/profile"
)

// ChannelToss는 토스 미니앱에서 산 주문입니다.
const ChannelToss = "toss"

// NewYear2027은 2027년 신년 리포트의 콘텐츠 id입니다.
const NewYear2027 = "new-year-2027"

// Status는 리포트의 상태입니다.
type Status string

// 리포트의 상태입니다. 계약 ContentReportStatus와 같습니다.
const (
	StatusMaking   Status = "making"
	StatusReady    Status = "ready"
	StatusFailed   Status = "failed"
	StatusRefunded Status = "refunded"
)

const (
	// StalledAfter가 지나도 끝나지 않은 리포트는 만들다가 멈춘 것으로 보고 failed로 다룹니다.
	StalledAfter = 2 * time.Minute
	// RefundedRetention은 환불된 리포트의 개인정보를 지우기까지의 기간입니다.
	RefundedRetention = 30 * 24 * time.Hour
)

var (
	// ErrTicketNotFound는 티켓이 없거나 이 구매자의 것이 아니라는 뜻입니다.
	ErrTicketNotFound = errors.New("티켓을 찾을 수 없습니다")
	// ErrReportNotFound는 리포트가 없거나, 지웠거나, 이 구매자가 볼 수 없다는 뜻입니다.
	ErrReportNotFound = errors.New("리포트를 찾을 수 없습니다")
	// ErrOrderNotFound는 주문이 없거나 이 구매자의 것이 아니라는 뜻입니다.
	ErrOrderNotFound = errors.New("주문을 찾을 수 없습니다")
	// ErrOrderPending은 산 곳에서 결제를 아직 확인하지 못했다는 뜻입니다.
	ErrOrderPending = errors.New("주문 확인이 끝나지 않았습니다")
	// ErrOrderRefunded는 환불된 주문이거나 환불로 거둔 티켓이라는 뜻입니다.
	ErrOrderRefunded = errors.New("환불된 주문입니다")
)

// Content는 살 수 있는 콘텐츠입니다.
type Content struct {
	ID string
	// EraseAt은 이 콘텐츠로 만든 리포트의 개인정보와 본문을 지우는 시각입니다.
	EraseAt time.Time
}

// kst는 콘텐츠의 날짜 기준인 한국 시각입니다. 한국은 일광 절약 시간이 없습니다.
var kst = time.FixedZone("Asia/Seoul", 9*60*60)

// Contents는 살 수 있는 콘텐츠를 id로 돌려줍니다.
func Contents() map[string]Content {
	return map[string]Content{
		NewYear2027: {ID: NewYear2027, EraseAt: time.Date(2029, time.February, 4, 0, 0, 0, 0, kst)},
	}
}

// Order는 산 곳에서 결제를 확인한 주문입니다.
type Order struct {
	BuyerID   uuid.UUID
	Channel   string
	OrderID   string
	SKU       string
	ContentID string
}

// Ticket은 콘텐츠 하나를 한 번 쓰는 티켓입니다.
type Ticket struct {
	ID        uuid.UUID
	ContentID string
	CreatedAt time.Time
	// ReportNumber는 이 티켓으로 만든 리포트의 번호입니다. 쓰지 않은 티켓이면 비어 있습니다.
	ReportNumber string
}

// Subject는 리포트의 주인공입니다.
type Subject struct {
	Name  string
	Birth profile.Birth
	// BornOn은 태어난 날의 양력 날짜입니다. 이 값을 저장하기 전에 만든 리포트를 읽으면 비어 있습니다.
	BornOn time.Time
}

// Report는 구매자가 받은 리포트입니다.
type Report struct {
	ID        uuid.UUID
	Number    string
	ContentID string
	Status    Status
	Subject   Subject
	// Body는 만든 글입니다. ready일 때만 있고, 목록에는 없습니다.
	Body      json.RawMessage
	CreatedAt time.Time
	StartedAt time.Time
	EraseAt   time.Time
}

// numberAlphabet은 리포트 번호에 쓰는 글자입니다. 헷갈리는 0, O, 1, I, L을 뺐습니다.
const (
	numberAlphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"
	numberLength   = 12
)

// newNumber는 짐작할 수 없는 리포트 번호를 만듭니다.
func newNumber() (string, error) {
	number := make([]byte, numberLength)
	for i := range number {
		n, err := rand.Int(rand.Reader, big.NewInt(int64(len(numberAlphabet))))
		if err != nil {
			return "", fmt.Errorf("리포트 번호 만들기: %w", err)
		}
		number[i] = numberAlphabet[n.Int64()]
	}
	return string(number), nil
}
