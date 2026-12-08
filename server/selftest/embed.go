package selftest

import (
	_ "embed"
	"fmt"
)

// resultsJSON은 go generate로 만든 내장 허용 목록입니다.
//
//go:embed data/results.json
var resultsJSON []byte

// Load는 바이너리에 내장된 허용 목록을 읽습니다.
func Load() (Allowlist, error) {
	list, err := Parse(resultsJSON)
	if err != nil {
		return Allowlist{}, fmt.Errorf("내장 셀프 테스트 허용 목록: %w", err)
	}
	return list, nil
}
