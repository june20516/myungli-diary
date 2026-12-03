// 명령 gen은 Google이 공개하는 IP 대역 목록(goog.json, cloud.json)을 받아
// 상위 디렉터리의 goog.txt, cloud.txt로 씁니다.
// 실행: internal/httpapi/googleranges 디렉터리에서 go run ./gen
package main

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/netip"
	"os"
	"sort"
	"strings"
	"time"
)

const (
	googURL  = "https://www.gstatic.com/ipranges/goog.json"
	cloudURL = "https://www.gstatic.com/ipranges/cloud.json"
)

type rangesDocument struct {
	CreationTime string `json:"creationTime"`
	Prefixes     []struct {
		IPv4Prefix string `json:"ipv4Prefix"`
		IPv6Prefix string `json:"ipv6Prefix"`
	} `json:"prefixes"`
}

func main() {
	targets := []struct{ url, file string }{
		{googURL, "goog.txt"},
		{cloudURL, "cloud.txt"},
	}
	// 둘 다 받아 검증한 뒤에 쓰므로, 하나라도 실패하면 어느 파일도 바뀌지 않습니다.
	contents := make([]string, len(targets))
	for i, target := range targets {
		content, err := render(target.url)
		if err != nil {
			fmt.Fprintf(os.Stderr, "%s: %v\n", target.url, err)
			os.Exit(1)
		}
		contents[i] = content
	}
	for i, target := range targets {
		if err := os.WriteFile(target.file, []byte(contents[i]), 0o644); err != nil { //nolint:gosec // 소스 저장소의 데이터 파일이라 0644가 맞습니다.
			fmt.Fprintf(os.Stderr, "%s: %v\n", target.file, err)
			os.Exit(1)
		}
	}
}

// render는 url의 목록을 받아 파일 내용(머리 주석과 정렬된 prefix 줄)으로 만듭니다.
func render(url string) (string, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return "", err
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return "", err
	}
	defer func() { _ = resp.Body.Close() }()
	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("HTTP %d", resp.StatusCode)
	}

	var doc rangesDocument
	if err := json.NewDecoder(resp.Body).Decode(&doc); err != nil {
		return "", fmt.Errorf("JSON 해석 실패: %w", err)
	}

	var prefixes []netip.Prefix
	for _, entry := range doc.Prefixes {
		for _, raw := range []string{entry.IPv4Prefix, entry.IPv6Prefix} {
			if raw == "" {
				continue
			}
			prefix, err := netip.ParsePrefix(raw)
			if err != nil {
				return "", fmt.Errorf("prefix 해석 실패 %q: %w", raw, err)
			}
			prefixes = append(prefixes, prefix)
		}
	}
	if len(prefixes) == 0 {
		return "", fmt.Errorf("prefix가 하나도 없습니다")
	}
	sort.Slice(prefixes, func(i, j int) bool {
		if c := prefixes[i].Addr().Compare(prefixes[j].Addr()); c != 0 {
			return c < 0
		}
		return prefixes[i].Bits() < prefixes[j].Bits()
	})

	var out strings.Builder
	fmt.Fprintf(&out, "# source: %s\n# creationTime: %s\n", url, doc.CreationTime)
	for _, prefix := range prefixes {
		out.WriteString(prefix.String())
		out.WriteByte('\n')
	}
	return out.String(), nil
}
