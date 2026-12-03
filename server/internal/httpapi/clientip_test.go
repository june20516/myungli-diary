package httpapi_test

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/stretchr/testify/assert"

	"github.com/june20516/myungli-diary/server/internal/httpapi"
)

func TestResolveClientIP(t *testing.T) {
	const hostingRemote = "169.254.1.1:5000"
	tests := []struct {
		name       string
		forwarded  []string
		remoteAddr string
		wantIP     string
		wantVia    string
	}{
		{"Hosting 경유", []string{"203.0.113.5, 66.249.66.1"}, hostingRemote, "203.0.113.5", httpapi.ViaHosting},
		{"직접 주소, 앞에 붙인 값", []string{"198.51.100.9, 203.0.113.5"}, hostingRemote, "203.0.113.5", httpapi.ViaDirect},
		{"직접 주소, Google 값을 앞에 붙임", []string{"66.249.66.1, 203.0.113.5"}, hostingRemote, "203.0.113.5", httpapi.ViaDirect},
		{"헤더 없음", nil, "192.0.2.7:4000", "192.0.2.7", httpapi.ViaDirect},
		{"값 하나가 Google 대역", []string{"66.249.66.1"}, hostingRemote, "66.249.66.1", httpapi.ViaDirect},
		{"두 번째가 IP 아님", []string{"garbage, 66.249.66.1"}, hostingRemote, "66.249.66.1", httpapi.ViaDirect},
		{"맨 오른쪽 IP 아님", []string{"203.0.113.5, garbage"}, "192.0.2.7:4000", "192.0.2.7", httpapi.ViaDirect},
		{"빈 항목 섞임", []string{"203.0.113.5, ,66.249.66.1"}, hostingRemote, "66.249.66.1", httpapi.ViaDirect},
		{"여러 줄 헤더", []string{"203.0.113.5", "66.249.66.1"}, hostingRemote, "203.0.113.5", httpapi.ViaHosting},
		{"mapped Hosting", []string{"203.0.113.5, ::ffff:66.249.66.1"}, hostingRemote, "203.0.113.5", httpapi.ViaHosting},
		{"IPv6 클라이언트", []string{"2001:db8:1:2::5, 66.249.66.1"}, hostingRemote, "2001:db8:1:2::5", httpapi.ViaHosting},
		{"cloud 대역 맨 오른쪽", []string{"203.0.113.5, 34.120.0.1"}, hostingRemote, "34.120.0.1", httpapi.ViaDirect},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			req := httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/", nil)
			req.RemoteAddr = tt.remoteAddr
			for _, v := range tt.forwarded {
				req.Header.Add("X-Forwarded-For", v)
			}
			assert.Equal(t, httpapi.ClientAddr{IP: tt.wantIP, Via: tt.wantVia}, httpapi.ResolveClientIP(req))
		})
	}
}
