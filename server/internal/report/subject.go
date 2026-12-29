package report

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/june20516/myungli-diary/server/internal/engine"
	"github.com/june20516/myungli-diary/server/internal/gen/enginev1"
	"github.com/june20516/myungli-diary/server/internal/profile"
	"github.com/june20516/myungli-diary/server/internal/profile/honorific"
)

const (
	// nameLanguage는 부를 이름의 규칙을 고르는 언어입니다. 토스판은 한국어뿐이고, 한국어 상한은 열 글자입니다(AQ8-R7).
	nameLanguage = "ko"
	// minAge는 리포트를 만들 수 있는 가장 어린 만 나이입니다(AQ8-R2).
	minAge = 14
)

// ErrTooYoung은 만드는 날(한국 시각)에 만 14세가 되지 않은 사람의 생년월일이라는 뜻입니다.
var ErrTooYoung = errors.New("만 14세가 되지 않은 사람의 생년월일입니다")

// Engine은 사주 정보를 확인하는 데 쓰는 엔진 호출입니다.
// 이름과 사주 확인은 아무것도 저장하지 않으므로 출생 정보의 지문을 남기는 결과 캐시를 거치지 않아야 합니다(D50).
type Engine interface {
	ChartUncached(ctx context.Context, birth profile.Birth, asOf profile.LocalDate) (*enginev1.ChartResponse, error)
	ConvertLunarDate(ctx context.Context, req *enginev1.LunarDateRequest) (*enginev1.LunarDateResponse, error)
}

// CheckSubject는 이름과 사주 정보로 리포트를 만들 수 있는지 보고, 저장할 모양으로 다듬어 돌려줍니다.
// 어긋나면 *profile.ValidationError나 ErrTooYoung입니다. 아무것도 저장하지 않습니다.
func (s *Service) CheckSubject(ctx context.Context, subject Subject) (Subject, error) {
	name := honorific.Normalize(nameLanguage, subject.Name)
	if name.Rejected != honorific.None {
		return Subject{}, &profile.ValidationError{
			Violation: profile.HonorificRejected, Honorific: name.Rejected, Fields: []profile.FieldViolation{{Field: "/name"}},
		}
	}
	birth, err := profile.ValidateBirth(subject.Birth, "/birth")
	if err != nil {
		return Subject{}, err
	}
	today := s.clk.Now().In(kst)
	born, err := s.solarBirthday(ctx, birth)
	if err != nil {
		return Subject{}, err
	}
	if born.AddDate(minAge, 0, 0).After(today) {
		return Subject{}, ErrTooYoung
	}
	asOf := profile.LocalDate{Year: today.Year(), Month: int(today.Month()), Day: today.Day()}
	if _, err := s.engine.ChartUncached(ctx, birth, asOf); err != nil {
		return Subject{}, profile.EngineBirthViolation(err, "/birth")
	}
	return Subject{Name: name.Value, Birth: birth, BornOn: born}, nil
}

// solarBirthday는 태어난 날의 양력 날짜(한국 시각 0시)를 돌려줍니다.
func (s *Service) solarBirthday(ctx context.Context, birth profile.Birth) (time.Time, error) {
	date := birth.Date
	if birth.Calendar == profile.CalendarLunar {
		converted, err := s.engine.ConvertLunarDate(ctx, &enginev1.LunarDateRequest{
			Date:        &enginev1.LocalDate{Year: int32(date.Year), Month: int32(date.Month), Day: int32(date.Day)}, //nolint:gosec // 계약 검증이 날짜의 범위를 보장합니다.
			IsLeapMonth: birth.IsLeapMonth,
		})
		if errors.Is(err, engine.ErrInvalidArgument) || errors.Is(err, engine.ErrOutOfRange) {
			return time.Time{}, profile.EngineBirthViolation(err, "/birth")
		}
		if err != nil {
			return time.Time{}, fmt.Errorf("음력 생일 변환: %w", err)
		}
		solar := converted.GetSolar()
		date = profile.LocalDate{Year: int(solar.GetYear()), Month: int(solar.GetMonth()), Day: int(solar.GetDay())}
	}
	return time.Date(date.Year, time.Month(date.Month), date.Day, 0, 0, 0, 0, kst), nil
}
