// Package newyear는 신년 리포트(D164)의 본문을 만듭니다.
// 엔진의 원국, 해와 달의 풀이, 하루하루의 등급에서 값을 고르고, 고른 값에 맞는 문장을 이어 붙입니다.
package newyear

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"time"

	"golang.org/x/sync/errgroup"

	"github.com/june20516/myungli-diary/server/internal/content"
	"github.com/june20516/myungli-diary/server/internal/gen/enginev1"
	"github.com/june20516/myungli-diary/server/internal/profile"
	"github.com/june20516/myungli-diary/server/internal/report"
	"github.com/june20516/myungli-diary/server/seed"
)

const (
	// language는 리포트의 언어입니다. 한국에서만 팝니다.
	language = "ko"
	// timezone은 날짜를 나누는 시간대입니다.
	timezone = "Asia/Seoul"
	// engineCalls는 리포트 한 편을 만들 때 엔진에 함께 보내는 요청 수입니다.
	engineCalls = 4
)

// Engine은 리포트에 쓰는 엔진 호출입니다. *fortune.Service가 만족합니다. 산 사람의 사주를 캐시에 남기지 않습니다.
type Engine interface {
	ChartUncached(ctx context.Context, birth profile.Birth, asOf profile.LocalDate) (*enginev1.ChartResponse, error)
	YearLuckUncached(ctx context.Context, birth profile.Birth, year int) (*enginev1.YearLuckResponse, error)
	MonthUncached(ctx context.Context, birth profile.Birth, year, month int, timezone string) (*enginev1.MonthResponse, error)
}

// LunarCalendar는 음력 날짜를 양력으로 바꿉니다. *engine.Client가 만족합니다.
type LunarCalendar interface {
	ConvertLunarDate(ctx context.Context, req *enginev1.LunarDateRequest) (*enginev1.LunarDateResponse, error)
}

// Texts는 활성 시드의 문장 틀입니다. *content.Store가 만족합니다.
type Texts interface {
	Active(ctx context.Context) (string, error)
	Templates(ctx context.Context, version, lang string) (content.Templates, error)
}

// Writer는 신년 리포트의 본문을 만듭니다.
type Writer struct {
	engine   Engine
	lunar    LunarCalendar
	texts    Texts
	renderer *content.Renderer
}

var _ report.Writer = (*Writer)(nil)

// NewWriter는 Writer를 만듭니다.
func NewWriter(engine Engine, lunar LunarCalendar, texts Texts, renderer *content.Renderer) *Writer {
	return &Writer{engine: engine, lunar: lunar, texts: texts, renderer: renderer}
}

// Write는 리포트 한 편의 본문(계약 NewYearReport의 JSON)을 만듭니다. 문장이 하나라도 없으면 오류입니다.
func (w *Writer) Write(ctx context.Context, order report.WriteOrder) (json.RawMessage, error) {
	edition, ok := editions[order.ContentID]
	if !ok {
		return nil, fmt.Errorf("신년 리포트가 아닌 콘텐츠 %q입니다", order.ContentID)
	}
	reading, err := w.read(ctx, order.Subject.Birth, edition.year)
	if err != nil {
		return nil, err
	}
	if reading.beforeLunarNewYear, err = w.isBeforeLunarNewYear(ctx, order.BornOn); err != nil {
		return nil, err
	}
	version, err := w.texts.Active(ctx)
	if err != nil {
		return nil, err
	}
	templates, err := w.texts.Templates(ctx, version, language)
	if err != nil {
		return nil, err
	}
	body, err := compose(edition, reading, order.BornOn, order.MadeOn, func(slot, key string, params values) (sentence, bool) {
		// 나이별 글과 늦은 글은 없을 수 있어, 있는지 먼저 봅니다. renderer는 없는 글을 오류로 기록합니다.
		if _, ok := templates.Body(slot, key, seed.VariantSingle); !ok {
			return nil, false
		}
		text, ok := w.renderer.Identifier(ctx, templates, slot, key, params, "")
		return text.Text, ok
	})
	if err != nil {
		return nil, err
	}
	return json.Marshal(body)
}

// reading은 한 사람의 한 해에 관한 엔진의 답입니다.
type reading struct {
	chart *enginev1.ChartResponse
	year  *enginev1.YearLuckResponse
	// days는 해의 첫날부터 마지막 날까지입니다.
	days []*enginev1.MonthDay
	// beforeLunarNewYear는 태어난 해의 설 전에 태어났는지입니다.
	beforeLunarNewYear bool
}

// lastLunarNewYear는 설이 가장 늦게 드는 날(2월 20일)입니다.
const lastLunarNewYear = 31 + 20

// isBeforeLunarNewYear는 태어난 해의 설 전에 태어났는지입니다. 설이 지난 것이 분명한 날에는 엔진에 묻지 않습니다.
func (w *Writer) isBeforeLunarNewYear(ctx context.Context, bornOn time.Time) (bool, error) {
	if bornOn.YearDay() > lastLunarNewYear {
		return false, nil
	}
	firstDay := &enginev1.LocalDate{Year: int32(bornOn.Year()), Month: 1, Day: 1} //nolint:gosec // 달력의 해입니다.
	answer, err := w.lunar.ConvertLunarDate(ctx, &enginev1.LunarDateRequest{Date: firstDay})
	if err != nil {
		return false, err
	}
	return bornOn.Before(toDate(answer.GetSolar())), nil
}

// read는 엔진에 원국, 해의 풀이, 그해의 하루하루를 묻습니다. 한 해는 2월 초에 시작해 다음 해 2월 초에 끝나므로 달력은 13달입니다.
func (w *Writer) read(ctx context.Context, birth profile.Birth, year int) (reading, error) {
	var out reading
	calendar := make([]*enginev1.MonthResponse, 13)
	group, ctx := errgroup.WithContext(ctx)
	group.SetLimit(engineCalls)
	group.Go(func() (err error) {
		out.chart, err = w.engine.ChartUncached(ctx, birth, profile.LocalDate{Year: year, Month: 2, Day: 4})
		return err
	})
	group.Go(func() (err error) {
		out.year, err = w.engine.YearLuckUncached(ctx, birth, year)
		return err
	})
	for i := range calendar {
		first := time.Date(year, time.February+time.Month(i), 1, 0, 0, 0, 0, time.UTC)
		group.Go(func() (err error) {
			calendar[i], err = w.engine.MonthUncached(ctx, birth, first.Year(), int(first.Month()), timezone)
			return err
		})
	}
	if err := group.Wait(); err != nil {
		return reading{}, err
	}
	out.days = daysOfYear(out.year, calendar)
	return out, checkVersions(out, calendar)
}

// checkVersions는 엔진의 답이 모두 한 버전에서 왔고, 이름표에 쓰는 값이 들어 있는지 봅니다.
// 엔진을 배포하는 동안에는 옛 답과 새 답이 섞일 수 있습니다. 섞인 값으로 만들지 않고 실패로 두어 다시 만들게 합니다.
func checkVersions(r reading, calendar []*enginev1.MonthResponse) error {
	metas := []*enginev1.ResponseMeta{r.chart.GetMeta(), r.year.GetMeta()}
	for _, month := range calendar {
		metas = append(metas, month.GetMeta())
	}
	for _, meta := range metas[1:] {
		if meta.GetRulesetVersion() != metas[0].GetRulesetVersion() || meta.GetEngineVersion() != metas[0].GetEngineVersion() {
			return errors.New("엔진의 답이 여러 버전에서 왔습니다")
		}
	}
	for _, day := range r.days {
		if day.GetStemTenGod() == nil || day.GetBranchTenGod() == nil {
			return errors.New("엔진이 날의 십성을 모르는 버전입니다")
		}
	}
	return nil
}

// daysOfYear는 달력에서 그해의 첫날부터 마지막 날까지를 뽑습니다.
func daysOfYear(year *enginev1.YearLuckResponse, calendar []*enginev1.MonthResponse) []*enginev1.MonthDay {
	start, end := toDate(year.GetStart()), toDate(year.GetEnd())
	var days []*enginev1.MonthDay
	for _, month := range calendar {
		for _, day := range month.GetDays() {
			if date := toDate(day.GetDate()); !date.Before(start) && !date.After(end) {
				days = append(days, day)
			}
		}
	}
	return days
}

// toDate는 달력 날짜를 UTC 0시로 나타냅니다. 날짜끼리만 견줍니다.
func toDate(d *enginev1.LocalDate) time.Time {
	return time.Date(int(d.GetYear()), time.Month(d.GetMonth()), int(d.GetDay()), 0, 0, 0, 0, time.UTC)
}
