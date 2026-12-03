// Package httpheaders는 앱 API와 운영 API가 함께 쓰는 기본 보안 응답 헤더를 붙입니다.
package httpheaders

import "net/http"

// Secure는 모든 응답에 X-Content-Type-Options: nosniff를 붙이고,
// handler가 Cache-Control을 정하지 않았으면 no-store를 넣습니다.
// 이미 정한 Cache-Control(법적 문서 등)은 그대로 둡니다.
func Secure(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		next.ServeHTTP(&secureWriter{ResponseWriter: w}, r)
	})
}

// secureWriter는 헤더가 나가기 직전, 첫 WriteHeader(또는 첫 Write)에서 Cache-Control 기본값을 확인합니다.
type secureWriter struct {
	http.ResponseWriter
	checked bool
}

func (w *secureWriter) WriteHeader(status int) {
	w.ensureCacheControl()
	w.ResponseWriter.WriteHeader(status)
}

func (w *secureWriter) Write(body []byte) (int, error) {
	w.ensureCacheControl()
	return w.ResponseWriter.Write(body)
}

// Unwrap은 http.ResponseController가 Flush 같은 선택 기능을 원래 writer에서 찾게 합니다.
func (w *secureWriter) Unwrap() http.ResponseWriter {
	return w.ResponseWriter
}

func (w *secureWriter) ensureCacheControl() {
	if w.checked {
		return
	}
	w.checked = true
	if w.Header().Get("Cache-Control") == "" {
		w.Header().Set("Cache-Control", "no-store")
	}
}
