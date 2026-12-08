// Command pageassets는 법적 문서와 지원 페이지의 스타일과 워드마크를 design 경로에서 가져와 내장 파일로 씁니다(V145).
// 스타일(web/legal/legal.css)은 바꾸지 않고 복사하고, 워드마크(logo/wordmark.svg)는 convert.PageWordmark로 바꿉니다.
//
// 사용: pageassets -design <docs/identity/design> -out <dir>
package main

import (
	"flag"
	"fmt"
	"io"
	"log"
	"os"
	"path/filepath"

	"github.com/june20516/myungli-diary/server/legal/convert"
)

func main() {
	os.Exit(run(os.Args[1:], os.Stderr))
}

// run은 명령 본체입니다. 종료 코드를 돌려주고 모든 메시지를 stderr에 씁니다.
func run(args []string, stderr io.Writer) int {
	if err := execute(args); err != nil {
		log.New(stderr, "", 0).Println("pageassets:", err)
		return 1
	}
	return 0
}

func execute(args []string) error {
	fs := flag.NewFlagSet("pageassets", flag.ContinueOnError)
	design := fs.String("design", "", "design 디렉터리 (docs/identity/design)")
	out := fs.String("out", "", "내장 파일을 쓸 디렉터리")
	if err := fs.Parse(args); err != nil {
		return err
	}
	if *design == "" || *out == "" {
		return fmt.Errorf("-design과 -out이 필요합니다")
	}

	style, err := os.ReadFile(filepath.Join(*design, "web", "legal", "legal.css")) //nolint:gosec // 저장소 안 design 경로입니다.
	if err != nil {
		return fmt.Errorf("페이지 스타일 읽기: %w", err)
	}
	source, err := os.ReadFile(filepath.Join(*design, "logo", "wordmark.svg")) //nolint:gosec // 저장소 안 design 경로입니다.
	if err != nil {
		return fmt.Errorf("워드마크 읽기: %w", err)
	}
	wordmark, err := convert.PageWordmark(source)
	if err != nil {
		return err
	}
	for name, data := range map[string][]byte{"page.css": style, "wordmark.svg": wordmark} {
		if err := os.WriteFile(filepath.Join(*out, name), data, 0o644); err != nil { //nolint:gosec // 소스에 커밋하는 생성 파일이라 읽기 권한이 필요합니다.
			return fmt.Errorf("%s 쓰기: %w", name, err)
		}
	}
	return nil
}
