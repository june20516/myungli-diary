package cli

import (
	"strings"
	"testing"

	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/internal/httpapi/gen"
)

// 한도 규칙의 operation 이름이 계약의 operationId와 어긋나면 한도가 조용히 걸리지 않으므로 고정합니다.
func TestRateLimitRules_OperationsExistInContract(t *testing.T) {
	spec, err := gen.GetSpec()
	require.NoError(t, err)

	operationIDs := map[string]bool{}
	for _, pathItem := range spec.Paths.Map() {
		for _, op := range pathItem.Operations() {
			// 생성된 계약은 operationId 첫 글자가 대문자이고, 한도 미들웨어는 첫 글자를 소문자로 바꿔 비교합니다.
			operationIDs[strings.ToLower(op.OperationID[:1])+op.OperationID[1:]] = true
		}
	}

	for _, rule := range rateLimitRules() {
		require.NotEmpty(t, rule.Operations)
		for _, operation := range rule.Operations {
			require.Truef(t, operationIDs[operation], "계약에 없는 operationId입니다: %q", operation)
		}
	}
}
