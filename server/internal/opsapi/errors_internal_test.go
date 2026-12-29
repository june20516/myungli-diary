package opsapi

import (
	"net/http"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/ops"
)

func TestClassify_StatsTimeoutIsUnavailable(t *testing.T) {
	apiErr, ok := classify(ops.ErrStatsTimeout)
	require.True(t, ok)
	assert.Equal(t, http.StatusServiceUnavailable, apiErr.status)
	assert.Equal(t, codeUnavailable, apiErr.body.Code)
}
