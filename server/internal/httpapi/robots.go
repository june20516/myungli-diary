package httpapi

import "net/http"

// robotsPath는 검색 로봇 규칙 파일의 경로입니다.
const robotsPath = "/robots.txt"

// robotsDisallowAll은 모든 로봇에게 모든 경로를 막는 robots.txt 본문입니다.
const robotsDisallowAll = "User-agent: *\nDisallow: /\n"

// noIndex는 모든 응답에 X-Robots-Tag: noindex를 붙여 검색 결과에 오르지 않게 합니다(prod가 아닌 환경, #1575).
// panic 500과 413 같은 오류 응답에도 붙도록 보안 헤더와 함께 가장 바깥쪽에 둡니다.
func noIndex(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Robots-Tag", "noindex")
		next.ServeHTTP(w, r)
	})
}

// serveRobotsDisallowAll은 모든 경로를 막는 robots.txt를 돌려줍니다. HEAD도 같은 pattern으로 받습니다.
func serveRobotsDisallowAll(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	_, _ = w.Write([]byte(robotsDisallowAll))
}
