package convert_test

import (
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/june20516/myungli-diary/server/legal/convert"
)

const wordmark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 2" width="228.7" height="64">
  <title>명리일기</title>
  <g fill="#2b2b2a"><path d="M0 0"/></g>
</svg>
`

func TestPageWordmark_DropsSizeAndUsesCurrentColor(t *testing.T) {
	out, err := convert.PageWordmark([]byte(wordmark))
	require.NoError(t, err)
	assert.Equal(t, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 2">
  <title>명리일기</title>
  <g fill="currentColor"><path d="M0 0"/></g>
</svg>`, string(out))
}

func TestPageWordmark_RejectsChangedSource(t *testing.T) {
	for name, svg := range map[string]string{
		"svg 없음":  `<g fill="#2b2b2a"/>`,
		"크기 없음":   `<svg viewBox="0 0 1 1"><g fill="#2b2b2a"/></svg>`,
		"색이 바뀜":   `<svg width="1" height="1"><g fill="#000"/></svg>`,
		"색이 두 군데": `<svg width="1" height="1"><g fill="#2b2b2a"/><g fill="#2b2b2a"/></svg>`,
		"닫히지 않음":  `<svg width="1" height="1"`,
	} {
		t.Run(name, func(t *testing.T) {
			_, err := convert.PageWordmark([]byte(svg))
			assert.Error(t, err)
		})
	}
}
