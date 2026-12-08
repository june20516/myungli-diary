package legal

// 내장 문서(data/legal.json)를 원문 docs/legal/<언어>/<이름>.md에서 다시 만듭니다. server 디렉터리에서 `go generate ./legal/`로 실행합니다.
//go:generate go run ./cmd/convert -legal ../../docs/legal -out data/legal.json

// 페이지 스타일(data/page.css)과 워드마크(data/wordmark.svg)를 design에서 다시 가져옵니다(V145).
//go:generate go run ./cmd/pageassets -design ../../docs/identity/design -out data
