package main

import (
	"bytes"
	"os"
	"path/filepath"
	"testing"
)

func TestRun_WritesMarshaledFile(t *testing.T) {
	dir := t.TempDir()
	in := filepath.Join(dir, "in.json")
	out := filepath.Join(dir, "out.json")
	if err := os.WriteFile(in, []byte(`{"quizzes": {"t": ["b", "a"]}}`), 0o600); err != nil {
		t.Fatal(err)
	}

	var stderr bytes.Buffer
	if code := run([]string{"-in", in, "-out", out}, &stderr); code != 0 {
		t.Fatalf("종료 코드 = %d, stderr: %s", code, stderr.String())
	}
	got, err := os.ReadFile(out) //nolint:gosec // 테스트가 만든 임시 파일입니다.
	if err != nil {
		t.Fatal(err)
	}
	want := "{\n  \"quizzes\": {\n    \"t\": [\n      \"b\",\n      \"a\"\n    ]\n  }\n}\n"
	if string(got) != want {
		t.Errorf("출력이 다릅니다:\n%s", got)
	}
}

func TestRun_FailsOnInvalidInput(t *testing.T) {
	dir := t.TempDir()
	in := filepath.Join(dir, "in.json")
	out := filepath.Join(dir, "out.json")
	if err := os.WriteFile(in, []byte(`{"quizzes": {"T": ["a"]}}`), 0o600); err != nil {
		t.Fatal(err)
	}

	var stderr bytes.Buffer
	if code := run([]string{"-in", in, "-out", out}, &stderr); code != 1 {
		t.Errorf("종료 코드 = %d, 기대 1", code)
	}
	if _, err := os.Stat(out); err == nil {
		t.Error("잘못된 입력인데 출력 파일이 만들어졌습니다")
	}
}

func TestRun_FailsWithoutFlags(t *testing.T) {
	var stderr bytes.Buffer
	if code := run(nil, &stderr); code != 1 {
		t.Errorf("종료 코드 = %d, 기대 1", code)
	}
}
