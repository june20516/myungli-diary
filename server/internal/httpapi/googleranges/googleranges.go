// Package googleranges는 Google 자체 서비스(크롤러, Hosting 송신 등)의 IP 대역을 판별합니다.
// 목록은 Google이 공개하는 goog.json, cloud.json에서 생성해 내장합니다.
package googleranges

// 목록 갱신은 이 디렉터리에서 `go run ./gen`입니다. 네트워크에서 받아 생성 시각이 매번 바뀌므로
// `go:generate` 지시를 두지 않습니다(CI의 `go generate ./...` 생성 코드 차이 검사에 끼지 않게).

import (
	"bufio"
	_ "embed"
	"fmt"
	"net/netip"
	"strings"
)

//go:embed goog.txt
var googText string

//go:embed cloud.txt
var cloudText string

var (
	googPrefixes  = mustParsePrefixes("goog.txt", googText)
	cloudPrefixes = mustParsePrefixes("cloud.txt", cloudText)
)

// IsGoogleService는 addr이 Google 자체 서비스 대역인지 알려 줍니다.
// goog 목록의 어떤 대역에 들고 cloud 목록(GCP 고객 자원)의 어떤 대역에도 들지 않으면 참입니다.
// IPv4-mapped 주소는 IPv4로 바꿔서 봅니다.
func IsGoogleService(addr netip.Addr) bool {
	addr = addr.Unmap()
	return containsAddr(googPrefixes, addr) && !containsAddr(cloudPrefixes, addr)
}

func containsAddr(prefixes []netip.Prefix, addr netip.Addr) bool {
	for _, prefix := range prefixes {
		if prefix.Contains(addr) {
			return true
		}
	}
	return false
}

// parsePrefixes는 '#'로 시작하는 줄과 빈 줄을 건너뛰고 나머지를 prefix로 읽습니다.
func parsePrefixes(text string) ([]netip.Prefix, error) {
	var prefixes []netip.Prefix
	scanner := bufio.NewScanner(strings.NewReader(text))
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		prefix, err := netip.ParsePrefix(line)
		if err != nil {
			return nil, fmt.Errorf("prefix %q: %w", line, err)
		}
		prefixes = append(prefixes, prefix)
	}
	return prefixes, scanner.Err()
}

// mustParsePrefixes는 내장 파일이 깨졌을 때 panic합니다. 생성 파일의 결함은 빌드 결함입니다.
func mustParsePrefixes(name, text string) []netip.Prefix {
	prefixes, err := parsePrefixes(text)
	if err != nil {
		panic(fmt.Sprintf("googleranges: %s: %v", name, err))
	}
	return prefixes
}
