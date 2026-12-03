package googleranges_test

import (
	"net/netip"
	"os"
	"strings"
	"testing"

	"github.com/june20516/myungli-diary/server/internal/httpapi/googleranges"
)

func TestIsGoogleService(t *testing.T) {
	cases := map[string]bool{
		"66.249.66.1":        true,  // Hosting 송신 대역(goog에만 있음)
		"::ffff:66.249.66.1": true,  // IPv4-mapped
		"34.120.0.1":         false, // cloud.json 대역(GCP 고객 자원)
		"203.0.113.5":        false, // 문서용 주소
		"2001:db8::1":        false,
	}
	for in, want := range cases {
		if got := googleranges.IsGoogleService(netip.MustParseAddr(in)); got != want {
			t.Errorf("IsGoogleService(%s) = %v, want %v", in, got, want)
		}
	}
}

func TestEmbeddedListsParse(t *testing.T) {
	for _, name := range []string{"goog.txt", "cloud.txt"} {
		data, err := os.ReadFile(name) //nolint:gosec // 고정된 내장 목록 파일명입니다.
		if err != nil {
			t.Fatal(err)
		}
		count := 0
		for _, line := range strings.Split(string(data), "\n") {
			line = strings.TrimSpace(line)
			if line == "" || strings.HasPrefix(line, "#") {
				continue
			}
			if _, err := netip.ParsePrefix(line); err != nil {
				t.Errorf("%s: prefix %q를 읽을 수 없습니다: %v", name, line, err)
			}
			count++
		}
		if count == 0 {
			t.Errorf("%s에 prefix가 없습니다", name)
		}
	}
}
