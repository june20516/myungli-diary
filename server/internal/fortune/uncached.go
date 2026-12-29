package fortune

import (
	"context"

	"github.com/june20516/myungli-diary/server/internal/gen/enginev1"
	"github.com/june20516/myungli-diary/server/internal/profile"
)

// 이 파일의 호출은 캐시와 singleflight 없이 엔진에 바로 묻습니다.
// 앱 계정이 없는 요청(미리보기, 콘텐츠 리포트)처럼 출생 정보에서 되찾을 수 있는 값(birth_hash)을 저장하면 안 될 때 씁니다(D50).

// ChartUncached는 Chart와 같은 요청입니다.
func (s *Service) ChartUncached(ctx context.Context, b profile.Birth, asOf profile.LocalDate) (*enginev1.ChartResponse, error) {
	info, err := s.uncachedBirth(ctx, b)
	if err != nil {
		return nil, err
	}
	return s.engine.GetChart(ctx, &enginev1.ChartRequest{Birth: info, AsOf: toLocalDate(asOf)})
}

// DailyUncached는 Daily와 같은 요청입니다.
func (s *Service) DailyUncached(ctx context.Context, b profile.Birth, date profile.LocalDate, currentTimezone string) (*enginev1.DailyResponse, error) {
	info, err := s.uncachedBirth(ctx, b)
	if err != nil {
		return nil, err
	}
	return s.engine.GetDaily(ctx, dailyRequest(info, date, currentTimezone))
}

// MonthUncached는 Month와 같은 요청입니다.
func (s *Service) MonthUncached(ctx context.Context, b profile.Birth, year, month int, currentTimezone string) (*enginev1.MonthResponse, error) {
	info, err := s.uncachedBirth(ctx, b)
	if err != nil {
		return nil, err
	}
	return s.engine.GetMonthCalendar(ctx, &enginev1.MonthRequest{
		Birth: info, Year: toInt32(year), Month: toInt32(month), CurrentTimezone: currentTimezone,
	})
}

// YearLuckUncached는 한 해와 열두 달의 풀이입니다. 한 해는 입춘 무렵에 시작합니다.
func (s *Service) YearLuckUncached(ctx context.Context, b profile.Birth, year int) (*enginev1.YearLuckResponse, error) {
	info, err := s.uncachedBirth(ctx, b)
	if err != nil {
		return nil, err
	}
	return s.engine.GetYearLuck(ctx, &enginev1.YearLuckRequest{Birth: info, Year: toInt32(year)})
}

// uncachedBirth는 server가 다룰 수 있는 규칙 버전의 엔진인지 확인하고 출생 정보를 엔진 요청으로 바꿉니다.
func (s *Service) uncachedBirth(ctx context.Context, b profile.Birth) (*enginev1.BirthInfo, error) {
	if _, err := s.currentRuleset(ctx); err != nil {
		return nil, err
	}
	return toBirthInfo(b)
}
