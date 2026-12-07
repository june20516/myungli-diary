package legal

import _ "embed"

// PageStyle은 법적 문서와 지원 페이지의 스타일 전체입니다. design의 web/legal/legal.css를 바꾸지 않고 복사한 것입니다(V145).
//
//go:embed data/page.css
var PageStyle string

// PageWordmark는 페이지 머리 띠의 한국어 워드마크 SVG입니다. 크기 속성이 없고 글자 색을 따릅니다(convert.PageWordmark).
//
//go:embed data/wordmark.svg
var PageWordmark string
