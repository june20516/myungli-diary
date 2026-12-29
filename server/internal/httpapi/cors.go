package httpapi

import (
	"net/http"
	"strings"
)

// corsMaxAge는 브라우저가 사전 요청의 답을 기억하는 시간(초)입니다.
const corsMaxAge = "600"

// AllowContentOrigins는 토스 미니앱이 다른 주소에서 부르는 경로(/v1/content/ 아래와 도시 목록)에만 CORS를 엽니다.
// 쿠키를 쓰지 않으므로 Access-Control-Allow-Credentials는 보내지 않습니다. 그 밖의 경로와 주소에는 아무 헤더도 더하지 않습니다.
func AllowContentOrigins(allowed func(origin string) bool, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !crossOriginPath(r.URL.Path) {
			next.ServeHTTP(w, r)
			return
		}
		w.Header().Add("Vary", "Origin")
		origin := r.Header.Get("Origin")
		if origin == "" || !allowed(origin) {
			next.ServeHTTP(w, r)
			return
		}
		w.Header().Set("Access-Control-Allow-Origin", origin)
		w.Header().Set("Access-Control-Expose-Headers", "Retry-After")
		if r.Method == http.MethodOptions && r.Header.Get("Access-Control-Request-Method") != "" {
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, DELETE")
			w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
			w.Header().Set("Access-Control-Max-Age", corsMaxAge)
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func crossOriginPath(path string) bool {
	return strings.HasPrefix(path, "/v1/content/") || path == "/v1/cities"
}
