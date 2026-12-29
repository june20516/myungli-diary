package legal

// 내장 문서(data/legal.json)는 옛 페이지를 지울 때까지(#1873 2단계) 지금 내용으로 고정하고, 원문 docs/legal이 바뀌어도 따라가지 않습니다(S181).
// 그래서 원문을 변환하는 ./cmd/convert는 go generate에 넣지 않습니다.

// 페이지 스타일(data/page.css)과 워드마크(data/wordmark.svg)를 design에서 다시 가져옵니다(V145).
//go:generate go run ./cmd/pageassets -design ../../docs/identity/design -out data
