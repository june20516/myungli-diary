// Command convert는 web의 셀프 테스트 결과 계약 파일을 내장 허용 목록 JSON으로 변환합니다.
//
// 사용: convert -in <계약 파일> -out <file>
package main

import (
	"flag"
	"fmt"
	"io"
	"log"
	"os"

	"github.com/june20516/myungli-diary/server/selftest"
)

func main() {
	os.Exit(run(os.Args[1:], os.Stderr))
}

// run은 명령 본체입니다. 종료 코드를 돌려주고 모든 메시지를 stderr에 씁니다.
func run(args []string, stderr io.Writer) int {
	if err := execute(args, stderr); err != nil {
		log.New(stderr, "", 0).Println("convert:", err)
		return 1
	}
	return 0
}

func execute(args []string, stderr io.Writer) error {
	fs := flag.NewFlagSet("convert", flag.ContinueOnError)
	fs.SetOutput(stderr)
	in := fs.String("in", "", "web 셀프 테스트 결과 계약 파일")
	out := fs.String("out", "", "내장 허용 목록 JSON 출력 파일")
	if err := fs.Parse(args); err != nil {
		return err
	}
	if *in == "" || *out == "" {
		return fmt.Errorf("-in과 -out이 필요합니다")
	}

	source, err := os.ReadFile(*in)
	if err != nil {
		return fmt.Errorf("계약 파일 읽기: %w", err)
	}
	list, err := selftest.Parse(source)
	if err != nil {
		return err
	}
	data, err := selftest.Marshal(list)
	if err != nil {
		return err
	}
	if err := os.WriteFile(*out, data, 0o644); err != nil { //nolint:gosec // 소스에 커밋하는 생성 파일이라 읽기 권한이 필요합니다.
		return fmt.Errorf("허용 목록 쓰기: %w", err)
	}
	log.New(stderr, "", 0).Println("셀프 테스트 허용 목록을 만들었습니다")
	return nil
}
