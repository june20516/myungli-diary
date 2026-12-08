package httpapi_test

import (
	"bytes"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/june20516/myungli-diary/server/internal/engine"
	"github.com/june20516/myungli-diary/server/internal/httpapi"
	"github.com/june20516/myungli-diary/server/internal/httpapi/problem"
	"github.com/june20516/myungli-diary/server/internal/platform/clock/clocktest"
	"github.com/june20516/myungli-diary/server/internal/platform/logging"
)

// newTestDeps는 로그를 buffer에 모으는 Deps를 만듭니다.
func newTestDeps() (httpapi.Deps, *bytes.Buffer) {
	logs := &bytes.Buffer{}
	deps := httpapi.Deps{
		Logger: logging.New(logs, slog.LevelDebug, ""),
		Clock:  clocktest.New(time.Date(2026, 10, 11, 0, 0, 0, 0, time.UTC)),
	}
	return deps, logs
}

// newTestHandler는 로그를 buffer에 모으는 Handler를 만듭니다.
func newTestHandler(t *testing.T, routes func(mux *http.ServeMux)) (http.Handler, *bytes.Buffer) {
	t.Helper()
	deps, logs := newTestDeps()
	return httpapi.NewHandler(deps, routes), logs
}

func serve(handler http.Handler, req *http.Request) *httptest.ResponseRecorder {
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	return rec
}

func decodeProblem(t *testing.T, rec *httptest.ResponseRecorder) problem.Problem {
	t.Helper()
	if got := rec.Header().Get("Content-Type"); got != "application/problem+json" {
		t.Errorf("Content-Type = %q, want application/problem+json", got)
	}
	var p problem.Problem
	if err := json.Unmarshal(rec.Body.Bytes(), &p); err != nil {
		t.Fatalf("problem 파싱: %v, body = %q", err, rec.Body.String())
	}
	if p.TraceID == "" {
		t.Error("traceId가 비어 있습니다")
	}
	if want := "https://api.myungli-diary.app/problems/" + p.Code; p.Type != want {
		t.Errorf("type = %q, want %q", p.Type, want)
	}
	return p
}

func TestHandler_Healthz(t *testing.T) {
	handler, _ := newAPIHandler(t)

	rec := serve(handler, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/health", nil))

	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", rec.Code)
	}
	if got := strings.TrimSpace(rec.Body.String()); got != `{"status":"ok"}` {
		t.Errorf("body = %q", got)
	}
	if got := rec.Header().Get("X-Content-Type-Options"); got != "nosniff" {
		t.Errorf("X-Content-Type-Options = %q", got)
	}
	if got := rec.Header().Get("Cache-Control"); got != "no-store" {
		t.Errorf("Cache-Control = %q", got)
	}
}

// 공통 보안 헤더는 바깥 미들웨어라 정상 응답, 404, panic 500 모두에 붙습니다. handler가 정한 Cache-Control은 그대로입니다.
func TestHandler_SecurityHeaders(t *testing.T) {
	handler, _ := newTestHandler(t, func(mux *http.ServeMux) {
		mux.HandleFunc("GET /boom", func(http.ResponseWriter, *http.Request) { panic("boom") })
		mux.HandleFunc("GET /cached", func(w http.ResponseWriter, _ *http.Request) {
			w.Header().Set("Cache-Control", "public, max-age=300")
			_, _ = w.Write([]byte("ok"))
		})
	})
	for target, wantCache := range map[string]string{
		"/boom":    "no-store",
		"/nothing": "no-store",
		"/cached":  "public, max-age=300",
	} {
		rec := serve(handler, httptest.NewRequestWithContext(t.Context(), http.MethodGet, target, nil))
		if got := rec.Header().Get("X-Content-Type-Options"); got != "nosniff" {
			t.Errorf("%s: X-Content-Type-Options = %q", target, got)
		}
		if got := rec.Header().Get("Cache-Control"); got != wantCache {
			t.Errorf("%s: Cache-Control = %q, want %q", target, got, wantCache)
		}
	}
}

// /version은 DB 없이도 이 빌드의 지원 엔진 규칙 버전을 냅니다. 엔진 배포 관문(deploy-engine-env.yml)이 읽습니다(D110).
func TestHandler_ServerVersion(t *testing.T) {
	handler, _ := newAPIHandler(t)

	rec := serve(handler, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/version", nil))

	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", rec.Code)
	}
	want := `{"supportedRulesetVersion":"` + engine.SupportedRulesetVersion + `"}`
	if got := strings.TrimSpace(rec.Body.String()); got != want {
		t.Errorf("body = %q, want %q", got, want)
	}
}

func TestHandler_UnknownRoute(t *testing.T) {
	handler, _ := newTestHandler(t, nil)

	rec := serve(handler, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/nope", nil))

	if rec.Code != http.StatusNotFound {
		t.Fatalf("status = %d, want 404", rec.Code)
	}
	if p := decodeProblem(t, rec); p.Code != "route.not_found" {
		t.Errorf("code = %q", p.Code)
	}
}

func TestHandler_MethodNotAllowed(t *testing.T) {
	handler, _ := newTestHandler(t, func(mux *http.ServeMux) {
		mux.HandleFunc("GET /v1/x", func(w http.ResponseWriter, _ *http.Request) {})
	})

	rec := serve(handler, httptest.NewRequestWithContext(t.Context(), http.MethodDelete, "/v1/x", nil))

	if rec.Code != http.StatusMethodNotAllowed {
		t.Fatalf("status = %d, want 405", rec.Code)
	}
	if got := rec.Header().Get("Allow"); !strings.Contains(got, "GET") {
		t.Errorf("Allow = %q, want GET 포함", got)
	}
	if p := decodeProblem(t, rec); p.Code != "method.not_allowed" {
		t.Errorf("code = %q", p.Code)
	}
}

func TestHandler_PanicRecovered(t *testing.T) {
	handler, logs := newTestHandler(t, func(mux *http.ServeMux) {
		mux.HandleFunc("GET /boom", func(http.ResponseWriter, *http.Request) {
			panic("secret-internal-detail")
		})
	})

	rec := serve(handler, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/boom", nil))

	if rec.Code != http.StatusInternalServerError {
		t.Fatalf("status = %d, want 500", rec.Code)
	}
	if p := decodeProblem(t, rec); p.Code != "internal" {
		t.Errorf("code = %q", p.Code)
	}
	if strings.Contains(rec.Body.String(), "secret-internal-detail") || strings.Contains(rec.Body.String(), "goroutine") {
		t.Errorf("응답에 panic 내용이나 stack이 노출됨: %q", rec.Body.String())
	}
	if !strings.Contains(logs.String(), "stack") || !strings.Contains(logs.String(), "goroutine") {
		t.Errorf("로그에 stack이 없습니다: %q", logs.String())
	}
}

func TestHandler_BodyTooLarge(t *testing.T) {
	handler, _ := newTestHandler(t, func(mux *http.ServeMux) {
		mux.HandleFunc("POST /v1/x", func(w http.ResponseWriter, r *http.Request) {
			var v map[string]any
			if !httpapi.DecodeJSON(w, r, &v) {
				return
			}
			w.WriteHeader(http.StatusNoContent)
		})
	})
	// Content-Length를 알 수 없는 스트림으로 보내 읽는 도중 상한에 걸리게 합니다.
	body := io.MultiReader(strings.NewReader(`{"a":"`), strings.NewReader(strings.Repeat("x", 5<<20)), strings.NewReader(`"}`))
	req := httptest.NewRequestWithContext(t.Context(), http.MethodPost, "/v1/x", body)
	req.ContentLength = -1

	rec := serve(handler, req)

	if rec.Code != http.StatusRequestEntityTooLarge {
		t.Fatalf("status = %d, want 413", rec.Code)
	}
	if p := decodeProblem(t, rec); p.Code != "request.too_large" {
		t.Errorf("code = %q", p.Code)
	}
}

func TestHandler_BodyTooLargeByContentLength(t *testing.T) {
	called := false
	handler, _ := newTestHandler(t, func(mux *http.ServeMux) {
		mux.HandleFunc("POST /v1/x", func(http.ResponseWriter, *http.Request) { called = true })
	})
	req := httptest.NewRequestWithContext(t.Context(), http.MethodPost, "/v1/x", strings.NewReader(strings.Repeat("x", 5<<20)))

	rec := serve(handler, req)

	if rec.Code != http.StatusRequestEntityTooLarge || called {
		t.Fatalf("status = %d, called = %v, want 413 and 핸들러 미호출", rec.Code, called)
	}
	if p := decodeProblem(t, rec); p.Code != "request.too_large" {
		t.Errorf("code = %q", p.Code)
	}
}

func TestDecodeJSON_SyntaxError(t *testing.T) {
	handler, _ := newTestHandler(t, func(mux *http.ServeMux) {
		mux.HandleFunc("POST /v1/x", func(w http.ResponseWriter, r *http.Request) {
			var v map[string]any
			httpapi.DecodeJSON(w, r, &v)
		})
	})

	rec := serve(handler, httptest.NewRequestWithContext(t.Context(), http.MethodPost, "/v1/x", strings.NewReader("{not json")))

	if rec.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400", rec.Code)
	}
	if p := decodeProblem(t, rec); p.Code != "request.malformed" {
		t.Errorf("code = %q", p.Code)
	}
}

func TestHandler_AccessLog_UsesRoutePatternNotActualPath(t *testing.T) {
	handler, logs := newTestHandler(t, func(mux *http.ServeMux) {
		mux.HandleFunc("GET /v1/diaries/{id}", func(w http.ResponseWriter, _ *http.Request) {
			w.WriteHeader(http.StatusTeapot)
		})
	})

	const pathValue = "0192a3b4-0000-7000-8000-000000000001"
	serve(handler, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/v1/diaries/"+pathValue+"?token=secret", nil))

	var entry map[string]any
	if err := json.Unmarshal(bytes.TrimSpace(logs.Bytes()), &entry); err != nil {
		t.Fatalf("로그 파싱: %v, logs = %q", err, logs.String())
	}
	if entry["method"] != "GET" || entry["route"] != "GET /v1/diaries/{id}" || entry["status"] != float64(418) {
		t.Errorf("접근 로그 필드 = %v", entry)
	}
	// latency는 monotonic clock으로 재므로 주입한 Clock과 무관하게 존재와 0 이상만 확인합니다.
	if latency, ok := entry["latencyMs"].(float64); !ok || latency < 0 {
		t.Errorf("latencyMs = %v, want 0 이상의 숫자", entry["latencyMs"])
	}
	if strings.Contains(logs.String(), pathValue) || strings.Contains(logs.String(), "secret") {
		t.Errorf("로그에 실제 경로 값이나 query가 남음: %q", logs.String())
	}
}

func TestHandler_TraceHeaderOnResponse(t *testing.T) {
	handler, _ := newAPIHandler(t)

	rec := serve(handler, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/health", nil))

	if rec.Header().Get("X-Trace-Id") == "" {
		t.Error("X-Trace-Id 헤더가 없습니다")
	}
}
