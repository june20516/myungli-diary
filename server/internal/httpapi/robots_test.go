package httpapi_test

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/httpapi"
	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
	"github.com/june20516/myungli-diary/server/legal"
)

// newIndexingHandler는 법적 문서와 지원 페이지가 있는 server를 noIndex 설정으로 만듭니다.
func newIndexingHandler(t *testing.T, noIndex bool) http.Handler {
	t.Helper()
	docs, err := legal.New([]legal.Document{
		{Lang: "en", Name: legal.Privacy, Title: "Privacy Policy", HTML: "<h1>Privacy Policy</h1>\n"},
	})
	require.NoError(t, err)
	spec, err := gen.GetSpec()
	require.NoError(t, err)
	deps, _ := newTestDeps()
	deps.NoIndex = noIndex
	api := &httpapi.API{Legal: docs, Logger: deps.Logger, AppLink: testAppLink(t)}
	routes := httpapi.Routes{Spec: spec, Validate: httpapi.ValidateRequests(spec, deps.Logger), Authenticate: authenticateFixedAccount, AppCheck: passAppCheck}
	return httpapi.NewHandler(deps, func(mux *http.ServeMux) {
		httpapi.RegisterAPI(mux, api, deps, routes)
	})
}

// indexedTargets는 검색 차단 헤더를 확인할 경로입니다. 페이지, API 오류, 없는 경로를 고루 담습니다.
var indexedTargets = []string{"/legal/privacy?lang=en", "/support?lang=en", "/v1/quizzes/nope/stats", "/no-such-path"}

func TestNoIndex_EveryResponseHasRobotsHeader(t *testing.T) {
	handler := newIndexingHandler(t, true)
	for _, target := range indexedTargets {
		rec := serve(handler, httptest.NewRequestWithContext(t.Context(), http.MethodGet, target, nil))
		assert.Equal(t, "noindex", rec.Header().Get("X-Robots-Tag"), target)
	}
}

func TestNoIndex_RobotsTxtDisallowsAll(t *testing.T) {
	handler := newIndexingHandler(t, true)
	for _, method := range []string{http.MethodGet, http.MethodHead} {
		rec := serve(handler, httptest.NewRequestWithContext(t.Context(), method, "/robots.txt", nil))
		require.Equal(t, http.StatusOK, rec.Code, method)
		assert.Equal(t, "text/plain; charset=utf-8", rec.Header().Get("Content-Type"), method)
		assert.Equal(t, "noindex", rec.Header().Get("X-Robots-Tag"), method)
		if method == http.MethodGet {
			assert.Equal(t, "User-agent: *\nDisallow: /\n", rec.Body.String())
		}
	}
}

func TestNoIndex_OffKeepsPagesIndexable(t *testing.T) {
	handler := newIndexingHandler(t, false)
	for _, target := range indexedTargets {
		rec := serve(handler, httptest.NewRequestWithContext(t.Context(), http.MethodGet, target, nil))
		assert.Empty(t, rec.Header().Values("X-Robots-Tag"), target)
	}
	rec := serve(handler, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/robots.txt", nil))
	assert.Equal(t, http.StatusNotFound, rec.Code)
}
