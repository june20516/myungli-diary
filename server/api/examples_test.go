package api_test

import (
	"encoding/json"
	"os"
	"strings"
	"testing"
	"time"
)

// TestReportExamples_MatchContract는 신년 리포트 견본 응답(web, design, writing이 화면과 문장을 맞추는 자료)이
// 계약의 ContentReport와 맞고, 달과 날이 빈틈없이 이어지는지 봅니다.
func TestReportExamples_MatchContract(t *testing.T) {
	schema := schemaOf(t, loadDoc(t), "ContentReport")
	for _, name := range []string{"me", "mom", "july", "november", "no-good-left", "earth", "busy", "overlap", "sparse", "two-tags", "same-dates", "before-ipchun"} {
		t.Run(name, func(t *testing.T) {
			raw, err := os.ReadFile("examples/new-year-report-" + name + ".json") //nolint:gosec // 위 목록의 고정된 이름입니다
			if err != nil {
				t.Fatal(err)
			}
			var value any
			if err := json.Unmarshal(raw, &value); err != nil {
				t.Fatal(err)
			}
			if err := schema.VisitJSON(value); err != nil {
				t.Fatalf("계약과 다름: %v", err)
			}
			if strings.ContainsAny(string(raw), "\u2014\u2013\u00b7") {
				t.Error("사용자에게 보이는 글에 쓰지 않는 문자가 있음(D93)")
			}

			var report struct {
				NewYear struct {
					Start, End string
					Months     []struct{ Start, End string }
					Calendar   struct{ Days []struct{ Date string } }
				}
			}
			if err := json.Unmarshal(raw, &report); err != nil {
				t.Fatal(err)
			}
			body := report.NewYear
			next := body.Start
			for _, month := range body.Months {
				if month.Start != next {
					t.Errorf("달의 시작 = %s, want %s", month.Start, next)
				}
				next = dayAfter(t, month.End)
			}
			if next != dayAfter(t, body.End) {
				t.Errorf("마지막 달의 끝이 해의 끝(%s)과 다름", body.End)
			}
			next = body.Start
			for _, day := range body.Calendar.Days {
				if day.Date != next {
					t.Fatalf("달력의 날 = %s, want %s", day.Date, next)
				}
				next = dayAfter(t, day.Date)
			}
			if next != dayAfter(t, body.End) {
				t.Errorf("달력의 마지막 날이 해의 끝(%s)과 다름", body.End)
			}
		})
	}
}

func dayAfter(t *testing.T, date string) string {
	t.Helper()
	day, err := time.Parse(time.DateOnly, date)
	if err != nil {
		t.Fatal(err)
	}
	return day.AddDate(0, 0, 1).Format(time.DateOnly)
}
