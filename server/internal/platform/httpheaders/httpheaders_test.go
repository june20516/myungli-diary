package httpheaders_test

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/platform/httpheaders"
)

func serve(t *testing.T, handler http.HandlerFunc) *httptest.ResponseRecorder {
	t.Helper()
	rec := httptest.NewRecorder()
	httpheaders.Secure(handler).ServeHTTP(rec, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/", nil))
	return rec
}

func TestSecure_KeepsCacheControlSetByHandler(t *testing.T) {
	rec := serve(t, func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Cache-Control", "public, max-age=300")
		_, _ = w.Write([]byte("ok"))
	})
	assert.Equal(t, "public, max-age=300", rec.Header().Get("Cache-Control"))
	assert.Equal(t, "nosniff", rec.Header().Get("X-Content-Type-Options"))
}

func TestSecure_DefaultsToNoStoreOnWriteHeader(t *testing.T) {
	rec := serve(t, func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusNoContent)
	})
	assert.Equal(t, http.StatusNoContent, rec.Code)
	assert.Equal(t, "no-store", rec.Header().Get("Cache-Control"))
	assert.Equal(t, "nosniff", rec.Header().Get("X-Content-Type-Options"))
}

func TestSecure_DefaultsToNoStoreOnWrite(t *testing.T) {
	rec := serve(t, func(w http.ResponseWriter, _ *http.Request) {
		_, _ = w.Write([]byte("ok"))
	})
	assert.Equal(t, http.StatusOK, rec.Code)
	assert.Equal(t, "ok", rec.Body.String())
	assert.Equal(t, "no-store", rec.Header().Get("Cache-Control"))
	assert.Equal(t, "nosniff", rec.Header().Get("X-Content-Type-Options"))
}

func TestSecure_SetsNoSniffWhenHandlerWritesNothing(t *testing.T) {
	rec := serve(t, func(http.ResponseWriter, *http.Request) {})
	assert.Equal(t, "nosniff", rec.Header().Get("X-Content-Type-Options"))
}

func TestSecure_ChecksOnlyFirstWriteHeader(t *testing.T) {
	rec := serve(t, func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusAccepted)
		w.Header().Del("Cache-Control")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte("ok"))
	})
	assert.Equal(t, http.StatusAccepted, rec.Code)
	assert.Empty(t, rec.Header().Get("Cache-Control"))
}

func TestSecure_SupportsFlushThroughResponseController(t *testing.T) {
	var flushErr error
	rec := serve(t, func(w http.ResponseWriter, _ *http.Request) {
		_, _ = w.Write([]byte("chunk"))
		flushErr = http.NewResponseController(w).Flush()
	})
	require.NoError(t, flushErr)
	assert.True(t, rec.Flushed)
}

func TestSecure_FlushBeforeWriteStillSetsNoStore(t *testing.T) {
	var flushErr error
	rec := serve(t, func(w http.ResponseWriter, _ *http.Request) {
		flushErr = http.NewResponseController(w).Flush()
	})
	require.NoError(t, flushErr)
	assert.True(t, rec.Flushed)
	assert.Equal(t, "no-store", rec.Header().Get("Cache-Control"))
	assert.Equal(t, "nosniff", rec.Header().Get(httpheaders.ContentTypeOptions))
}

func TestSecure_InformationalStatusDoesNotConsumeCheck(t *testing.T) {
	rec := serve(t, func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusEarlyHints)
		w.WriteHeader(http.StatusOK)
	})
	assert.Equal(t, "no-store", rec.Header().Get("Cache-Control"))
}
