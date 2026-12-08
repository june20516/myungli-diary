package quiz

import (
	"reflect"
	"strings"
	"testing"
)

func TestParse_ReadsQuizzesInOrder(t *testing.T) {
	list, err := Parse([]byte(`{"quizzes": {"t": ["b", "a"]}}`))
	if err != nil {
		t.Fatalf("Parse 오류: %v", err)
	}
	if got, want := list.Results("t"), []string{"b", "a"}; !reflect.DeepEqual(got, want) {
		t.Errorf("Results = %v, 기대 %v", got, want)
	}
	if !list.Has("t") || !list.Allowed("t", "a") || list.Allowed("t", "c") {
		t.Error("Has, Allowed 판정이 다릅니다")
	}
}

func TestParse_AcceptsEmptyQuizzes(t *testing.T) {
	list, err := Parse([]byte(`{"quizzes": {}}`))
	if err != nil {
		t.Fatalf("Parse 오류: %v", err)
	}
	if list.Has("t") {
		t.Error("빈 허용 목록에 퀴즈가 있습니다")
	}
}

func TestParse_Rejects(t *testing.T) {
	tests := []struct {
		name string
		json string
	}{
		{"대문자 퀴즈 id", `{"quizzes": {"Test": ["a"]}}`},
		{"65자 퀴즈 id", `{"quizzes": {"` + strings.Repeat("a", 65) + `": ["a"]}}`},
		{"대문자 결과 id", `{"quizzes": {"t": ["A"]}}`},
		{"결과 중복", `{"quizzes": {"t": ["a", "a"]}}`},
		{"빈 결과 목록", `{"quizzes": {"t": []}}`},
		{"quizzes 없음", `{}`},
		{"모르는 최상위 키", `{"quizzes": {}, "extra": 1}`},
		{"JSON 아님", `not json`},
		{"뒤에 붙은 쓰레기", `{"quizzes": {}} xyz`},
		{"뒤에 붙은 두 번째 값", `{"quizzes": {}} {"quizzes": {}}`},
		{"퀴즈 id 중복", `{"quizzes": {"t": ["a"], "t": ["b"]}}`},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			if _, err := Parse([]byte(tc.json)); err == nil {
				t.Error("오류가 나야 합니다")
			}
		})
	}
}

func TestAllowlist_UnknownQuiz(t *testing.T) {
	list, err := Parse([]byte(`{"quizzes": {"t": ["a"]}}`))
	if err != nil {
		t.Fatalf("Parse 오류: %v", err)
	}
	if list.Has("x") || list.Allowed("x", "a") || list.Results("x") != nil {
		t.Error("모르는 퀴즈는 없는 것으로 나와야 합니다")
	}
}

func TestMarshal_RoundTrip(t *testing.T) {
	list, err := Parse([]byte(`{"quizzes": {"z": ["b", "a"], "m": ["c"]}}`))
	if err != nil {
		t.Fatalf("Parse 오류: %v", err)
	}
	data, err := Marshal(list)
	if err != nil {
		t.Fatalf("Marshal 오류: %v", err)
	}
	want := "{\n  \"quizzes\": {\n    \"m\": [\n      \"c\"\n    ],\n    \"z\": [\n      \"b\",\n      \"a\"\n    ]\n  }\n}\n"
	if string(data) != want {
		t.Errorf("Marshal 결과가 다릅니다:\n%s", data)
	}
	back, err := Parse(data)
	if err != nil {
		t.Fatalf("다시 Parse 오류: %v", err)
	}
	if !reflect.DeepEqual(back, list) {
		t.Error("왕복 결과가 다릅니다")
	}
}

func TestLoad_EmbeddedFileIsValid(t *testing.T) {
	if _, err := Load(); err != nil {
		t.Fatalf("Load 오류: %v", err)
	}
}

func TestAllowlist_ResultsReturnsCopy(t *testing.T) {
	list, err := Parse([]byte(`{"quizzes": {"t": ["a", "b"]}}`))
	if err != nil {
		t.Fatalf("Parse 오류: %v", err)
	}
	list.Results("t")[0] = "x"
	if got, want := list.Results("t"), []string{"a", "b"}; !reflect.DeepEqual(got, want) {
		t.Errorf("Results = %v, 기대 %v", got, want)
	}
	if list.Allowed("t", "x") {
		t.Error("돌려받은 슬라이스를 고쳐 허용 목록이 바뀌었습니다")
	}
}

func TestLoad_EmbeddedHasPublishedQuizzes(t *testing.T) {
	list, err := Load()
	if err != nil {
		t.Fatalf("Load 오류: %v", err)
	}
	wantCounts := map[string]int{"new-year-hobby": 49, "new-year-resolution": 49, "new-year-resolution-v2": 49, "new-year-hobby-v2": 49}
	for quizID, want := range wantCounts {
		if !list.Has(quizID) {
			t.Errorf("%q가 내장 허용 목록에 없습니다", quizID)
			continue
		}
		if got := len(list.Results(quizID)); got != want {
			t.Errorf("%q 결과 수 = %d, 기대 %d", quizID, got, want)
		}
	}
	if list.Has("nope") {
		t.Error("모르는 퀴즈 nope가 허용 목록에 있습니다")
	}
}
