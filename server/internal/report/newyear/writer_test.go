package newyear

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"slices"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"google.golang.org/protobuf/proto"

	"github.com/june20516/myungli-diary/server/internal/content"
	"github.com/june20516/myungli-diary/server/internal/gen/enginev1"
	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
	"github.com/june20516/myungli-diary/server/internal/profile"
	"github.com/june20516/myungli-diary/server/internal/report"
	"github.com/june20516/myungli-diary/server/seed"
)

// recordedEngine은 기록한 답을 달마다 나눠 돌려줍니다.
type recordedEngine struct {
	reading reading
	err     error
}

func (e recordedEngine) ChartUncached(context.Context, profile.Birth, profile.LocalDate) (*enginev1.ChartResponse, error) {
	return e.reading.chart, nil
}

func (e recordedEngine) YearLuckUncached(context.Context, profile.Birth, int) (*enginev1.YearLuckResponse, error) {
	return e.reading.year, e.err
}

func (e recordedEngine) MonthUncached(_ context.Context, _ profile.Birth, year, month int, _ string) (*enginev1.MonthResponse, error) {
	out := &enginev1.MonthResponse{}
	for _, d := range e.reading.days {
		if int(d.GetDate().GetYear()) == year && int(d.GetDate().GetMonth()) == month {
			out.Days = append(out.Days, d)
		}
	}
	return out, nil
}

// anyTexts는 모든 신년 리포트 키에 같은 문장을 주는 시드입니다.
type anyTexts struct{ seedTemplates }

func (anyTexts) Active(context.Context) (string, error) { return "v1", nil }

func (a anyTexts) Templates(context.Context, string, string) (content.Templates, error) {
	return a, nil
}

func (anyTexts) Slot(id string) (seed.Slot, bool) { return seed.Slot{ID: id}, true }

func (anyTexts) Body(string, string, string) (string, bool) { return "문장이에요.", true }

func TestWriter_AsksThirteenMonthsAndJoinsTheYear(t *testing.T) {
	r, bornOn := loadPerson(t, "known")
	order := report.WriteOrder{ContentID: report.NewYear2027, BornOn: bornOn, MadeOn: bornOn}
	renderer := content.NewRenderer(slog.New(slog.DiscardHandler))

	raw, err := NewWriter(recordedEngine{reading: r}, anyTexts{}, renderer).Write(t.Context(), order)
	require.NoError(t, err)
	var got gen.NewYearReport
	require.NoError(t, json.Unmarshal(raw, &got))
	require.Len(t, got.Calendar.Days, 366)
	assert.Equal(t, "2027-02-04", got.Calendar.Days[0].Date.String())
	assert.Equal(t, "2028-02-04", got.Calendar.Days[365].Date.String())

	mixed := reading{chart: proto.CloneOf(r.chart), year: r.year, days: r.days}
	mixed.chart.Meta = &enginev1.ResponseMeta{EngineVersion: "0.3.0"}
	_, err = NewWriter(recordedEngine{reading: mixed}, anyTexts{}, renderer).Write(t.Context(), order)
	require.ErrorContains(t, err, "여러 버전", "배포하는 동안 섞인 답")

	old := reading{chart: r.chart, year: r.year, days: slices.Clone(r.days)}
	old.days[0] = proto.CloneOf(old.days[0])
	old.days[0].StemTenGod = nil
	_, err = NewWriter(recordedEngine{reading: old}, anyTexts{}, renderer).Write(t.Context(), order)
	require.ErrorContains(t, err, "십성을 모르는")

	engineDown := errors.New("엔진이 답하지 않음")
	_, err = NewWriter(recordedEngine{reading: r, err: engineDown}, anyTexts{}, renderer).Write(t.Context(), order)
	require.ErrorIs(t, err, engineDown)

	order.ContentID = "other"
	_, err = NewWriter(recordedEngine{reading: r}, anyTexts{}, renderer).Write(t.Context(), order)
	require.Error(t, err)
}
