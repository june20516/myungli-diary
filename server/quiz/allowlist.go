// Package quiz는 셀프 테스트 참여 집계가 받아들이는 테스트와 결과 id의 허용 목록을 다룹니다.
// 허용 목록은 web이 내는 계약 파일에서 go generate로 만들어 바이너리에 내장합니다.
package quiz

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"regexp"
	"slices"
)

// idPattern은 테스트 id와 결과 id의 형식입니다.
var idPattern = regexp.MustCompile("^[a-z0-9-]{1,64}$")

// file은 내장 파일과 web 계약 파일의 공통 모양입니다.
type file struct {
	Quizzes quizMap `json:"quizzes"`
}

// quizMap은 테스트 id별 결과 id 목록입니다. 같은 테스트 id가 두 번 나오면 읽기 오류입니다.
type quizMap map[string][]string

// UnmarshalJSON은 encoding/json이 조용히 덮어쓰는 중복 키를 오류로 거부합니다.
func (m *quizMap) UnmarshalJSON(data []byte) error {
	decoder := json.NewDecoder(bytes.NewReader(data))
	if token, err := decoder.Token(); err != nil || token != json.Delim('{') {
		return errors.New("quizzes는 객체여야 합니다")
	}
	quizzes := quizMap{}
	for decoder.More() {
		keyToken, err := decoder.Token()
		if err != nil {
			return err
		}
		quizID, _ := keyToken.(string)
		if _, duplicated := quizzes[quizID]; duplicated {
			return fmt.Errorf("테스트 id %q가 중복되었습니다", quizID)
		}
		var resultIDs []string
		if err := decoder.Decode(&resultIDs); err != nil {
			return err
		}
		quizzes[quizID] = resultIDs
	}
	*m = quizzes
	return nil
}

// Allowlist는 테스트별로 받아들이는 결과 id 목록입니다.
type Allowlist struct {
	quizzes map[string][]string
}

// Parse는 {"quizzes": {"<quizId>": ["<resultId>", ...]}} 모양의 파일을 읽고 검사합니다.
func Parse(data []byte) (Allowlist, error) {
	var f file
	decoder := json.NewDecoder(bytes.NewReader(data))
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&f); err != nil {
		return Allowlist{}, fmt.Errorf("셀프 테스트 허용 목록 JSON: %w", err)
	}
	if _, err := decoder.Token(); !errors.Is(err, io.EOF) {
		return Allowlist{}, errors.New("셀프 테스트 허용 목록 JSON 뒤에 다른 내용이 있습니다")
	}
	if f.Quizzes == nil {
		return Allowlist{}, errors.New("셀프 테스트 허용 목록 JSON에 quizzes가 없습니다")
	}
	for quizID, resultIDs := range f.Quizzes {
		if !idPattern.MatchString(quizID) {
			return Allowlist{}, fmt.Errorf("테스트 id %q의 형식이 올바르지 않습니다", quizID)
		}
		if len(resultIDs) == 0 {
			return Allowlist{}, fmt.Errorf("테스트 %q의 결과 목록이 비어 있습니다", quizID)
		}
		seen := make(map[string]bool, len(resultIDs))
		for _, resultID := range resultIDs {
			if !idPattern.MatchString(resultID) {
				return Allowlist{}, fmt.Errorf("테스트 %q의 결과 id %q 형식이 올바르지 않습니다", quizID, resultID)
			}
			if seen[resultID] {
				return Allowlist{}, fmt.Errorf("테스트 %q에 결과 id %q가 중복되었습니다", quizID, resultID)
			}
			seen[resultID] = true
		}
	}
	return Allowlist{quizzes: f.Quizzes}, nil
}

// Has는 허용 목록에 테스트가 있는지 알려줍니다.
func (a Allowlist) Has(quizID string) bool {
	_, ok := a.quizzes[quizID]
	return ok
}

// Allowed는 테스트와 결과 조합이 허용 목록에 있는지 알려줍니다.
func (a Allowlist) Allowed(quizID, resultID string) bool {
	return slices.Contains(a.quizzes[quizID], resultID)
}

// Results는 테스트의 결과 id를 파일 순서대로 돌려줍니다. 복사본이라 고쳐도 허용 목록은 그대로입니다. 모르는 테스트면 nil입니다.
func (a Allowlist) Results(quizID string) []string {
	return slices.Clone(a.quizzes[quizID])
}

// Marshal은 허용 목록을 내장 파일 형식으로 씁니다. 테스트 id는 정렬하고 결과는 파일 순서를 지켜, 같은 입력이면 같은 바이트입니다.
func Marshal(a Allowlist) ([]byte, error) {
	quizzes := a.quizzes
	if quizzes == nil {
		quizzes = map[string][]string{}
	}
	// encoding/json은 맵 키를 정렬해서 씁니다.
	data, err := json.MarshalIndent(file{Quizzes: quizMap(quizzes)}, "", "  ")
	if err != nil {
		return nil, err
	}
	return append(data, '\n'), nil
}
