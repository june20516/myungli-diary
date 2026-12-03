package httpapi

import (
	"net"
	"net/http"
	"net/netip"
	"strings"

	"github.com/june20516/myungli-diary/server/internal/httpapi/googleranges"
)

// 클라이언트 IP를 어디서 읽었는지 나타냅니다(S171).
const (
	ViaHosting = "hosting" // 맨 오른쪽이 Google 자체 대역이라 오른쪽 두 번째 값을 씀
	ViaDirect  = "direct"  // 맨 오른쪽 값, 또는 헤더가 없을 때 RemoteAddr
)

// ClientAddr는 판별한 클라이언트 IP와 그 근거(ViaHosting 또는 ViaDirect)입니다.
type ClientAddr struct {
	IP  string
	Via string
}

// ResolveClientIP는 요청을 보낸 클라이언트의 IP를 판별합니다.
// X-Forwarded-For의 맨 오른쪽 값은 Cloud Run 앞단이 실제 TCP 상대로 붙인 값이라 위조할 수 없습니다.
// 그 값이 Google 자체 대역이면 Firebase Hosting을 거친 요청으로 보고 오른쪽 두 번째 값을 씁니다(두 번째가 IP가 아니면 맨 오른쪽).
// 그 밖이면 맨 오른쪽 값을 쓰고 앞쪽 값은 보지 않습니다. 헤더가 없거나 맨 오른쪽 값이 IP가 아니면 RemoteAddr의 호스트입니다.
func ResolveClientIP(r *http.Request) ClientAddr {
	forwarded := r.Header.Values("X-Forwarded-For")
	if len(forwarded) > 0 {
		// 헤더가 여러 줄로 오면 한 줄로 이은 것과 같게 다룹니다.
		parts := strings.Split(strings.Join(forwarded, ","), ",")
		if rightmost, ok := parseForwardedAddr(parts[len(parts)-1]); ok {
			if googleranges.IsGoogleService(rightmost) && len(parts) >= 2 {
				if client, ok := parseForwardedAddr(parts[len(parts)-2]); ok {
					return ClientAddr{IP: client.String(), Via: ViaHosting}
				}
			}
			return ClientAddr{IP: rightmost.String(), Via: ViaDirect}
		}
	}
	return ClientAddr{IP: remoteHost(r.RemoteAddr), Via: ViaDirect}
}

// parseForwardedAddr는 X-Forwarded-For 항목 하나를 앞뒤 공백을 자르고 IP로 읽어 Unmap한 값을 돌려줍니다.
func parseForwardedAddr(part string) (netip.Addr, bool) {
	addr, err := netip.ParseAddr(strings.TrimSpace(part))
	if err != nil {
		return netip.Addr{}, false
	}
	return addr.Unmap(), true
}

// remoteHost는 RemoteAddr(host:port)의 호스트입니다. 나눌 수 없으면 RemoteAddr 그대로입니다.
func remoteHost(remoteAddr string) string {
	host, _, err := net.SplitHostPort(remoteAddr)
	if err != nil {
		return remoteAddr
	}
	return host
}
